import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata",
  "metadata.google.internal",
  "metadata.goog",
]);

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    value = (value << 8) | n;
  }
  return value >>> 0;
}

function isPrivateIpv4(ip: string): boolean {
  const n = ipv4ToInt(ip);
  if (n === null) return true;
  const first = (n >>> 24) & 0xff;
  const second = (n >>> 16) & 0xff;

  if (first === 0) return true; // 0.0.0.0/8
  if (first === 10) return true; // 10.0.0.0/8
  if (first === 100 && second >= 64 && second <= 127) return true; // 100.64.0.0/10 CGNAT
  if (first === 127) return true; // 127.0.0.0/8 loopback
  if (first === 169 && second === 254) return true; // 169.254.0.0/16 link-local / IMDS
  if (first === 172 && second >= 16 && second <= 31) return true; // 172.16.0.0/12
  if (first === 192 && second === 0) return true; // 192.0.0.0/24 & 192.0.2.0/24
  if (first === 192 && second === 168) return true; // 192.168.0.0/16
  if (first === 198 && (second === 18 || second === 19)) return true; // 198.18.0.0/15
  if (first >= 224) return true; // multicast & reserved
  return false;
}

function parseMappedIpv4(lower: string): string | null {
  if (!lower.startsWith("::ffff:")) return null;
  const tail = lower.slice("::ffff:".length);
  if (isIP(tail) === 4) return tail;
  const hex = tail.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (!hex) return null;
  const hi = Number.parseInt(hex[1], 16);
  const lo = Number.parseInt(hex[2], 16);
  return `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.replace(/%.+$/, "").toLowerCase();
  const kind = isIP(clean);
  if (kind === 4) return isPrivateIpv4(clean);
  if (kind !== 6) return true;

  if (clean === "::" || clean === "::1") return true;
  const mapped = parseMappedIpv4(clean);
  if (mapped) return isPrivateIpv4(mapped);

  const firstHextet = clean.split(":")[0] || "0";
  const firstVal = Number.parseInt(firstHextet, 16);
  if (Number.isNaN(firstVal)) return true;

  // fc00::/7 (ULA), fe80::/10 (link-local), fec0::/10 (site-local), ff00::/8 (multicast)
  if ((firstVal & 0xfe00) === 0xfc00) return true;
  if ((firstVal & 0xffc0) === 0xfe80) return true;
  if ((firstVal & 0xffc0) === 0xfec0) return true;
  if ((firstVal & 0xff00) === 0xff00) return true;
  if (clean.startsWith("2001:db8:")) return true; // documentation
  return false;
}

function hasControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

export function normalizePublicUrlSyntax(
  rawUrl: string,
  options: { allowWebcal?: boolean; httpsOnly?: boolean } = {},
): URL {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048 || hasControlChar(trimmed) || /\s/.test(trimmed)) {
    throw new Error("Ungültige URL.");
  }
  const normalized = options.allowWebcal
    ? trimmed.replace(/^webcals?:\/\//i, "https://")
    : trimmed;
  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    throw new Error("Ungültige URL.");
  }
  if (parsed.username || parsed.password) {
    throw new Error("Zugangsdaten in URLs sind nicht erlaubt.");
  }
  const allowedProtocols = options.httpsOnly ? ["https:"] : ["https:", "http:"];
  if (!allowedProtocols.includes(parsed.protocol)) {
    throw new Error("Nur HTTP/HTTPS-URLs sind erlaubt.");
  }
  const host = parsed.hostname.toLowerCase().replace(/\.+$/, "");
  if (
    !host ||
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localdomain")
  ) {
    throw new Error("Lokale oder interne Adressen sind nicht erlaubt.");
  }
  // Reject integer/hex/octal obfuscated IPv4 hostnames (e.g. 2130706433, 0x7f000001)
  if (/^(?:0x[0-9a-f]+|0[0-7]+|\d+)$/i.test(host)) {
    throw new Error("Numerische Hostnamen sind nicht erlaubt.");
  }
  const bareHost = host.startsWith("[") && host.endsWith("]") ? host.slice(1, -1) : host;
  if (isIP(bareHost) !== 0 && isPrivateOrReservedIp(bareHost)) {
    throw new Error("Private IP-Adressen sind nicht erlaubt.");
  }
  return parsed;
}

export async function assertSafePublicUrl(
  rawUrl: string,
  options: { allowWebcal?: boolean; httpsOnly?: boolean } = {},
): Promise<string> {
  const parsed = normalizePublicUrlSyntax(rawUrl, options);
  const bareHost = parsed.hostname.replace(/^\[|\]$/g, "");
  if (isIP(bareHost) === 0) {
    let records: Array<{ address: string }>;
    try {
      records = await lookup(bareHost, { all: true });
    } catch {
      throw new Error("Host konnte nicht aufgelöst werden.");
    }
    if (!records.length || records.some((r) => isPrivateOrReservedIp(r.address))) {
      throw new Error("Zieladresse verweist auf ein internes Netzwerk.");
    }
  }
  return parsed.toString();
}

export function assertSafeSmeeUrl(rawUrl: string): string {
  const parsed = normalizePublicUrlSyntax(rawUrl, { httpsOnly: true });
  if (
    parsed.hostname.toLowerCase() !== "smee.io" ||
    parsed.port !== "" ||
    parsed.search !== "" ||
    parsed.hash !== "" ||
    !/^\/[A-Za-z0-9_-]{4,100}$/.test(parsed.pathname)
  ) {
    throw new Error("Ungültige Smee-URL.");
  }
  return parsed.toString();
}

async function readBoundedText(res: Response, maxBytes: number): Promise<string> {
  const lenHeader = res.headers.get("content-length");
  if (lenHeader && Number(lenHeader) > maxBytes) {
    throw new Error("Antwort überschreitet das Größenlimit.");
  }
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new Error("Antwort überschreitet das Größenlimit.");
      }
      chunks.push(value);
    }
  }
  return Buffer.concat(chunks).toString("utf8");
}

export async function safeFetchPublicText(
  rawUrl: string,
  options: {
    allowWebcal?: boolean;
    httpsOnly?: boolean;
    timeoutMs: number;
    maxBytes: number;
    maxRedirects?: number;
  },
): Promise<{ status: number; ok: boolean; text: string }> {
  let currentUrl = await assertSafePublicUrl(rawUrl, options);
  const maxRedirects = options.maxRedirects ?? 3;

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const res = await fetch(currentUrl, {
      redirect: "manual",
      signal: AbortSignal.timeout(options.timeoutMs),
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location || hop === maxRedirects) {
        return { status: res.status, ok: false, text: "" };
      }
      const nextRaw = new URL(location, currentUrl).toString();
      currentUrl = await assertSafePublicUrl(nextRaw, options);
      continue;
    }

    if (!res.ok) {
      return { status: res.status, ok: false, text: "" };
    }
    const text = await readBoundedText(res, options.maxBytes);
    return { status: res.status, ok: true, text };
  }

  return { status: 400, ok: false, text: "" };
}
