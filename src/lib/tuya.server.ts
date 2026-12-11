import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import { connect as tlsConnect, type TLSSocket } from "node:tls";
import { z } from "zod";
import type { DoorbellEvent, DoorbellSource, TuyaBridgeStatus } from "./board-types.ts";
import {
  DOORBELL_DEFAULT_DURATION_SEC,
  safeDoorbellImageUrl,
  safeDoorbellStreamUrl,
} from "./doorbell.ts";
import { env } from "./env.server.ts";
import { assertSafePublicUrl, assertSafeSmeeUrl } from "./url-safety.server.ts";

export type TuyaRegion = "eu" | "us" | "cn" | "in" | "sg";

type RegionEndpoints = {
  apiBase: string;
  mqHost: string;
  s3Region: string;
};

const REGION_MAP: Record<TuyaRegion, RegionEndpoints> = {
  eu: {
    apiBase: "https://openapi.tuyaeu.com",
    mqHost: "mqe.tuyaeu.com",
    s3Region: "eu-central-1",
  },
  us: {
    apiBase: "https://openapi.tuyaus.com",
    mqHost: "mqe.tuyaus.com",
    s3Region: "us-west-2",
  },
  cn: {
    apiBase: "https://openapi.tuyacn.com",
    mqHost: "mqe.tuyacn.com",
    s3Region: "cn-north-1",
  },
  in: {
    apiBase: "https://openapi.tuyain.com",
    mqHost: "mqe.tuyain.com",
    s3Region: "ap-south-1",
  },
  sg: {
    apiBase: "https://openapi-sg.iotbing.com",
    mqHost: "mqe-sg.iotbing.com",
    s3Region: "ap-southeast-1",
  },
};

const TUYA_MQ_PORT = 8285;
const WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
const MAX_WS_FRAME_BYTES = 512 * 1024;
const MAX_WEBHOOK_BODY_BYTES = 256 * 1024;
const MAX_PIC_DOWNLOAD_BYTES = 1024 * 1024;
const MAX_PIC_DATA_BYTES = 550 * 1024;
const BUCKET_RE = /^[a-z0-9][a-z0-9-]{2,62}$/;
const ALLOWED_MEDIA_HOST_SUFFIXES = [
  ".amazonaws.com",
  ".aliyuncs.com",
  ".cloudfront.net",
  ".myhuaweicloud.com",
  ".tuya-inc.com",
  ".tuyaeu.com",
  ".tuyaus.com",
  ".tuyacn.com",
  ".tuyain.com",
  ".iotbing.com",
];

const RING_DP_CODES = new Set([
  "doorbell_pic",
  "ac_doorbell",
  "doorbell_active",
  "doorbell_ring",
  "doorbell_ring_exist",
  "ipc_doorbell",
  "ipc_doorbell_ring",
  "doorbell_call",
  "call_ring",
  "visitor_bell",
  "doorbell",
  "initiative_message",
]);

const RING_BIZ_CODES = new Set([
  "doorbell_ring",
  "doorbell",
  "ipc_doorbell",
  "ipc_doorbell_ring",
  "doorbell_active",
  "ac_doorbell",
  "doorbell_call",
]);

const WAKEUP_DP_CODES = new Set([
  "wireless_powermode",
  "wireless_electricity",
  "sd_status",
]);

export type TuyaConfig = {
  accessId: string;
  accessSecret: string;
  deviceIds: Set<string>;
  region: TuyaRegion;
  boardCode: string;
  webhookSecret: string;
  openMqEnv: "prod" | "test";
  configured: boolean;
  webhookConfigured: boolean;
};

export function normalizeTuyaRegion(raw?: string): TuyaRegion {
  const lower = (raw ?? "eu").trim().toLowerCase();
  if (lower === "us" || lower === "cn" || lower === "in" || lower === "sg") {
    return lower;
  }
  return "eu";
}

export function getTuyaConfig(): TuyaConfig {
  const accessId = env("TUYA_ACCESS_ID") ?? "";
  const accessSecret = env("TUYA_ACCESS_SECRET") ?? "";
  const rawDevices = env("TUYA_DEVICE_ID") ?? "";
  const deviceIds = new Set(
    rawDevices
      .split(",")
      .map((item) => item.trim())
      .filter((item) => /^[A-Za-z0-9_-]{4,64}$/.test(item)),
  );
  const region = normalizeTuyaRegion(env("TUYA_REGION"));
  const boardCode = (env("TUYA_BOARD_CODE") ?? "").trim().toUpperCase();
  const webhookSecret = env("TUYA_WEBHOOK_SECRET") ?? "";
  const openMqEnv = env("TUYA_OPENMQ_ENV")?.toLowerCase() === "test" ? "test" : "prod";
  const configured = Boolean(accessId && accessSecret && deviceIds.size > 0);
  const webhookConfigured = webhookSecret.length >= 16;

  return {
    accessId,
    accessSecret,
    deviceIds,
    region,
    boardCode,
    webhookSecret,
    openMqEnv,
    configured,
    webhookConfigured,
  };
}

export function computeTuyaOpenMqPassword(
  accessId: string,
  accessSecret: string,
): string {
  const secretMd5 = createHash("md5").update(accessSecret, "utf8").digest("hex");
  const combinedMd5 = createHash("md5")
    .update(`${accessId}${secretMd5}`, "utf8")
    .digest("hex");
  return combinedMd5.slice(8, 24);
}

function tryDecryptGcm(rawBuf: Buffer, keyBuf: Buffer): string {
  if (rawBuf.length < 28) {
    throw new Error("Ungültige GCM-Nutzlast.");
  }
  const nonce = rawBuf.subarray(0, 12);
  const tag = rawBuf.subarray(rawBuf.length - 16);
  const cipher = rawBuf.subarray(12, rawBuf.length - 16);
  const decipher = createDecipheriv("aes-128-gcm", keyBuf, nonce);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(cipher), decipher.final()]).toString("utf8");
}

function tryDecryptEcb(rawBuf: Buffer, keyBuf: Buffer): string {
  const decipher = createDecipheriv("aes-128-ecb", keyBuf, null);
  decipher.setAutoPadding(true);
  return Buffer.concat([decipher.update(rawBuf), decipher.final()]).toString("utf8");
}

export function decryptTuyaOpenMqData(
  base64Cipher: string,
  accessSecret: string,
  encryptType?: string,
): unknown {
  if (accessSecret.length < 24) {
    throw new Error("TUYA_ACCESS_SECRET ist zu kurz für die Entschlüsselung.");
  }
  const keyBuf = Buffer.from(accessSecret.slice(8, 24), "utf8");
  const rawBuf = Buffer.from(base64Cipher.trim(), "base64");
  if (!rawBuf.length) {
    throw new Error("Leere verschlüsselte Nutzlast.");
  }

  const mode = (encryptType ?? "").trim().toLowerCase();
  let utf8Text = "";
  if (mode === "aes_gcm" || mode === "gcm") {
    utf8Text = tryDecryptGcm(rawBuf, keyBuf);
  } else if (mode === "aes_ecb" || mode === "ecb") {
    utf8Text = tryDecryptEcb(rawBuf, keyBuf);
  } else if (rawBuf.length % 16 === 0) {
    try {
      utf8Text = tryDecryptEcb(rawBuf, keyBuf);
    } catch (ecbErr) {
      if (rawBuf.length >= 28) {
        utf8Text = tryDecryptGcm(rawBuf, keyBuf);
      } else {
        throw ecbErr;
      }
    }
  } else {
    utf8Text = tryDecryptGcm(rawBuf, keyBuf);
  }

  const trimmed = utf8Text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    return trimmed;
  }
}

export type TuyaPicReference = {
  bucket?: string;
  path?: string;
  key?: string;
  url?: string;
};

export type ExtractedDoorbellSignal = {
  deviceId: string;
  title: string;
  hasPic: boolean;
  isWakeup?: boolean;
  picRef?: TuyaPicReference;
};

function tryParseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function tryDecodePicMetadata(rawValue: unknown): TuyaPicReference | undefined {
  let obj: unknown = rawValue;
  if (typeof obj === "string") {
    const trimmed = obj.trim();
    if (!trimmed) return undefined;
    if (trimmed.startsWith("https://")) {
      return { url: trimmed };
    }
    if (trimmed.startsWith("{")) {
      obj = tryParseJson(trimmed);
    } else {
      const decoded = Buffer.from(trimmed, "base64").toString("utf8").trim();
      if (decoded.startsWith("{")) {
        obj = tryParseJson(decoded);
      } else if (decoded.startsWith("https://")) {
        return { url: decoded };
      }
    }
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return undefined;
  const rec = obj as Record<string, unknown>;
  const bucket = typeof rec.bucket === "string" ? rec.bucket.trim() : undefined;
  const directUrl = typeof rec.url === "string" ? rec.url.trim() : undefined;
  const directKey = typeof rec.key === "string" ? rec.key.trim() : undefined;

  if (Array.isArray(rec.files) && rec.files.length > 0) {
    const first = rec.files[0];
    if (Array.isArray(first) && typeof first[0] === "string") {
      const s0 = first[0].trim();
      const s1 = typeof first[1] === "string" ? first[1].trim() : "";
      const s2 = typeof first[2] === "string" ? first[2].trim() : "";
      // Tuya v5.0 initiative_message tuple: [bucket, path, key, expireTime]
      if (!bucket && s1.startsWith("/") && !s0.startsWith("/")) {
        return {
          bucket: s0,
          path: s1,
          key: s2 || directKey,
        };
      }
      return {
        bucket,
        path: s0,
        key: s1 || directKey,
      };
    }
    if (first && typeof first === "object" && !Array.isArray(first)) {
      const fileRec = first as Record<string, unknown>;
      const path =
        typeof fileRec.path === "string"
          ? fileRec.path.trim()
          : typeof fileRec.file === "string"
            ? fileRec.file.trim()
            : undefined;
      const key =
        typeof fileRec.key === "string" ? fileRec.key.trim() : directKey;
      if (path || directUrl) {
        return { bucket, path, key, url: directUrl };
      }
    }
  }

  if (typeof rec.path === "string") {
    return { bucket, path: rec.path.trim(), key: directKey, url: directUrl };
  }
  if (directUrl) {
    return { bucket, key: directKey, url: directUrl };
  }
  return undefined;
}

export function extractTuyaDoorbellSignal(
  decryptedPayload: unknown,
  allowedDeviceIds?: Set<string>,
  options?: { includeWakeup?: boolean },
): ExtractedDoorbellSignal | null {
  if (
    !decryptedPayload ||
    typeof decryptedPayload !== "object" ||
    Array.isArray(decryptedPayload)
  ) {
    return null;
  }
  const envObj = decryptedPayload as Record<string, unknown>;
  const bizCode =
    typeof envObj.bizCode === "string" ? envObj.bizCode.trim().toLowerCase() : "";
  const bizData =
    envObj.bizData && typeof envObj.bizData === "object" && !Array.isArray(envObj.bizData)
      ? (envObj.bizData as Record<string, unknown>)
      : null;

  const deviceId =
    typeof envObj.devId === "string"
      ? envObj.devId.trim()
      : typeof envObj.deviceId === "string"
        ? envObj.deviceId.trim()
        : bizData && typeof bizData.devId === "string"
          ? bizData.devId.trim()
          : bizData && typeof bizData.deviceId === "string"
            ? bizData.deviceId.trim()
            : "";
  if (!deviceId) return null;
  if (allowedDeviceIds && allowedDeviceIds.size > 0 && !allowedDeviceIds.has(deviceId)) {
    return null;
  }

  const statuses: unknown[] = [
    ...(Array.isArray(envObj.status) ? envObj.status : []),
    ...(bizData && Array.isArray(bizData.properties) ? bizData.properties : []),
    ...(bizData && Array.isArray(bizData.status) ? bizData.status : []),
  ];
  let sawWakeup = false;
  for (const entry of statuses) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const item = entry as Record<string, unknown>;
    const code = typeof item.code === "string" ? item.code.trim().toLowerCase() : "";
    if (WAKEUP_DP_CODES.has(code)) {
      sawWakeup = true;
    }
    if (!RING_DP_CODES.has(code)) continue;
    const val = item.value;
    if (val === false || val === 0 || val === "" || val === "0" || val == null) {
      continue;
    }
    if (code === "initiative_message" && typeof val === "string") {
      const trimmed = val.trim();
      let decodedObj: unknown = null;
      if (trimmed.startsWith("{")) {
        decodedObj = tryParseJson(trimmed);
      } else {
        const b64Text = Buffer.from(trimmed, "base64").toString("utf8").trim();
        if (b64Text.startsWith("{")) {
          decodedObj = tryParseJson(b64Text);
        }
      }
      if (decodedObj && typeof decodedObj === "object" && !Array.isArray(decodedObj)) {
        const cmd = (decodedObj as Record<string, unknown>).cmd;
        if (
          typeof cmd === "string" &&
          cmd.trim() &&
          !/(doorbell|ring|call|visitor)/i.test(cmd)
        ) {
          continue;
        }
      }
    }
    const picRef = tryDecodePicMetadata(val);
    return {
      deviceId,
      title: "Es klingelt an der Haustür",
      hasPic: Boolean(picRef),
      picRef,
    };
  }

  if (RING_BIZ_CODES.has(bizCode)) {
    const picRef = bizData ? tryDecodePicMetadata(bizData) : undefined;
    return {
      deviceId,
      title: "Es klingelt an der Haustür",
      hasPic: Boolean(picRef),
      picRef,
    };
  }

  if ((bizCode === "alarm_message" || bizCode === "notify_message") && bizData) {
    const msgCode =
      typeof bizData.msgCode === "string" ? bizData.msgCode.toLowerCase() : "";
    const alarmType =
      typeof bizData.alarmType === "string" ? bizData.alarmType.toLowerCase() : "";
    if (
      msgCode.includes("doorbell") ||
      alarmType.includes("doorbell") ||
      msgCode.includes("ring") ||
      alarmType.includes("ring")
    ) {
      const picRef = tryDecodePicMetadata(bizData.files ? bizData : bizData.attachPics);
      return {
        deviceId,
        title: "Es klingelt an der Haustür",
        hasPic: Boolean(picRef),
        picRef,
      };
    }
  }

  if (options?.includeWakeup && sawWakeup) {
    return {
      deviceId,
      title: "Bewegung / Klingel an der Haustür",
      hasPic: false,
      isWakeup: true,
    };
  }

  return null;
}

function detectRasterMime(buf: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

function resolveAes128Key(keyStr: string): Buffer | null {
  const clean = keyStr.trim();
  if (/^[0-9a-fA-F]{32}$/.test(clean)) {
    return Buffer.from(clean, "hex");
  }
  const utf8 = Buffer.from(clean, "utf8");
  if (utf8.length === 16) return utf8;
  return null;
}

export function decryptTuyaPicBuffer(rawBuf: Buffer, keyStr?: string): string {
  const directMime = detectRasterMime(rawBuf);
  if (directMime && rawBuf.length <= MAX_PIC_DATA_BYTES) {
    return `data:${directMime};base64,${rawBuf.toString("base64")}`;
  }
  if (!keyStr) return "";
  const keyBuf = resolveAes128Key(keyStr);
  if (!keyBuf) return "";

  const candidates: Array<{ iv: Buffer; cipher: Buffer }> = [];
  if (rawBuf.length > 64) {
    candidates.push({
      iv: rawBuf.subarray(4, 20),
      cipher: rawBuf.subarray(64),
    });
  }
  if (rawBuf.length > 32) {
    candidates.push({
      iv: rawBuf.subarray(0, 16),
      cipher: rawBuf.subarray(16),
    });
  }

  for (const candidate of candidates) {
    if (candidate.iv.length !== 16 || candidate.cipher.length < 16) continue;
    try {
      const decipher = createDecipheriv("aes-128-cbc", keyBuf, candidate.iv);
      decipher.setAutoPadding(true);
      const plain = Buffer.concat([
        decipher.update(candidate.cipher),
        decipher.final(),
      ]);
      const mime = detectRasterMime(plain);
      if (mime && plain.length <= MAX_PIC_DATA_BYTES) {
        return `data:${mime};base64,${plain.toString("base64")}`;
      }
    } catch {
      // try next candidate layout
    }
  }
  return "";
}

export function isAllowedTuyaMediaHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.+$/, "");
  return ALLOWED_MEDIA_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
}

function buildSafeTuyaCandidateUrls(
  picRef: TuyaPicReference,
  region: TuyaRegion,
): string[] {
  const candidates: string[] = [];
  if (picRef.url && picRef.url.startsWith("https://")) {
    candidates.push(picRef.url);
  }
  if (picRef.bucket && picRef.path) {
    const cleanBucket = picRef.bucket.trim().toLowerCase();
    const cleanPath = picRef.path.trim();
    if (
      BUCKET_RE.test(cleanBucket) &&
      cleanPath.startsWith("/") &&
      !cleanPath.includes("..") &&
      !/[\s"'\\<>]/.test(cleanPath)
    ) {
      const s3Region = REGION_MAP[region].s3Region;
      candidates.push(
        `https://${cleanBucket}.s3.${s3Region}.amazonaws.com${cleanPath}`,
        `https://${cleanBucket}.s3.amazonaws.com${cleanPath}`,
      );
    }
  }
  return candidates;
}

async function readBoundedBytes(res: Response, maxBytes: number): Promise<Buffer> {
  const lenHeader = res.headers.get("content-length");
  if (lenHeader && Number(lenHeader) > maxBytes) {
    throw new Error("Tuya-Bild überschreitet Größenlimit.");
  }
  if (!res.body) return Buffer.alloc(0);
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
        throw new Error("Tuya-Bild überschreitet Größenlimit.");
      }
      chunks.push(value);
    }
  }
  return Buffer.concat(chunks);
}

let cachedOpenApiToken: { token: string; expiresAt: number } | null = null;

async function getTuyaOpenApiToken(
  cfg: Pick<TuyaConfig, "accessId" | "accessSecret" | "region">,
): Promise<string | null> {
  if (!cfg.accessId || !cfg.accessSecret) return null;
  if (cachedOpenApiToken && cachedOpenApiToken.expiresAt > Date.now() + 30_000) {
    return cachedOpenApiToken.token;
  }
  const base = REGION_MAP[cfg.region].apiBase;
  const pathWithQuery = "/v1.0/token?grant_type=1";
  const sig = createTuyaOpenApiSignature({
    accessId: cfg.accessId,
    accessSecret: cfg.accessSecret,
    method: "GET",
    pathWithQuery,
  });
  const res = await fetch(`${base}${pathWithQuery}`, {
    method: "GET",
    headers: {
      client_id: cfg.accessId,
      sign: sig.sign,
      t: sig.t,
      nonce: sig.nonce,
      sign_method: "HMAC-SHA256",
    },
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    success?: boolean;
    result?: { access_token?: string; expire_time?: number };
  };
  const token = json?.result?.access_token;
  if (!json?.success || typeof token !== "string" || !token) return null;
  const ttlMs = Math.max(60, Number(json.result?.expire_time ?? 3600)) * 1000;
  cachedOpenApiToken = { token, expiresAt: Date.now() + ttlMs };
  return token;
}

export function buildMovementConfigsSignAttempts(
  deviceId: string,
  bucket: string,
  filePath: string,
): Array<{ requestPath: string; signPath: string }> {
  const cleanBucket = bucket.trim();
  const cleanPath = filePath.trim();
  if (
    !deviceId.trim() ||
    !cleanBucket ||
    !cleanPath.startsWith("/") ||
    cleanPath.includes("..") ||
    /[&#?\s"'\\<>]/.test(cleanPath)
  ) {
    return [];
  }
  const basePath = `/v1.0/devices/${encodeURIComponent(deviceId.trim())}/movement-configs`;
  const rawQueryPath = `${basePath}?bucket=${encodeURIComponent(cleanBucket)}&file_path=${cleanPath}`;
  const encodedQueryPath = `${basePath}?bucket=${encodeURIComponent(cleanBucket)}&file_path=${encodeURIComponent(cleanPath)}`;
  if (rawQueryPath === encodedQueryPath) {
    return [{ requestPath: rawQueryPath, signPath: rawQueryPath }];
  }
  return [
    { requestPath: rawQueryPath, signPath: rawQueryPath },
    { requestPath: encodedQueryPath, signPath: rawQueryPath },
    { requestPath: encodedQueryPath, signPath: encodedQueryPath },
  ];
}

async function resolveTuyaOpenApiSignedPicUrl(
  picRef: TuyaPicReference,
  deviceId: string,
  cfg: Pick<TuyaConfig, "accessId" | "accessSecret" | "region">,
): Promise<string | null> {
  if (!picRef.bucket || !picRef.path || !deviceId || !cfg.accessId || !cfg.accessSecret) {
    return null;
  }
  try {
    const token = await getTuyaOpenApiToken(cfg);
    if (!token) return null;
    const base = REGION_MAP[cfg.region].apiBase;
    const attempts = buildMovementConfigsSignAttempts(deviceId, picRef.bucket, picRef.path);
    for (const attempt of attempts) {
      const sig = createTuyaOpenApiSignature({
        accessId: cfg.accessId,
        accessSecret: cfg.accessSecret,
        method: "GET",
        pathWithQuery: attempt.signPath,
        accessToken: token,
      });
      const res = await fetch(`${base}${attempt.requestPath}`, {
        method: "GET",
        headers: {
          client_id: cfg.accessId,
          access_token: token,
          sign: sig.sign,
          t: sig.t,
          nonce: sig.nonce,
          sign_method: "HMAC-SHA256",
        },
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) continue;
      const json = (await res.json()) as { success?: boolean; code?: number; result?: unknown };
      if (json?.success) {
        const signedUrl =
          typeof json.result === "string"
            ? json.result.trim()
            : json.result &&
                typeof json.result === "object" &&
                typeof (json.result as Record<string, unknown>).url === "string"
              ? String((json.result as Record<string, unknown>).url).trim()
              : "";
        if (signedUrl.startsWith("https://")) return signedUrl;
      }
      if (json?.code !== 1004) break;
    }
    return null;
  } catch {
    return null;
  }
}

const cachedDeviceUids = new Map<string, string>();

async function resolveTuyaDeviceUid(
  deviceId: string,
  cfg: Pick<TuyaConfig, "accessId" | "accessSecret" | "region">,
): Promise<string | null> {
  const fromEnv = env("TUYA_UID")?.trim();
  if (fromEnv) return fromEnv;
  const cached = cachedDeviceUids.get(deviceId);
  if (cached) return cached;
  try {
    const token = await getTuyaOpenApiToken(cfg);
    if (!token) return null;
    const base = REGION_MAP[cfg.region].apiBase;
    const pathWithQuery = `/v1.0/devices/${encodeURIComponent(deviceId)}`;
    const sig = createTuyaOpenApiSignature({
      accessId: cfg.accessId,
      accessSecret: cfg.accessSecret,
      method: "GET",
      pathWithQuery,
      accessToken: token,
    });
    const res = await fetch(`${base}${pathWithQuery}`, {
      method: "GET",
      headers: {
        client_id: cfg.accessId,
        access_token: token,
        sign: sig.sign,
        t: sig.t,
        nonce: sig.nonce,
        sign_method: "HMAC-SHA256",
      },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      success?: boolean;
      result?: { uid?: string };
    };
    const uid = typeof json?.result?.uid === "string" ? json.result.uid.trim() : "";
    if (json?.success && uid) {
      cachedDeviceUids.set(deviceId, uid);
      return uid;
    }
  } catch {
    // ignore
  }
  return null;
}

export async function resolveTuyaLiveStreamUrl(
  deviceId: string,
  cfg: Pick<TuyaConfig, "accessId" | "accessSecret" | "region">,
): Promise<string | null> {
  if (!deviceId || !cfg.accessId || !cfg.accessSecret) return null;
  try {
    const token = await getTuyaOpenApiToken(cfg);
    if (!token) return null;
    const uid = await resolveTuyaDeviceUid(deviceId, cfg);
    const base = REGION_MAP[cfg.region].apiBase;
    const body = JSON.stringify({ type: "hls" });
    const paths = [
      ...(uid
        ? [
            `/v1.0/users/${encodeURIComponent(uid)}/devices/${encodeURIComponent(deviceId)}/stream/actions/allocate`,
          ]
        : []),
      `/v1.0/devices/${encodeURIComponent(deviceId)}/stream/actions/allocate`,
    ];
    for (const pathWithQuery of paths) {
      const sig = createTuyaOpenApiSignature({
        accessId: cfg.accessId,
        accessSecret: cfg.accessSecret,
        method: "POST",
        pathWithQuery,
        body,
        accessToken: token,
      });
      const res = await fetch(`${base}${pathWithQuery}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          client_id: cfg.accessId,
          access_token: token,
          sign: sig.sign,
          t: sig.t,
          nonce: sig.nonce,
          sign_method: "HMAC-SHA256",
        },
        body,
        signal: AbortSignal.timeout(4500),
      });
      if (!res.ok) continue;
      const json = (await res.json()) as {
        success?: boolean;
        result?: { url?: string };
      };
      const streamUrl =
        typeof json?.result?.url === "string" ? json.result.url.trim() : "";
      const safe = safeDoorbellStreamUrl(streamUrl);
      if (json?.success && safe) return safe;
    }
  } catch {
    // ignore
  }
  return null;
}

export async function captureTuyaCameraSnapshot(
  deviceId: string,
  cfg: Pick<TuyaConfig, "accessId" | "accessSecret" | "region">,
): Promise<string> {
  if (!deviceId || !cfg.accessId || !cfg.accessSecret) return "";
  try {
    const token = await getTuyaOpenApiToken(cfg);
    if (!token) return "";
    const base = REGION_MAP[cfg.region].apiBase;
    const pathWithQuery = `/v1.0/cameras/${encodeURIComponent(deviceId)}/actions/capture`;
    const body = "{}";
    const sig = createTuyaOpenApiSignature({
      accessId: cfg.accessId,
      accessSecret: cfg.accessSecret,
      method: "POST",
      pathWithQuery,
      body,
      accessToken: token,
    });
    const res = await fetch(`${base}${pathWithQuery}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        client_id: cfg.accessId,
        access_token: token,
        sign: sig.sign,
        t: sig.t,
        nonce: sig.nonce,
        sign_method: "HMAC-SHA256",
      },
      body,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return "";
    const json = (await res.json()) as {
      success?: boolean;
      result?: unknown;
    };
    if (!json?.success || !json.result) return "";
    const picRef = tryDecodePicMetadata(json.result);
    if (!picRef) return "";
    return await fetchAndDecryptTuyaDoorbellImage(picRef, cfg.region, {
      deviceId,
      accessId: cfg.accessId,
      accessSecret: cfg.accessSecret,
    });
  } catch {
    return "";
  }
}

export async function fetchAndDecryptTuyaDoorbellImage(
  picRef: TuyaPicReference,
  region: TuyaRegion,
  openApiContext?: {
    deviceId: string;
    accessId: string;
    accessSecret: string;
  },
): Promise<string> {
  const candidates = buildSafeTuyaCandidateUrls(picRef, region);
  if (openApiContext) {
    const signed = await resolveTuyaOpenApiSignedPicUrl(picRef, openApiContext.deviceId, {
      accessId: openApiContext.accessId,
      accessSecret: openApiContext.accessSecret,
      region,
    });
    if (signed) {
      candidates.unshift(signed);
    }
  }
  for (const rawUrl of candidates) {
    try {
      const safeUrl = await assertSafePublicUrl(rawUrl, { httpsOnly: true });
      const parsed = new URL(safeUrl);
      if (!isAllowedTuyaMediaHost(parsed.hostname)) continue;

      const res = await fetch(safeUrl, {
        redirect: "error",
        signal: AbortSignal.timeout(4500),
      });
      if (!res.ok) continue;
      const buf = await readBoundedBytes(res, MAX_PIC_DOWNLOAD_BYTES);
      const dataUrl = decryptTuyaPicBuffer(buf, picRef.key);
      if (dataUrl) return dataUrl;
    } catch {
      // try next candidate URL safely
    }
  }
  return "";
}

export function createTuyaOpenApiSignature(params: {
  accessId: string;
  accessSecret: string;
  method: string;
  pathWithQuery: string;
  body?: string;
  accessToken?: string;
  timestampMs?: string;
  nonce?: string;
}): { t: string; nonce: string; sign: string } {
  const t = params.timestampMs ?? String(Date.now());
  const nonce = params.nonce ?? randomUUID().replace(/-/g, "");
  const bodyHash = createHash("sha256")
    .update(params.body ?? "", "utf8")
    .digest("hex");
  const stringToSign = [
    params.method.toUpperCase(),
    bodyHash,
    "",
    params.pathWithQuery,
  ].join("\n");
  const signStr = `${params.accessId}${params.accessToken ?? ""}${t}${nonce}${stringToSign}`;
  const sign = createHmac("sha256", params.accessSecret)
    .update(signStr, "utf8")
    .digest("hex")
    .toUpperCase();
  return { t, nonce, sign };
}

export async function pushDoorbellToBoard(options: {
  boardId?: string;
  boardCode?: string;
  smeeUrl?: string;
  title?: string;
  image?: string;
  streamUrl?: string;
  silent?: boolean;
  source?: DoorbellSource;
  durationSec?: number;
}): Promise<{ ok: boolean; event: DoorbellEvent | null; error?: string }> {
  let candidateSmeeUrl = (options.smeeUrl ?? "").trim();
  let dbFailureMessage = "";

  if (!candidateSmeeUrl) {
    try {
      const { ensureBoardSmeeUrl, rowToBoard } = await import("./board.server.ts");
      const { query } = await import("./db.ts");
      type BoardRow = import("./board.server.ts").BoardRow;

      let row: BoardRow | undefined;
      if (options.boardId) {
        const res = await query<BoardRow>(
          "SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards WHERE id = $1 LIMIT 1",
          [options.boardId],
        );
        row = res.rows[0];
      } else if (options.boardCode) {
        const res = await query<BoardRow>(
          "SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards WHERE upper(code) = upper($1) LIMIT 1",
          [options.boardCode],
        );
        row = res.rows[0];
      } else {
        const res = await query<BoardRow>(
          "SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards ORDER BY created_at ASC LIMIT 1",
        );
        row = res.rows[0];
      }

      if (row) {
        const ensured = await ensureBoardSmeeUrl(row);
        const board = rowToBoard(ensured);
        candidateSmeeUrl = board.prefs?.smeeUrl ?? "";
      }
    } catch (err) {
      dbFailureMessage = err instanceof Error ? err.message : String(err);
    }
  }

  if (!candidateSmeeUrl) {
    candidateSmeeUrl = env("TUYA_SMEE_URL") ?? env("SMEE_URL") ?? "";
  }

  if (!candidateSmeeUrl) {
    return {
      ok: false,
      event: null,
      error: dbFailureMessage
        ? `Datenbank auf dem Server nicht bereit (${dbFailureMessage}). Alternativ TUYA_SMEE_URL auf dem Server oder SMEE_URL auf Render setzen.`
        : "Board nicht gefunden.",
    };
  }

  let smeeUrl: string;
  try {
    smeeUrl = assertSafeSmeeUrl(candidateSmeeUrl);
  } catch {
    return { ok: false, event: null, error: "Ungültiger Monitor-Link (Smee)." };
  }

  const safeImage = safeDoorbellImageUrl(options.image);
  const safeStream = safeDoorbellStreamUrl(options.streamUrl);
  const cleanTitle = (options.title ?? "Es klingelt an der Haustür")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 140);
  const durationSec = Math.max(
    5,
    Math.min(60, Math.round(options.durationSec ?? DOORBELL_DEFAULT_DURATION_SEC)),
  );

  const event: DoorbellEvent = {
    id: `ring-${Date.now()}-${randomBytes(4).toString("hex")}`,
    at: new Date().toISOString(),
    title: cleanTitle || "Es klingelt an der Haustür",
    ...(safeImage ? { image: safeImage } : {}),
    ...(safeStream ? { streamUrl: safeStream } : {}),
    ...(options.silent ? { silent: true } : {}),
    source: options.source ?? "tuya",
    durationSec,
  };

  try {
    let payloadBody = JSON.stringify({ doorbell: event });
    let posted = await fetch(smeeUrl, {
      method: "POST",
      redirect: "error",
      headers: { "content-type": "application/json" },
      body: payloadBody,
      signal: AbortSignal.timeout(5000),
    });
    if (posted.status === 413 && event.image) {
      const fallbackEvent: DoorbellEvent = {
        id: event.id,
        at: event.at,
        title: event.title,
        ...(event.streamUrl ? { streamUrl: event.streamUrl } : {}),
        ...(event.silent ? { silent: true } : {}),
        source: event.source,
        durationSec: event.durationSec,
      };
      payloadBody = JSON.stringify({ doorbell: fallbackEvent });
      posted = await fetch(smeeUrl, {
        method: "POST",
        redirect: "error",
        headers: { "content-type": "application/json" },
        body: payloadBody,
        signal: AbortSignal.timeout(5000),
      });
      return {
        ok: posted.ok,
        event: posted.ok ? fallbackEvent : null,
        ...(posted.ok ? {} : { error: `Monitor-Link Status ${posted.status}` }),
      };
    }
    return {
      ok: posted.ok,
      event: posted.ok ? event : null,
      ...(posted.ok ? {} : { error: `Monitor-Link Status ${posted.status}` }),
    };
  } catch {
    return { ok: false, event: null, error: "Monitor-Link nicht erreichbar." };
  }
}

export function verifyWebhookSecret(
  providedSecret: string | null | undefined,
  expectedSecret: string,
): boolean {
  if (!expectedSecret || expectedSecret.length < 16 || !providedSecret) {
    return false;
  }
  const a = createHash("sha256").update(providedSecret.trim(), "utf8").digest();
  const b = createHash("sha256").update(expectedSecret.trim(), "utf8").digest();
  return timingSafeEqual(a, b);
}

const WEBHOOK_RING_SCHEMA = z
  .object({
    boardCode: z.string().trim().min(2).max(32).optional(),
    smeeUrl: z.string().trim().max(300).optional(),
    title: z.string().trim().min(1).max(140).optional(),
    image: z.string().max(750_000).optional(),
    streamUrl: z.string().trim().max(2048).optional(),
    silent: z.boolean().optional(),
    durationSec: z.number().int().min(5).max(60).optional(),
    deviceId: z.string().trim().max(80).optional(),
  })
  .strict();

function extractBearerOrHeaderSecret(headers: Headers): string {
  const auth = headers.get("authorization") ?? "";
  if (auth.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7).trim();
  }
  return (headers.get("x-tuya-webhook-secret") ?? "").trim();
}

async function readBoundedRequestText(
  req: Request,
  maxBytes: number,
): Promise<string> {
  const lenHeader = req.headers.get("content-length");
  if (lenHeader && Number(lenHeader) > maxBytes) {
    throw new Error("Payload zu groß.");
  }
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new Error("Payload zu groß.");
      }
      chunks.push(value);
    }
  }
  return Buffer.concat(chunks).toString("utf8");
}

function jsonResponse(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

export async function handleTuyaRingRequest(req: Request): Promise<Response> {
  const method = (req.method ?? "GET").toUpperCase();
  if (method !== "POST") {
    return jsonResponse(405, { ok: false, error: "Method Not Allowed" });
  }

  const cfg = getTuyaConfig();
  if (!cfg.webhookConfigured) {
    return jsonResponse(503, {
      ok: false,
      error: "TUYA_WEBHOOK_SECRET ist auf dem Server nicht konfiguriert.",
    });
  }

  const provided = extractBearerOrHeaderSecret(req.headers);
  if (!verifyWebhookSecret(provided, cfg.webhookSecret)) {
    return jsonResponse(401, { ok: false, error: "Nicht autorisiert." });
  }

  let rawText = "";
  try {
    rawText = await readBoundedRequestText(req, MAX_WEBHOOK_BODY_BYTES);
  } catch {
    return jsonResponse(413, { ok: false, error: "Nutzlast zu groß." });
  }

  let parsedBody: unknown = {};
  if (rawText.trim()) {
    try {
      parsedBody = JSON.parse(rawText);
    } catch {
      return jsonResponse(400, { ok: false, error: "Ungültiges JSON." });
    }
  }

  const validated = WEBHOOK_RING_SCHEMA.safeParse(parsedBody);
  if (!validated.success) {
    return jsonResponse(400, { ok: false, error: "Ungültiges Klingel-Format." });
  }

  const data = validated.data;
  if (
    cfg.deviceIds.size > 0 &&
    data.deviceId &&
    !cfg.deviceIds.has(data.deviceId)
  ) {
    return jsonResponse(403, { ok: false, error: "Unbekannte Device-ID." });
  }

  const pushed = await pushDoorbellToBoard({
    boardCode: data.boardCode ?? (cfg.boardCode || undefined),
    smeeUrl: data.smeeUrl,
    title: data.title ?? "Es klingelt an der Haustür",
    image: data.image,
    streamUrl: data.streamUrl,
    silent: data.silent,
    source: "webhook",
    durationSec: data.durationSec,
  });

  if (!pushed.ok || !pushed.event) {
    return jsonResponse(502, {
      ok: false,
      error: pushed.error ?? "Klingelsignal konnte nicht weitergeleitet werden.",
    });
  }

  runtimeState.lastEventAt = pushed.event.at;
  runtimeState.lastError = null;
  return jsonResponse(200, {
    ok: true,
    id: pushed.event.id,
    at: pushed.event.at,
  });
}

/* ============================================================
   Passive TuyaOpenMQ (Pulsar WebSocket) Receiver for Battery Doorbells
   ============================================================ */

type OpenMqRuntimeState = {
  started: boolean;
  openMqState: TuyaBridgeStatus["openMqState"];
  lastEventAt: string | null;
  lastError: string | null;
  socket: TLSSocket | null;
  retryTimer: ReturnType<typeof setTimeout> | null;
  pingTimer: ReturnType<typeof setInterval> | null;
  backoffMs: number;
  recentSignals: Map<string, number>;
};

const GLOBAL_KEY = "__herdTuyaOpenMqState";

function getRuntimeState(): OpenMqRuntimeState {
  const g = globalThis as Record<string, unknown>;
  if (!g[GLOBAL_KEY]) {
    g[GLOBAL_KEY] = {
      started: false,
      openMqState: "disabled",
      lastEventAt: null,
      lastError: null,
      socket: null,
      retryTimer: null,
      pingTimer: null,
      backoffMs: 2000,
      recentSignals: new Map<string, number>(),
    } satisfies OpenMqRuntimeState;
  }
  return g[GLOBAL_KEY] as OpenMqRuntimeState;
}

const runtimeState = getRuntimeState();

function buildMaskedWsFrame(opcode: number, payload: Buffer): Buffer {
  const maskKey = randomBytes(4);
  const len = payload.length;
  let header: Buffer;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 0x80 | len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 0x80 | 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 0x80 | 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  const masked = Buffer.allocUnsafe(len);
  for (let i = 0; i < len; i += 1) {
    masked[i] = payload[i] ^ maskKey[i & 3];
  }
  return Buffer.concat([header, maskKey, masked]);
}

function sendWsText(socket: TLSSocket, text: string): void {
  if (!socket.writable) return;
  socket.write(buildMaskedWsFrame(0x1, Buffer.from(text, "utf8")));
}

function sendWsPong(socket: TLSSocket, payload: Buffer): void {
  if (!socket.writable) return;
  socket.write(buildMaskedWsFrame(0xa, payload.subarray(0, 125)));
}

function sendWsPing(socket: TLSSocket): void {
  if (!socket.writable) return;
  socket.write(buildMaskedWsFrame(0x9, Buffer.from("herd", "utf8")));
}

function shouldEmitDeviceSignal(
  deviceId: string,
  kind: "wake" | "ring" | "pic",
  cooldownMs = 15_000,
): boolean {
  const key = `${deviceId}:${kind}`;
  const now = Date.now();
  const prev = runtimeState.recentSignals.get(key) ?? 0;
  if (now - prev < cooldownMs) {
    return false;
  }
  runtimeState.recentSignals.set(key, now);
  if (runtimeState.recentSignals.size > 64) {
    for (const [k, ts] of runtimeState.recentSignals.entries()) {
      if (now - ts > 60_000) runtimeState.recentSignals.delete(k);
    }
  }
  return true;
}

async function handleOpenMqMessage(
  rawText: string,
  cfg: TuyaConfig,
  socket: TLSSocket,
): Promise<void> {
  let msg: unknown;
  try {
    msg = JSON.parse(rawText);
  } catch {
    return;
  }
  if (!msg || typeof msg !== "object" || Array.isArray(msg)) return;
  const rec = msg as Record<string, unknown>;

  if (typeof rec.messageId === "string" && rec.messageId) {
    sendWsText(socket, JSON.stringify({ messageId: rec.messageId }));
  }

  let payloadObj: Record<string, unknown> | null = null;
  if (typeof rec.payload === "string") {
    const decoded = Buffer.from(rec.payload, "base64").toString("utf8");
    const parsed = tryParseJson(decoded) ?? tryParseJson(rec.payload);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      payloadObj = parsed as Record<string, unknown>;
    }
  } else if (rec.payload && typeof rec.payload === "object" && !Array.isArray(rec.payload)) {
    payloadObj = rec.payload as Record<string, unknown>;
  } else if (typeof rec.data === "string") {
    payloadObj = rec;
  }

  if (!payloadObj) return;

  const msgProps =
    rec.properties && typeof rec.properties === "object" && !Array.isArray(rec.properties)
      ? (rec.properties as Record<string, unknown>)
      : null;

  let decrypted: unknown = payloadObj;
  if (typeof payloadObj.data === "string") {
    const encryptType =
      typeof payloadObj.encryptType === "string"
        ? payloadObj.encryptType
        : typeof payloadObj.em === "string"
          ? payloadObj.em
          : msgProps && typeof msgProps.encryptType === "string"
            ? msgProps.encryptType
            : msgProps && typeof msgProps.em === "string"
              ? msgProps.em
              : undefined;
    try {
      decrypted = decryptTuyaOpenMqData(
        payloadObj.data,
        cfg.accessSecret,
        encryptType,
      );
    } catch {
      return;
    }
  }

  const includeWakeup = env("TUYA_TRIGGER_ON_WAKEUP")?.toLowerCase() !== "false";
  const signal = extractTuyaDoorbellSignal(decrypted, cfg.deviceIds, {
    includeWakeup,
  });
  if (!signal) return;
  const kind = signal.isWakeup ? "wake" : signal.hasPic ? "pic" : "ring";
  if (!shouldEmitDeviceSignal(signal.deviceId, kind, signal.isWakeup ? 75_000 : 15_000)) {
    return;
  }

  const durationSec = signal.isWakeup ? 60 : DOORBELL_DEFAULT_DURATION_SEC;
  const recentWakeTs = runtimeState.recentSignals.get(`${signal.deviceId}:wake`) ?? 0;
  const hadRecentWake = Date.now() - recentWakeTs < 75_000;

  if (!hadRecentWake || kind === "wake") {
    const pushed = await pushDoorbellToBoard({
      boardCode: cfg.boardCode || undefined,
      title: signal.title,
      source: "tuya",
      durationSec,
    });
    if (pushed.ok && pushed.event) {
      runtimeState.lastEventAt = pushed.event.at;
      runtimeState.lastError = null;
    } else if (pushed.error) {
      runtimeState.lastError = pushed.error;
    }
  }

  if (signal.isWakeup) {
    let streamUrl = await resolveTuyaLiveStreamUrl(signal.deviceId, cfg);
    if (!streamUrl) {
      await new Promise((r) => setTimeout(r, 2500));
      streamUrl = await resolveTuyaLiveStreamUrl(signal.deviceId, cfg);
    }
    if (streamUrl) {
      await pushDoorbellToBoard({
        boardCode: cfg.boardCode || undefined,
        title: signal.title,
        streamUrl,
        silent: true,
        source: "tuya",
        durationSec: 60,
      });
    } else {
      const capImg = await captureTuyaCameraSnapshot(signal.deviceId, cfg);
      if (capImg) {
        await pushDoorbellToBoard({
          boardCode: cfg.boardCode || undefined,
          title: signal.title,
          image: capImg,
          silent: true,
          source: "tuya",
          durationSec: 60,
        });
      }
    }
  }

  if (signal.picRef) {
    const image = await fetchAndDecryptTuyaDoorbellImage(signal.picRef, cfg.region, {
      deviceId: signal.deviceId,
      accessId: cfg.accessId,
      accessSecret: cfg.accessSecret,
    });
    if (image) {
      await pushDoorbellToBoard({
        boardCode: cfg.boardCode || undefined,
        title: signal.title,
        image,
        silent: hadRecentWake,
        source: "tuya",
        durationSec: DOORBELL_DEFAULT_DURATION_SEC,
      });
    }
  }
}

function scheduleOpenMqReconnect(): void {
  if (runtimeState.retryTimer) return;
  const cfg = getTuyaConfig();
  if (!cfg.configured) {
    runtimeState.openMqState = "disabled";
    return;
  }
  runtimeState.openMqState = "backoff";
  const delay = runtimeState.backoffMs;
  runtimeState.backoffMs = Math.min(runtimeState.backoffMs * 2, 60_000);
  runtimeState.retryTimer = setTimeout(() => {
    runtimeState.retryTimer = null;
    connectOpenMq();
  }, delay);
  runtimeState.retryTimer.unref?.();
}

function cleanupOpenMqSocket(): void {
  if (runtimeState.pingTimer) {
    clearInterval(runtimeState.pingTimer);
    runtimeState.pingTimer = null;
  }
  if (runtimeState.socket) {
    try {
      runtimeState.socket.destroy();
    } catch {
      // ignore
    }
    runtimeState.socket = null;
  }
}

function connectOpenMq(): void {
  const cfg = getTuyaConfig();
  if (!cfg.configured) {
    runtimeState.openMqState = "disabled";
    return;
  }
  if (runtimeState.socket) return;

  const endpoints = REGION_MAP[cfg.region];
  const topicEnv = cfg.openMqEnv === "test" ? "event-test" : "event";
  const wsPath =
    `/ws/v2/consumer/persistent/${encodeURIComponent(cfg.accessId)}/out/${topicEnv}/` +
    `${encodeURIComponent(cfg.accessId)}-sub?ackTimeoutMillis=3000&subscriptionType=Failover`;

  const wsKey = randomBytes(16).toString("base64");
  const expectedAccept = createHash("sha1")
    .update(`${wsKey}${WS_GUID}`, "utf8")
    .digest("base64");
  const password = computeTuyaOpenMqPassword(cfg.accessId, cfg.accessSecret);

  runtimeState.openMqState = "connecting";

  let upgraded = false;
  let rxBuffer = Buffer.alloc(0);
  let fragmentedChunks: Buffer[] = [];
  let fragmentedOpcode = 0;

  const socket = tlsConnect({
    host: endpoints.mqHost,
    port: TUYA_MQ_PORT,
    servername: endpoints.mqHost,
    minVersion: "TLSv1.2",
  });
  runtimeState.socket = socket;

  const failAndReconnect = (reason: string) => {
    runtimeState.lastError = reason;
    cleanupOpenMqSocket();
    scheduleOpenMqReconnect();
  };

  socket.on("secureConnect", () => {
    const reqLines = [
      `GET ${wsPath} HTTP/1.1`,
      `Host: ${endpoints.mqHost}:${TUYA_MQ_PORT}`,
      "Upgrade: websocket",
      "Connection: Upgrade",
      `Sec-WebSocket-Key: ${wsKey}`,
      "Sec-WebSocket-Version: 13",
      `username: ${cfg.accessId}`,
      `password: ${password}`,
      "",
      "",
    ];
    socket.write(reqLines.join("\r\n"));
  });

  socket.on("data", (chunk: Buffer) => {
    rxBuffer = Buffer.concat([rxBuffer, chunk]);
    if (rxBuffer.length > MAX_WS_FRAME_BYTES * 2) {
      failAndReconnect("TuyaOpenMQ Frame überschreitet Größenlimit.");
      return;
    }

    if (!upgraded) {
      const headerEnd = rxBuffer.indexOf("\r\n\r\n");
      if (headerEnd === -1) return;
      const headerBlock = rxBuffer.subarray(0, headerEnd).toString("utf8");
      rxBuffer = rxBuffer.subarray(headerEnd + 4);
      const lines = headerBlock.split("\r\n");
      const statusLine = lines[0] ?? "";
      if (!statusLine.includes(" 101 ")) {
        failAndReconnect(`TuyaOpenMQ Handshake abgelehnt (${statusLine.trim()}).`);
        return;
      }
      let acceptHeader = "";
      for (const line of lines.slice(1)) {
        const sep = line.indexOf(":");
        if (sep <= 0) continue;
        if (line.slice(0, sep).trim().toLowerCase() === "sec-websocket-accept") {
          acceptHeader = line.slice(sep + 1).trim();
        }
      }
      if (acceptHeader !== expectedAccept) {
        failAndReconnect("TuyaOpenMQ WebSocket-Signatur ungültig.");
        return;
      }
      upgraded = true;
      runtimeState.openMqState = "connected";
      runtimeState.lastError = null;
      runtimeState.backoffMs = 2000;
      runtimeState.pingTimer = setInterval(() => {
        if (runtimeState.socket) sendWsPing(runtimeState.socket);
      }, 25_000);
      runtimeState.pingTimer.unref?.();
    }

    while (rxBuffer.length >= 2) {
      const b0 = rxBuffer[0];
      const b1 = rxBuffer[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let payloadLen = b1 & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (rxBuffer.length < 4) return;
        payloadLen = rxBuffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (rxBuffer.length < 10) return;
        const bigLen = Number(rxBuffer.readBigUInt64BE(2));
        if (!Number.isFinite(bigLen) || bigLen > MAX_WS_FRAME_BYTES) {
          failAndReconnect("TuyaOpenMQ Frame zu groß.");
          return;
        }
        payloadLen = bigLen;
        offset = 10;
      }

      if (payloadLen > MAX_WS_FRAME_BYTES) {
        failAndReconnect("TuyaOpenMQ Frame zu groß.");
        return;
      }

      const maskLen = masked ? 4 : 0;
      if (rxBuffer.length < offset + maskLen + payloadLen) return;

      let payload = rxBuffer.subarray(
        offset + maskLen,
        offset + maskLen + payloadLen,
      );
      if (masked) {
        const maskKey = rxBuffer.subarray(offset, offset + 4);
        const unmasked = Buffer.allocUnsafe(payloadLen);
        for (let i = 0; i < payloadLen; i += 1) {
          unmasked[i] = payload[i] ^ maskKey[i & 3];
        }
        payload = unmasked;
      }
      rxBuffer = rxBuffer.subarray(offset + maskLen + payloadLen);

      if (opcode === 0x8) {
        failAndReconnect("TuyaOpenMQ Verbindung geschlossen.");
        return;
      }
      if (opcode === 0x9) {
        sendWsPong(socket, payload);
        continue;
      }
      if (opcode === 0xa) {
        continue;
      }

      if (opcode === 0x1 || opcode === 0x2) {
        if (fin) {
          if (opcode === 0x1) {
            void handleOpenMqMessage(payload.toString("utf8"), cfg, socket);
          }
        } else {
          fragmentedOpcode = opcode;
          fragmentedChunks = [payload];
        }
      } else if (opcode === 0x0 && fragmentedChunks.length > 0) {
        fragmentedChunks.push(payload);
        if (fin) {
          const full = Buffer.concat(fragmentedChunks);
          const kind = fragmentedOpcode;
          fragmentedChunks = [];
          fragmentedOpcode = 0;
          if (kind === 0x1 && full.length <= MAX_WS_FRAME_BYTES) {
            void handleOpenMqMessage(full.toString("utf8"), cfg, socket);
          }
        }
      }
    }
  });

  socket.on("error", (err) => {
    failAndReconnect(err?.message || "TuyaOpenMQ Verbindungsfehler.");
  });

  socket.on("close", () => {
    if (runtimeState.socket === socket) {
      cleanupOpenMqSocket();
      scheduleOpenMqReconnect();
    }
  });
}

export function ensureTuyaOpenMqStarted(): void {
  const cfg = getTuyaConfig();
  if (!cfg.configured) {
    runtimeState.openMqState = "disabled";
    return;
  }
  if (runtimeState.started && (runtimeState.socket || runtimeState.retryTimer)) {
    return;
  }
  runtimeState.started = true;
  connectOpenMq();
}

export function getTuyaBridgeStatus(): TuyaBridgeStatus {
  const cfg = getTuyaConfig();
  if (cfg.configured) {
    ensureTuyaOpenMqStarted();
  }
  return {
    configured: cfg.configured,
    webhookConfigured: cfg.webhookConfigured,
    region: cfg.region,
    openMqState: cfg.configured ? runtimeState.openMqState : "disabled",
    lastEventAt: runtimeState.lastEventAt,
    lastError: runtimeState.lastError,
  };
}

// Keep unused-import lint clean for createCipheriv only if needed in tests; export a helper if useful
export function encryptTestAes128EcbForTests(
  plainJson: unknown,
  accessSecret: string,
): string {
  const key = Buffer.from(accessSecret.slice(8, 24), "utf8");
  const cipher = createCipheriv("aes-128-ecb", key, null);
  cipher.setAutoPadding(true);
  return Buffer.concat([
    cipher.update(JSON.stringify(plainJson), "utf8"),
    cipher.final(),
  ]).toString("base64");
}
