#!/usr/bin/env python3
"""
Builds, 4-byte aligns, and signs apk/herd-monitor.apk (JAR v1 + APK Sig Block v2)
from scripts/apk-base/* and scripts/apk-monitor.html, then updates src/lib/herd-apk.ts.
"""
import base64
import hashlib
import os
import struct
import subprocess
import tempfile
import zipfile
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE_DIR = os.path.join(ROOT, "scripts", "apk-base")
MONITOR_HTML = os.path.join(ROOT, "scripts", "apk-monitor.html")
OUT_APK = os.path.join(ROOT, "apk", "herd-monitor.apk")
OUT_TS = os.path.join(ROOT, "src", "lib", "herd-apk.ts")

STORED_ALIGNED = {"resources.arsc", "res/drawable/banner.png", "res/drawable/icon.png"}
ENTRY_ORDER = [
    "AndroidManifest.xml",
    "res/drawable/banner.png",
    "res/drawable/icon.png",
    "resources.arsc",
    "assets/monitor.html",
    "classes.dex",
]


def wrap72(line: str) -> bytes:
    raw = line.encode("utf-8")
    if len(raw) <= 70:
        return raw + b"\r\n"
    out = [raw[:70]]
    pos = 70
    while pos < len(raw):
        out.append(b" " + raw[pos : pos + 69])
        pos += 69
    return b"\r\n".join(out) + b"\r\n"


def b64_sha256(data: bytes) -> str:
    return base64.b64encode(hashlib.sha256(data).digest()).decode("ascii")


def build_manifest_and_sf(entries: dict[str, bytes]) -> tuple[bytes, bytes]:
    mf_parts = [b"Manifest-Version: 1.0\r\nCreated-By: Herd Builder\r\n\r\n"]
    sf_blocks = []
    for name in sorted(entries.keys()):
        digest = b64_sha256(entries[name])
        block = wrap72(f"Name: {name}") + wrap72(f"SHA-256-Digest: {digest}") + b"\r\n"
        mf_parts.append(block)
        sf_block = (
            wrap72(f"Name: {name}")
            + wrap72(f"SHA-256-Digest: {b64_sha256(block)}")
            + b"\r\n"
        )
        sf_blocks.append(sf_block)

    manifest_bytes = b"".join(mf_parts)
    sf_header = (
        b"Signature-Version: 1.0\r\n"
        b"Created-By: 1.0 (Herd)\r\n"
        + wrap72(f"SHA-256-Digest-Manifest: {b64_sha256(manifest_bytes)}")
        + b"X-Android-APK-Signed: 2\r\n\r\n"
    )
    sf_bytes = sf_header + b"".join(sf_blocks)
    return manifest_bytes, sf_bytes


def build_aligned_zip(all_entries: list[tuple[str, bytes, bool]]) -> bytes:
    # Construct ZIP manually so STORED entries align cleanly to 4 bytes
    buf = bytearray()
    cd_entries = []
    dos_time = 0
    dos_date = (1980 - 1980) << 9 | (1 << 5) | 1

    for name, raw_data, store_aligned in all_entries:
        name_bytes = name.encode("utf-8")
        crc = zlib.crc32(raw_data) & 0xFFFFFFFF
        if store_aligned:
            method = 0
            comp_data = raw_data
        else:
            method = 8
            co = zlib.compressobj(9, zlib.DEFLATED, -15)
            comp_data = co.compress(raw_data) + co.flush()
            if len(comp_data) >= len(raw_data):
                method = 0
                comp_data = raw_data

        extra = b""
        if store_aligned:
            # Local header is 30 + len(name_bytes) + len(extra)
            hdr_base = len(buf) + 30 + len(name_bytes)
            rem = hdr_base % 4
            if rem != 0:
                extra = b"\x00" * (4 - rem)

        local_offset = len(buf)
        local_hdr = struct.pack(
            "<IHHHHHIIIHH",
            0x04034B50,
            20,
            0x0800,  # UTF-8
            method,
            dos_time,
            dos_date,
            crc,
            len(comp_data),
            len(raw_data),
            len(name_bytes),
            len(extra),
        )
        buf.extend(local_hdr)
        buf.extend(name_bytes)
        buf.extend(extra)
        buf.extend(comp_data)

        cd_entries.append(
            (
                name_bytes,
                method,
                crc,
                len(comp_data),
                len(raw_data),
                local_offset,
            )
        )

    cd_offset = len(buf)
    cd_buf = bytearray()
    for name_bytes, method, crc, comp_size, uncomp_size, local_offset in cd_entries:
        cd_hdr = struct.pack(
            "<IHHHHHHIIIHHHHHII",
            0x02014B50,
            20,
            20,
            0x0800,
            method,
            dos_time,
            dos_date,
            crc,
            comp_size,
            uncomp_size,
            len(name_bytes),
            0,
            0,
            0,
            0,
            0,
            local_offset,
        )
        cd_buf.extend(cd_hdr)
        cd_buf.extend(name_bytes)

    eocd = struct.pack(
        "<IHHHHIIH",
        0x06054B50,
        0,
        0,
        len(cd_entries),
        len(cd_entries),
        len(cd_buf),
        cd_offset,
        0,
    )
    return bytes(buf + cd_buf + eocd)


def lp32(blob: bytes) -> bytes:
    return struct.pack("<I", len(blob)) + blob


def sign_apk_v2(
    zip_bytes: bytes, key_pem: str, cert_der: bytes, spki_der: bytes
) -> bytes:
    eocd_off = zip_bytes.rfind(b"PK\x05\x06")
    assert eocd_off != -1
    cd_size, cd_off = struct.unpack_from("<II", zip_bytes, eocd_off + 12)

    sec1 = zip_bytes[:cd_off]
    sec3 = zip_bytes[cd_off:eocd_off]
    sec4 = bytearray(zip_bytes[eocd_off:])
    # In AOSP v2 digest calculation, EOCD's cd_offset points to start of APK Signing Block (= cd_off)
    struct.pack_into("<I", sec4, 16, cd_off)

    chunks = []
    for sec in (sec1, sec3, bytes(sec4)):
        for pos in range(0, len(sec), 1048576):
            chunk = sec[pos : pos + 1048576]
            chunks.append(
                hashlib.sha256(b"\xa5" + struct.pack("<I", len(chunk)) + chunk).digest()
            )
    content_digest = hashlib.sha256(
        b"\x5a" + struct.pack("<I", len(chunks)) + b"".join(chunks)
    ).digest()

    algo_id = 0x0103  # RSA-PKCS1-v1_5-SHA256
    digests_seq = lp32(struct.pack("<I", algo_id) + lp32(content_digest))
    certs_seq = lp32(cert_der)
    attrs_seq = b""
    signed_data = lp32(digests_seq) + lp32(certs_seq) + lp32(attrs_seq)

    with tempfile.NamedTemporaryFile(delete=False) as tf:
        tf.write(signed_data)
        sd_path = tf.name
    try:
        sig_bytes = subprocess.check_output(
            ["openssl", "dgst", "-sha256", "-sign", key_pem, sd_path]
        )
    finally:
        os.unlink(sd_path)

    sigs_seq = lp32(struct.pack("<I", algo_id) + lp32(sig_bytes))
    signer_blob = lp32(signed_data) + lp32(sigs_seq) + lp32(spki_der)
    v2_block_value = lp32(lp32(signer_blob))

    v2_pair = struct.pack("<QI", 4 + len(v2_block_value), 0x7109871A) + v2_block_value

    # Optional alignment padding pair (0x42726577) so total block puts CD on 4096-byte boundary
    min_total_size = 8 + len(v2_pair) + 8 + 16
    target_cd_off = (cd_off + min_total_size + 4095) & ~4095
    pad_needed = target_cd_off - (cd_off + min_total_size)
    if pad_needed >= 12:
        pad_val = b"\x00" * (pad_needed - 12)
        pad_pair = struct.pack("<QI", 4 + len(pad_val), 0x42726577) + pad_val
        pairs = v2_pair + pad_pair
    else:
        pairs = v2_pair

    block_size_excl_first = len(pairs) + 8 + 16
    sig_block = (
        struct.pack("<Q", block_size_excl_first)
        + pairs
        + struct.pack("<Q", block_size_excl_first)
        + b"APK Sig Block 42"
    )

    new_cd_off = cd_off + len(sig_block)
    new_eocd = bytearray(zip_bytes[eocd_off:])
    struct.pack_into("<I", new_eocd, 16, new_cd_off)

    return sec1 + sig_block + sec3 + bytes(new_eocd)


def main() -> None:
    entries: dict[str, bytes] = {}
    for name in ENTRY_ORDER:
        if name == "assets/monitor.html":
            with open(MONITOR_HTML, "rb") as f:
                entries[name] = f.read()
        else:
            with open(os.path.join(BASE_DIR, name), "rb") as f:
                entries[name] = f.read()

    manifest_bytes, sf_bytes = build_manifest_and_sf(entries)

    with tempfile.TemporaryDirectory() as tmp:
        key_pem = os.path.join(tmp, "key.pem")
        cert_pem = os.path.join(tmp, "cert.pem")
        cert_der_path = os.path.join(tmp, "cert.der")
        spki_der_path = os.path.join(tmp, "spki.der")
        sf_path = os.path.join(tmp, "HERD.SF")
        rsa_path = os.path.join(tmp, "HERD.RSA")

        subprocess.check_call(
            [
                "openssl",
                "req",
                "-x509",
                "-newkey",
                "rsa:2048",
                "-nodes",
                "-keyout",
                key_pem,
                "-out",
                cert_pem,
                "-days",
                "10000",
                "-subj",
                "/CN=Herd",
            ],
            stderr=subprocess.DEVNULL,
        )
        subprocess.check_call(
            ["openssl", "x509", "-in", cert_pem, "-outform", "DER", "-out", cert_der_path]
        )
        subprocess.check_call(
            f"openssl x509 -in {cert_pem} -pubkey -noout | openssl pkey -pubin -outform DER -out {spki_der_path}",
            shell=True,
        )
        with open(sf_path, "wb") as f:
            f.write(sf_bytes)
        subprocess.check_call(
            [
                "openssl",
                "cms",
                "-sign",
                "-binary",
                "-noattr",
                "-md",
                "sha256",
                "-signer",
                cert_pem,
                "-inkey",
                key_pem,
                "-in",
                sf_path,
                "-outform",
                "DER",
                "-out",
                rsa_path,
            ]
        )
        with open(rsa_path, "rb") as f:
            rsa_bytes = f.read()
        with open(cert_der_path, "rb") as f:
            cert_der = f.read()
        with open(spki_der_path, "rb") as f:
            spki_der = f.read()

        zip_items = [
            (name, entries[name], name in STORED_ALIGNED) for name in ENTRY_ORDER
        ]
        zip_items.extend(
            [
                ("META-INF/MANIFEST.MF", manifest_bytes, False),
                ("META-INF/HERD.SF", sf_bytes, False),
                ("META-INF/HERD.RSA", rsa_bytes, False),
            ]
        )

        raw_zip = build_aligned_zip(zip_items)
        signed_apk = sign_apk_v2(raw_zip, key_pem, cert_der, spki_der)

    os.makedirs(os.path.dirname(OUT_APK), exist_ok=True)
    with open(OUT_APK, "wb") as f:
        f.write(signed_apk)

    b64 = base64.b64encode(signed_apk).decode("ascii")
    with open(OUT_TS, "w", encoding="utf-8") as f:
        f.write(f'export const HERD_APK_BASE64 = "{b64}";\n')

    print(f"Built {OUT_APK} ({len(signed_apk)} bytes) and updated {OUT_TS}")


if __name__ == "__main__":
    main()
