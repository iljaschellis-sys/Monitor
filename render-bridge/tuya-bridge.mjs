import { spawn } from "node:child_process";
import {
  createDecipheriv,
  createHash,
  createHmac,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import { chmodSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import http from "node:http";
import net from "node:net";
import { dirname, join } from "node:path";
import WebSocket from "ws";

const PORT = Number(process.env.PORT || 10000);
const GO2RTC_PORT = 1984;
const GO2RTC_HOST = "127.0.0.1";
const GO2RTC_CONFIG_PATH = "/tmp/go2rtc.yaml";

const SMEE_URL = (process.env.SMEE_URL || "").trim();
const PUBLIC_BASE_URL = (
  process.env.PUBLIC_BASE_URL ||
  process.env.RENDER_EXTERNAL_URL ||
  ""
)
  .trim()
  .replace(/\/+$/, "");

const TUYA_ACCESS_ID = (process.env.TUYA_ACCESS_ID || "").trim();
const TUYA_ACCESS_SECRET = (process.env.TUYA_ACCESS_SECRET || "").trim();
const TUYA_REGION = (process.env.TUYA_REGION || "eu").trim().toLowerCase();
const TUYA_ENV = (process.env.TUYA_ENV || "PROD").trim().toUpperCase() === "TEST" ? "TEST" : "PROD";
const TUYA_DEVICE_ID = (process.env.TUYA_DEVICE_ID || "").trim();

const TUYA_APP_EMAIL = (process.env.TUYA_APP_EMAIL || "").trim();
const TUYA_APP_PASSWORD = process.env.TUYA_APP_PASSWORD || "";
const TUYA_APP_HOST = (process.env.TUYA_APP_HOST || "protect-eu.ismartlife.me").trim();
const TUYA_APP_UID = (process.env.TUYA_APP_UID || "").trim();
const GO2RTC_RESOLUTION =
  (process.env.GO2RTC_RESOLUTION || "sd").trim().toLowerCase() === "hd" ? "hd" : "sd";
const GO2RTC_STREAM_NAME =
  (process.env.GO2RTC_STREAM_NAME || "doorbell").trim().replace(/[^A-Za-z0-9_-]/g, "") ||
  "doorbell";
const GO2RTC_SOURCE = (process.env.GO2RTC_SOURCE || "").trim();
const GO2RTC_LOG_LEVEL = ["trace", "debug", "info", "warn", "error"].includes(
  (process.env.GO2RTC_LOG_LEVEL || "").trim().toLowerCase(),
)
  ? (process.env.GO2RTC_LOG_LEVEL || "").trim().toLowerCase()
  : "info";

const BRIDGE_TOKEN = (process.env.BRIDGE_TOKEN || "").trim();
const DOORBELL_TITLE = (process.env.DOORBELL_TITLE || "Es klingelt an der Haustür").trim();
const DOORBELL_DURATION_SEC = Math.max(
  10,
  Math.min(120, Number(process.env.DOORBELL_DURATION_SEC || 35) || 35),
);

const REGION_WS_HOSTS = {
  eu: "wss://mqe.tuyaeu.com:8285",
  us: "wss://mqe.tuyaus.com:8285",
  cn: "wss://mqe.tuyacn.com:8285",
  in: "wss://mqe.tuyain.com:8285",
};

const state = {
  mqttConnected: false,
  go2rtcRunning: false,
  go2rtcPid: null,
  lastDoorbellAt: null,
  lastTriggerReason: null,
  lastWakePushMs: 0,
  lastRingPushMs: 0,
  allocatedStreamType: null,
  allocatedExpiresAt: 0,
  lastAllocateAttemptMs: 0,
  lastAllocateError: null,
  webrtcSupported: null,
  deviceProductName: null,
  lastSnapshotJpeg: null,
  lastSnapshotAt: 0,
};

function yamlQuote(value) {
  return JSON.stringify(String(value ?? ""));
}

const REGION_OPENAPI_HOSTS = {
  eu: "openapi.tuyaeu.com",
  us: "openapi.tuyaus.com",
  cn: "openapi.tuyacn.com",
  in: "openapi.tuyain.com",
};

function getGo2RtcSourceMode() {
  if (GO2RTC_SOURCE) return "custom";
  if (TUYA_APP_UID && TUYA_ACCESS_ID && TUYA_ACCESS_SECRET && TUYA_DEVICE_ID) return "openapi";
  if (TUYA_DEVICE_ID && TUYA_APP_EMAIL && TUYA_APP_PASSWORD) return "app";
  return "none";
}

function buildGo2RtcSource() {
  if (GO2RTC_SOURCE) return GO2RTC_SOURCE;
  if (TUYA_APP_UID && TUYA_ACCESS_ID && TUYA_ACCESS_SECRET && TUYA_DEVICE_ID) {
    const openapiHost = REGION_OPENAPI_HOSTS[TUYA_REGION] || REGION_OPENAPI_HOSTS.eu;
    return `tuya://${openapiHost}?device_id=${encodeURIComponent(TUYA_DEVICE_ID)}&uid=${encodeURIComponent(TUYA_APP_UID)}&client_id=${encodeURIComponent(TUYA_ACCESS_ID)}&client_secret=${encodeURIComponent(TUYA_ACCESS_SECRET)}&resolution=${GO2RTC_RESOLUTION}`;
  }
  if (!TUYA_DEVICE_ID || !TUYA_APP_EMAIL || !TUYA_APP_PASSWORD) return "";
  return `tuya://${TUYA_APP_HOST}?device_id=${encodeURIComponent(TUYA_DEVICE_ID)}&email=${encodeURIComponent(TUYA_APP_EMAIL)}&password=${encodeURIComponent(TUYA_APP_PASSWORD)}&resolution=${GO2RTC_RESOLUTION}`;
}

function hasGo2RtcConfig() {
  return Boolean(buildGo2RtcSource());
}

function writeGo2RtcConfig() {
  const source = buildGo2RtcSource();
  const streamsBlock = source
    ? `streams:\n  ${GO2RTC_STREAM_NAME}:\n    - ${yamlQuote(source)}\n`
    : "streams: {}\n";
  const yaml = [
    "api:",
    `  listen: ${yamlQuote(`${GO2RTC_HOST}:${GO2RTC_PORT}`)}`,
    '  origin: "*"',
    "",
    "rtsp:",
    '  listen: ""',
    "",
    "webrtc:",
    '  listen: ""',
    "  ice_servers:",
    '    - urls: ["stun:stun.l.google.com:19302"]',
    "",
    "log:",
    `  level: ${GO2RTC_LOG_LEVEL}`,
    "",
    streamsBlock,
  ].join("\n");
  writeFileSync(GO2RTC_CONFIG_PATH, yaml, { mode: 0o600 });
}

async function resolveGo2RtcBinary() {
  const candidates = [
    process.env.GO2RTC_BIN,
    "/usr/local/bin/go2rtc",
    join(process.cwd(), "bin", "go2rtc"),
    "/tmp/bin/go2rtc",
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  if (process.platform === "linux" && (process.arch === "x64" || process.arch === "arm64")) {
    const arch = process.arch === "arm64" ? "arm64" : "amd64";
    const target = "/tmp/bin/go2rtc";
    mkdirSync(dirname(target), { recursive: true });
    const url = `https://github.com/AlexxIT/go2rtc/releases/latest/download/go2rtc_linux_${arch}`;
    console.log(`[go2rtc] Lade Binary (${arch}) herunter …`);
    const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(60_000) });
    if (!res.ok) {
      throw new Error(`go2rtc Download fehlgeschlagen (${res.status})`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    writeFileSync(target, buf, { mode: 0o755 });
    chmodSync(target, 0o755);
    console.log(`[go2rtc] Binary bereit unter ${target} (${buf.length} Bytes)`);
    return target;
  }

  throw new Error("go2rtc Binary nicht gefunden und Auto-Download auf dieser Plattform nicht verfügbar.");
}

async function startGo2RtcSupervisor() {
  let binPath;
  try {
    binPath = await resolveGo2RtcBinary();
  } catch (err) {
    console.error("[go2rtc] Start übersprungen:", err instanceof Error ? err.message : err);
    return;
  }

  let retryDelay = 2000;
  const launch = () => {
    writeGo2RtcConfig();
    const child = spawn(binPath, ["-config", GO2RTC_CONFIG_PATH], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    state.go2rtcRunning = true;
    state.go2rtcPid = child.pid ?? null;
    console.log(`[go2rtc] Gestartet (PID ${child.pid}) auf ${GO2RTC_HOST}:${GO2RTC_PORT}`);

    child.stdout?.on("data", (chunk) => {
      const line = chunk.toString("utf8").trim();
      if (line) console.log(`[go2rtc] ${line}`);
    });
    child.stderr?.on("data", (chunk) => {
      const line = chunk.toString("utf8").trim();
      if (line) console.error(`[go2rtc] ${line}`);
    });
    child.on("exit", (code, signal) => {
      state.go2rtcRunning = false;
      state.go2rtcPid = null;
      console.warn(`[go2rtc] Beendet (code=${code}, signal=${signal}). Neustart in ${retryDelay} ms …`);
      setTimeout(launch, retryDelay);
      retryDelay = Math.min(retryDelay * 2, 30_000);
    });
  };

  launch();
}

function resolvePublicBase(req) {
  if (PUBLIC_BASE_URL) return PUBLIC_BASE_URL;
  if (req) {
    const proto = String(req.headers["x-forwarded-proto"] || "https").split(",")[0].trim();
    const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
    if (host) return `${proto}://${host}`;
  }
  return "";
}

function isVideoStreamAvailable() {
  if (!hasGo2RtcConfig()) return false;
  if (GO2RTC_SOURCE) return true;
  if (state.allocatedStreamType && state.allocatedExpiresAt > Date.now()) return true;
  if (state.webrtcSupported === false) return false;
  return true;
}

function buildDoorbellPayload(req, options = {}) {
  const base = resolvePublicBase(req);
  const src = encodeURIComponent(GO2RTC_STREAM_NAME);
  const cacheBust = Date.now();
  const videoOk = isVideoStreamAvailable() && Boolean(base);
  const hasSnapshot =
    Boolean(state.lastSnapshotJpeg) && Date.now() - state.lastSnapshotAt < 120_000 && Boolean(base);
  const productLabel = state.deviceProductName ? `Modell ${state.deviceProductName}` : "Dieses Klingelmodell";

  return {
    doorbell: {
      id: options.id || `tuya-${cacheBust}-${randomUUID().slice(0, 8)}`,
      at: new Date().toISOString(),
      title: options.title || DOORBELL_TITLE,
      source: options.source || "tuya",
      durationSec: DOORBELL_DURATION_SEC,
      videoSupported: videoOk,
      ...(videoOk
        ? {
            embedUrl: `${base}/stream.html?src=${src}&mode=mse,hls,webrtc`,
            streamUrl: `${base}/api/stream.m3u8?src=${src}&mp4`,
            mp4Url: `${base}/api/stream.mp4?src=${src}`,
            image: hasSnapshot
              ? `${base}/api/doorbell-pic.jpg?t=${cacheBust}`
              : `${base}/api/frame.jpeg?src=${src}&t=${cacheBust}`,
          }
        : {
            ...(hasSnapshot ? { image: `${base}/api/doorbell-pic.jpg?t=${cacheBust}` } : {}),
            note: hasSnapshot
              ? `Klingel-Foto aktiv (${productLabel} liefert kein Live-Video über Cloud-API).`
              : `Klingel-Signal aktiv (${productLabel} überträgt Live-Video nur in der Tuya/SmartLife-App).`,
          }),
    },
  };
}

async function pushSmeeDoorbell(reason, options = {}) {
  state.lastDoorbellAt = new Date().toISOString();
  state.lastTriggerReason = reason;

  if (!/^https:\/\/smee\.io\/[A-Za-z0-9_-]{4,100}$/.test(SMEE_URL)) {
    console.warn(`[Bridge] Keine gültige SMEE_URL konfiguriert – überspringe Push (${reason}).`);
    return false;
  }

  const payload = buildDoorbellPayload(null, options);
  try {
    const res = await fetch(SMEE_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(6000),
    });
    console.log(`[Bridge] Smee-Push Status: ${res.status} (${reason})`);
    return res.ok;
  } catch (err) {
    console.error(`[Bridge] Smee-Push Fehler (${reason}):`, err instanceof Error ? err.message : err);
    return false;
  }
}

function md5Hex(input) {
  return createHash("md5").update(input, "utf8").digest("hex");
}

function sha256Hex(input) {
  return createHash("sha256").update(input || "", "utf8").digest("hex");
}

const tuyaTokenCache = {
  token: "",
  expiresAt: 0,
};
let allocateInFlight = null;

async function tuyaOpenApiRequest(method, pathWithQuery, bodyObj = null, accessToken = "") {
  const host = REGION_OPENAPI_HOSTS[TUYA_REGION] || REGION_OPENAPI_HOSTS.eu;
  const t = String(Date.now());
  const bodyStr = bodyObj ? JSON.stringify(bodyObj) : "";
  const contentHash = sha256Hex(bodyStr);
  const upperMethod = method.toUpperCase();
  const stringToSign = `${upperMethod}\n${contentHash}\n\n${pathWithQuery}`;
  const signPayload = accessToken
    ? `${TUYA_ACCESS_ID}${accessToken}${t}${stringToSign}`
    : `${TUYA_ACCESS_ID}${t}${stringToSign}`;
  const sign = createHmac("sha256", TUYA_ACCESS_SECRET)
    .update(signPayload, "utf8")
    .digest("hex")
    .toUpperCase();

  const headers = {
    client_id: TUYA_ACCESS_ID,
    sign,
    sign_method: "HMAC-SHA256",
    t,
  };
  if (accessToken) headers.access_token = accessToken;
  if (bodyStr) headers["content-type"] = "application/json";

  const res = await fetch(`https://${host}${pathWithQuery}`, {
    method: upperMethod,
    headers,
    ...(bodyStr ? { body: bodyStr } : {}),
    signal: AbortSignal.timeout(8000),
  });
  return res.json();
}

async function getTuyaAccessToken() {
  if (tuyaTokenCache.token && tuyaTokenCache.expiresAt > Date.now() + 60_000) {
    return tuyaTokenCache.token;
  }
  const data = await tuyaOpenApiRequest("GET", "/v1.0/token?grant_type=1");
  if (!data?.success || !data?.result?.access_token) {
    throw new Error(`Token-Fehler (${data?.code ?? "-"}: ${data?.msg ?? "unknown"})`);
  }
  const ttlSec = Math.max(120, Number(data.result.expire_time || 7200) || 7200);
  tuyaTokenCache.token = data.result.access_token;
  tuyaTokenCache.expiresAt = Date.now() + ttlSec * 1000;
  return tuyaTokenCache.token;
}

async function registerGo2RtcStream(srcUrl) {
  const endpoint = `http://${GO2RTC_HOST}:${GO2RTC_PORT}/api/streams?name=${encodeURIComponent(
    GO2RTC_STREAM_NAME,
  )}&src=${encodeURIComponent(srcUrl)}`;
  const res = await fetch(endpoint, { method: "PUT", signal: AbortSignal.timeout(4000) });
  if (!res.ok) {
    throw new Error(`go2rtc PUT /api/streams HTTP ${res.status}`);
  }
}

async function probeTuyaStreams({ applyToGo2Rtc = false, wake = false } = {}) {
  if (!TUYA_ACCESS_ID || !TUYA_ACCESS_SECRET || !TUYA_DEVICE_ID) {
    return { ok: false, error: "Tuya OpenAPI Zugangsdaten fehlen.", tries: [] };
  }
  const token = await getTuyaAccessToken();

  let wakeResult = null;
  if (wake) {
    try {
      const wakeResp = await tuyaOpenApiRequest(
        "POST",
        `/v1.0/devices/${encodeURIComponent(TUYA_DEVICE_ID)}/commands`,
        { commands: [{ code: "wireless_awake", value: true }] },
        token,
      );
      wakeResult = {
        success: Boolean(wakeResp?.success),
        code: wakeResp?.code ?? null,
        msg: wakeResp?.msg ?? null,
      };
      if (wakeResp?.success) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    } catch (err) {
      wakeResult = {
        success: false,
        code: null,
        msg: err instanceof Error ? err.message : String(err),
      };
    }
  }

  let deviceInfo = null;
  try {
    const devResp = await tuyaOpenApiRequest(
      "GET",
      `/v1.0/devices/${encodeURIComponent(TUYA_DEVICE_ID)}`,
      null,
      token,
    );
    if (devResp?.success && devResp.result) {
      const r = devResp.result;
      if (r.product_name) state.deviceProductName = String(r.product_name);
      deviceInfo = {
        online: Boolean(r.online),
        category: r.category || null,
        productName: r.product_name || null,
        statusCodes: Array.isArray(r.status) ? r.status.map((s) => s?.code).filter(Boolean) : [],
      };
    } else {
      deviceInfo = {
        online: null,
        code: devResp?.code ?? null,
        msg: devResp?.msg ?? null,
      };
    }
  } catch (err) {
    deviceInfo = { error: err instanceof Error ? err.message : String(err) };
  }

  let webrtcCheck = null;
  try {
    const rtcResp = await tuyaOpenApiRequest(
      "GET",
      `/v1.0/devices/${encodeURIComponent(TUYA_DEVICE_ID)}/webrtc-configs`,
      null,
      token,
    );
    if (rtcResp?.success) {
      state.webrtcSupported = true;
    } else if (rtcResp?.code === 115029 || /not support/i.test(String(rtcResp?.msg || ""))) {
      state.webrtcSupported = false;
    }
    webrtcCheck = {
      success: Boolean(rtcResp?.success),
      code: rtcResp?.code ?? null,
      msg: rtcResp?.msg ?? null,
    };
  } catch (err) {
    webrtcCheck = {
      success: false,
      code: null,
      msg: err instanceof Error ? err.message : String(err),
    };
  }

  const endpoints = [
    `/v1.0/devices/${encodeURIComponent(TUYA_DEVICE_ID)}/stream/actions/allocate`,
    ...(TUYA_APP_UID
      ? [
          `/v1.0/users/${encodeURIComponent(TUYA_APP_UID)}/devices/${encodeURIComponent(
            TUYA_DEVICE_ID,
          )}/stream/actions/allocate`,
        ]
      : []),
  ];

  const tries = [];
  for (const endpoint of endpoints) {
    for (const streamType of ["rtsp", "hls"]) {
      try {
        const resp = await tuyaOpenApiRequest("POST", endpoint, { type: streamType }, token);
        const rawUrl = typeof resp?.result?.url === "string" ? resp.result.url : "";
        let scheme = "";
        if (rawUrl) {
          try {
            scheme = new URL(rawUrl).protocol.replace(/:$/, "");
          } catch {
            scheme = "unknown";
          }
        }
        tries.push({
          endpoint,
          type: streamType,
          success: Boolean(resp?.success && rawUrl),
          code: resp?.code ?? null,
          msg: resp?.msg ?? null,
          hasUrl: Boolean(rawUrl),
          urlScheme: scheme || null,
        });
        if (resp?.success && rawUrl) {
          if (applyToGo2Rtc && state.go2rtcRunning) {
            const go2rtcSrc = streamType === "hls" ? `ffmpeg:${rawUrl}` : rawUrl;
            await registerGo2RtcStream(go2rtcSrc);
            state.allocatedStreamType = streamType;
            state.allocatedExpiresAt = Date.now() + 90_000;
            state.lastAllocateError = null;
            console.log(`[Bridge] Tuya OpenAPI ${streamType.toUpperCase()}-Stream in go2rtc registriert.`);
          }
          return {
            ok: true,
            matchedType: streamType,
            urlScheme: scheme,
            wake: wakeResult,
            device: deviceInfo,
            webrtc: webrtcCheck,
            tries,
          };
        }
      } catch (err) {
        tries.push({
          endpoint,
          type: streamType,
          success: false,
          code: null,
          msg: err instanceof Error ? err.message : String(err),
          hasUrl: false,
          urlScheme: null,
        });
      }
    }
  }

  return {
    ok: false,
    wake: wakeResult,
    device: deviceInfo,
    webrtc: webrtcCheck,
    tries,
  };
}

async function ensureTuyaStreamAllocated(force = false) {
  if (GO2RTC_SOURCE) return false;
  if (!TUYA_ACCESS_ID || !TUYA_ACCESS_SECRET || !TUYA_DEVICE_ID || !state.go2rtcRunning) {
    return false;
  }
  const now = Date.now();
  if (!force && state.allocatedExpiresAt > now) {
    return true;
  }
  if (!force && now - state.lastAllocateAttemptMs < 20_000) {
    return false;
  }
  if (allocateInFlight) {
    return allocateInFlight;
  }
  state.lastAllocateAttemptMs = now;
  allocateInFlight = (async () => {
    try {
      const result = await probeTuyaStreams({ applyToGo2Rtc: true });
      if (!result.ok) {
        const lastTry = result.tries?.[0];
        const summary = lastTry ? `${lastTry.type}:${lastTry.code ?? "-"}:${lastTry.msg ?? "-"}` : "none";
        state.lastAllocateError = summary;
        console.warn(`[Bridge] Tuya Stream-Allocate nicht verfügbar (${summary})`);
      }
      return result.ok;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      state.lastAllocateError = msg;
      console.warn("[Bridge] Tuya Stream-Allocate Fehler:", msg);
      return false;
    } finally {
      allocateInFlight = null;
    }
  })();
  return allocateInFlight;
}

function trimTrailingControlChars(value) {
  let end = value.length;
  while (end > 0) {
    const code = value.charCodeAt(end - 1);
    if (code > 0x1f && code !== 0x7f) break;
    end -= 1;
  }
  return end === value.length ? value : value.slice(0, end);
}

function decryptAesGcm(rawBytes, key) {
  if (rawBytes.length <= 28) return null;
  const nonce = rawBytes.subarray(0, 12);
  const ciphertext = rawBytes.subarray(12, rawBytes.length - 16);
  const authTag = rawBytes.subarray(rawBytes.length - 16);
  const decipher = createDecipheriv("aes-128-gcm", key, nonce);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
  return JSON.parse(trimTrailingControlChars(decrypted));
}

function decryptAesEcb(rawBytes, key) {
  for (const autoPad of [true, false]) {
    try {
      const decipher = createDecipheriv("aes-128-ecb", key, null);
      decipher.setAutoPadding(autoPad);
      const decrypted = Buffer.concat([decipher.update(rawBytes), decipher.final()]).toString("utf8");
      return JSON.parse(trimTrailingControlChars(decrypted));
    } catch {
      // try next padding mode
    }
  }
  return null;
}

function decryptTuyaPayload(rawData, accessSecret, encryptType = "") {
  if (!rawData || typeof rawData !== "string") return { parsed: null, error: "empty payload" };
  try {
    const plain = Buffer.from(rawData, "base64").toString("utf8");
    if (plain.trim().startsWith("{")) {
      return { parsed: JSON.parse(plain), error: null };
    }
  } catch {
    // try AES decryption below
  }

  const secretSegment =
    accessSecret.length >= 24 ? accessSecret.slice(8, 24) : accessSecret.slice(0, 16);
  const key = Buffer.from(secretSegment, "utf8");
  if (key.length !== 16) {
    return { parsed: null, error: `invalid AES key length (${key.length})` };
  }

  const candidates = [Buffer.from(rawData, "base64")];
  if (/^[0-9a-fA-F]+$/.test(rawData) && rawData.length % 2 === 0) {
    candidates.push(Buffer.from(rawData, "hex"));
  }

  const normalizedType = String(encryptType || "").toLowerCase();
  const tryGcmFirst = normalizedType.includes("gcm");
  let lastError = "unknown";

  for (const rawBytes of candidates) {
    const order = tryGcmFirst ? ["gcm", "ecb"] : ["ecb", "gcm"];
    for (const algo of order) {
      try {
        const parsed =
          algo === "gcm" ? decryptAesGcm(rawBytes, key) : decryptAesEcb(rawBytes, key);
        if (parsed) return { parsed, error: null };
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
      }
    }
  }

  return { parsed: null, error: lastError };
}

function extractTuyaImageRef(decoded) {
  if (!decoded || typeof decoded !== "object") return null;
  const bucket = typeof decoded.bucket === "string" ? decoded.bucket : "";
  const files = Array.isArray(decoded.files) ? decoded.files : [];
  if (!bucket || files.length === 0) return null;
  const first = files[0];
  if (Array.isArray(first) && typeof first[0] === "string") {
    return { bucket, filePath: first[0], keyStr: typeof first[1] === "string" ? first[1] : "" };
  }
  if (first && typeof first === "object" && typeof first.path === "string") {
    return { bucket, filePath: first.path, keyStr: typeof first.key === "string" ? first.key : "" };
  }
  return null;
}

function findJpegOffset(buf) {
  for (let i = 0; i < Math.min(buf.length - 1, 256); i += 1) {
    if (buf[i] === 0xff && buf[i + 1] === 0xd8) return i;
  }
  return -1;
}

function decryptTuyaMediaBuffer(buf, keyStr) {
  const directOffset = findJpegOffset(buf);
  if (directOffset >= 0) return buf.subarray(directOffset);
  if (!keyStr || buf.length < 32) return null;

  const keyCandidates = [Buffer.from(keyStr, "utf8")];
  if (/^[0-9a-fA-F]{32}$/.test(keyStr)) {
    keyCandidates.push(Buffer.from(keyStr, "hex"));
  }

  const headerOffsets = [64, 24, 20, 16, 0];
  for (const key of keyCandidates) {
    if (key.length !== 16 && key.length !== 24 && key.length !== 32) continue;
    const alg = key.length === 16 ? "aes-128-cbc" : key.length === 24 ? "aes-192-cbc" : "aes-256-cbc";
    for (const ivOff of [4, 8, 0, 16]) {
      if (ivOff + 16 >= buf.length) continue;
      const iv = buf.subarray(ivOff, ivOff + 16);
      for (const dataOff of headerOffsets) {
        if (dataOff >= buf.length) continue;
        try {
          const decipher = createDecipheriv(alg, key, iv);
          decipher.setAutoPadding(false);
          const out = Buffer.concat([decipher.update(buf.subarray(dataOff)), decipher.final()]);
          const jpegIdx = findJpegOffset(out);
          if (jpegIdx >= 0) return out.subarray(jpegIdx);
        } catch {
          // try next offset
        }
      }
    }
  }
  return null;
}

async function fetchAndDecryptTuyaSnapshot(ref) {
  if (!ref?.bucket || !ref?.filePath || !TUYA_ACCESS_ID || !TUYA_ACCESS_SECRET || !TUYA_DEVICE_ID) {
    return false;
  }
  try {
    const token = await getTuyaAccessToken();
    const q = `/v1.0/devices/${encodeURIComponent(TUYA_DEVICE_ID)}/movement-configs?bucket=${encodeURIComponent(
      ref.bucket,
    )}&file_path=${encodeURIComponent(ref.filePath)}`;
    const resp = await tuyaOpenApiRequest("GET", q, null, token);
    const url = typeof resp?.result?.url === "string" ? resp.result.url : typeof resp?.result === "string" ? resp.result : "";
    if (!url || !url.startsWith("https://")) {
      console.log(`[Bridge] Tuya Snapshot-URL nicht erhalten (code=${resp?.code ?? "-"}, msg=${resp?.msg ?? "-"})`);
      return false;
    }
    const binRes = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!binRes.ok) return false;
    const raw = Buffer.from(await binRes.arrayBuffer());
    const jpeg = decryptTuyaMediaBuffer(raw, ref.keyStr);
    if (!jpeg) {
      console.log(`[Bridge] Tuya Snapshot geladen (${raw.length} Bytes), aber JPEG-Header nicht erkannt.`);
      return false;
    }
    state.lastSnapshotJpeg = jpeg;
    state.lastSnapshotAt = Date.now();
    console.log(`[Bridge] Klingel-Snapshot entschlüsselt (${jpeg.length} Bytes).`);
    return true;
  } catch (err) {
    console.warn("[Bridge] Snapshot-Abruf Fehler:", err instanceof Error ? err.message : err);
    return false;
  }
}

async function checkDeviceCapabilitiesAtBoot() {
  if (!TUYA_ACCESS_ID || !TUYA_ACCESS_SECRET || !TUYA_DEVICE_ID) return;
  try {
    const probe = await probeTuyaStreams({ applyToGo2Rtc: false, wake: false });
    console.log(
      `[Bridge] Geräte-Check (${probe.device?.productName || TUYA_DEVICE_ID}): online=${probe.device?.online} webrtcSupported=${state.webrtcSupported}`,
    );
  } catch (err) {
    console.warn("[Bridge] Geräte-Check fehlgeschlagen:", err instanceof Error ? err.message : err);
  }
}

async function handleTuyaMessage(msg) {
  if (!msg || typeof msg !== "object") return;
  const bizCode = typeof msg.bizCode === "string" ? msg.bizCode : "";
  const bizData = msg.bizData && typeof msg.bizData === "object" ? msg.bizData : {};
  const devId = typeof bizData.devId === "string" ? bizData.devId : "";

  const now = Date.now();
  const props = Array.isArray(bizData.properties) ? bizData.properties : [];
  const propCodes = props.map((p) => p?.code).filter(Boolean);
  console.log(
    `[Bridge] TuyaOpenMQ Event: bizCode=${bizCode || "-"} dev=${devId || "-"} props=${propCodes.join(",") || "-"}`,
  );

  if (TUYA_DEVICE_ID && devId && devId !== TUYA_DEVICE_ID) {
    console.log(`[Bridge] Event ignoriert (devId=${devId} != TUYA_DEVICE_ID=${TUYA_DEVICE_ID})`);
    return;
  }

  for (const prop of props) {
    if (
      (prop?.code === "initiative_message" ||
        prop?.code === "doorbell_pic" ||
        prop?.code === "movement_detect_pic" ||
        prop?.code === "alarm_message") &&
      typeof prop.value === "string"
    ) {
      try {
        const decoded = JSON.parse(Buffer.from(prop.value, "base64").toString("utf8"));
        const keys = decoded && typeof decoded === "object" ? Object.keys(decoded).join(",") : "-";
        console.log(`[Bridge] ${prop.code} erkannt: ${decoded?.cmd || "event"} keys=${keys}`);
        const imgRef = extractTuyaImageRef(decoded);
        if (imgRef) {
          console.log(`[Bridge] Bildreferenz erkannt (bucket=${imgRef.bucket})`);
          await fetchAndDecryptTuyaSnapshot(imgRef);
        }
        if (prop.code === "initiative_message" && (decoded?.cmd === "ipc_doorbell" || decoded?.alarm === true)) {
          state.lastRingPushMs = now;
          state.lastWakePushMs = now;
          if (state.webrtcSupported !== false) void ensureTuyaStreamAllocated(true);
          void pushSmeeDoorbell("Klingel", { source: "tuya" });
          return;
        }
      } catch {
        // ignore non-base64/non-json payload
      }
    }
  }

  const hasDoorbellProp = props.some((p) =>
    ["doorbell_pic", "alarm_message", "doorbell_record"].includes(p?.code),
  );
  if (hasDoorbellProp && now - state.lastRingPushMs > 5_000) {
    state.lastRingPushMs = now;
    state.lastWakePushMs = now;
    console.log("[Bridge] Klingel-Ereignis (doorbell_pic/alarm) erkannt -> sende Popup");
    if (state.webrtcSupported !== false) void ensureTuyaStreamAllocated(true);
    void pushSmeeDoorbell("Klingel", { source: "tuya" });
    return;
  }

  const isWakeProp = props.some((p) =>
    ["wireless_powermode", "wireless_electricity", "sd_status", "wireless_awake"].includes(p?.code),
  );
  const isWakeEvent = bizCode === "deviceOnline" || isWakeProp;

  if (isWakeEvent && now - state.lastWakePushMs > 12_000 && now - state.lastRingPushMs > 12_000) {
    state.lastWakePushMs = now;
    console.log("[Bridge] Sofort-Aufwachen erkannt -> sende Popup");
    if (state.webrtcSupported !== false) void ensureTuyaStreamAllocated(true);
    void pushSmeeDoorbell("Popup", { source: "tuya" });
  }
}

function connectTuyaOpenMQ() {
  if (!TUYA_ACCESS_ID || !TUYA_ACCESS_SECRET) {
    console.log("[Bridge] TuyaOpenMQ deaktiviert (TUYA_ACCESS_ID / TUYA_ACCESS_SECRET nicht gesetzt).");
    return;
  }

  const baseWs = REGION_WS_HOSTS[TUYA_REGION] || REGION_WS_HOSTS.eu;
  const envTopic = TUYA_ENV === "TEST" ? "event-test" : "event";
  const subName = `${TUYA_ACCESS_ID}-sub`;
  const wsUrl = `${baseWs}/ws/v2/consumer/persistent/${encodeURIComponent(TUYA_ACCESS_ID)}/out/${envTopic}/${encodeURIComponent(subName)}?ackTimeoutMillis=3000&subscriptionType=Failover`;
  const password = md5Hex(`${TUYA_ACCESS_ID}${md5Hex(TUYA_ACCESS_SECRET)}`).slice(8, 24);

  let retryDelay = 2000;
  const connect = () => {
    const ws = new WebSocket(wsUrl, {
      headers: {
        username: TUYA_ACCESS_ID,
        password,
      },
    });

    let pingTimer = null;

    ws.on("open", () => {
      state.mqttConnected = true;
      retryDelay = 2000;
      console.log(`[Bridge] Verbunden mit TuyaOpenMQ (${TUYA_REGION.toUpperCase()} / ${TUYA_ENV})`);
      pingTimer = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.ping();
        }
      }, 25_000);
    });

    ws.on("message", (raw) => {
      try {
        const frame = JSON.parse(raw.toString("utf8"));
        if (frame.messageId && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ messageId: frame.messageId }));
        }
        if (typeof frame.payload === "string") {
          const innerStr = Buffer.from(frame.payload, "base64").toString("utf8");
          let wrapper = null;
          try {
            wrapper = JSON.parse(innerStr);
          } catch {
            wrapper = null;
          }
          if (wrapper && typeof wrapper.data === "string") {
            const { parsed: decrypted, error: decErr } = decryptTuyaPayload(
              wrapper.data,
              TUYA_ACCESS_SECRET,
              wrapper.encryptType,
            );
            if (decrypted) {
              handleTuyaMessage(decrypted);
            } else {
              console.warn(
                `[Bridge] Tuya-Payload konnte nicht entschlüsselt werden (encryptType=${wrapper.encryptType || "-"}, len=${wrapper.data.length}, err=${decErr}).`,
              );
            }
          } else if (wrapper && typeof wrapper === "object") {
            handleTuyaMessage(wrapper);
          } else {
            console.log("[Bridge] Unbekanntes Pulsar-Payload:", innerStr.slice(0, 120));
          }
        }
      } catch (err) {
        console.error("[Bridge] Fehler beim Verarbeiten der Tuya-Nachricht:", err instanceof Error ? err.message : err);
      }
    });

    ws.on("close", (code) => {
      state.mqttConnected = false;
      if (pingTimer) clearInterval(pingTimer);
      console.warn(`[Bridge] TuyaOpenMQ getrennt (${code}). Reconnect in ${retryDelay} ms …`);
      setTimeout(connect, retryDelay);
      retryDelay = Math.min(retryDelay * 2, 30_000);
    });

    ws.on("error", (err) => {
      console.error("[Bridge] TuyaOpenMQ Fehler:", err.message);
    });
  };

  connect();
}

function setCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Bridge-Token");
}

function verifyToken(req) {
  if (!BRIDGE_TOKEN) return true;
  const authHeader = String(req.headers.authorization || "");
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const headerToken = String(req.headers["x-bridge-token"] || "").trim();
  const candidate = bearer || headerToken;
  if (!candidate) return false;
  const a = Buffer.from(candidate, "utf8");
  const b = Buffer.from(BRIDGE_TOKEN, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

function mapProxyPath(rawUrl) {
  const parsed = new URL(rawUrl || "/", "http://127.0.0.1");
  const src = encodeURIComponent(GO2RTC_STREAM_NAME);
  if (parsed.pathname === "/stream.m3u8") {
    return `/api/stream.m3u8?src=${src}&mp4`;
  }
  if (parsed.pathname === "/stream.mp4") {
    return `/api/stream.mp4?src=${src}`;
  }
  if (parsed.pathname === "/snapshot.jpg" || parsed.pathname === "/snapshot.jpeg") {
    return `/api/frame.jpeg?src=${src}`;
  }
  if (parsed.pathname === "/player") {
    return `/stream.html?src=${src}&mode=mse,hls,webrtc`;
  }
  return `${parsed.pathname}${parsed.search}`;
}

function isAllowedGo2RtcPath(pathname) {
  return (
    pathname === "/stream.html" ||
    pathname === "/webrtc.html" ||
    pathname === "/video-stream.js" ||
    pathname === "/video-rtc.js" ||
    pathname === "/hls.min.js" ||
    pathname === "/player" ||
    pathname === "/stream.m3u8" ||
    pathname === "/stream.mp4" ||
    pathname === "/snapshot.jpg" ||
    pathname === "/snapshot.jpeg" ||
    pathname === "/api/ws" ||
    pathname === "/api/webrtc" ||
    pathname === "/api/stream.m3u8" ||
    pathname === "/api/stream.mp4" ||
    pathname === "/api/stream.mjpeg" ||
    pathname === "/api/frame.jpeg" ||
    pathname.startsWith("/api/hls/")
  );
}

function proxyHttpToGo2Rtc(req, res) {
  const targetPath = mapProxyPath(req.url);
  const headers = { ...req.headers, host: `${GO2RTC_HOST}:${GO2RTC_PORT}` };
  delete headers.origin;

  const proxyReq = http.request(
    {
      hostname: GO2RTC_HOST,
      port: GO2RTC_PORT,
      path: targetPath,
      method: req.method,
      headers,
    },
    (proxyRes) => {
      const outHeaders = { ...proxyRes.headers };
      delete outHeaders["x-frame-options"];
      outHeaders["access-control-allow-origin"] = "*";
      outHeaders["access-control-allow-methods"] = "GET, POST, PUT, DELETE, OPTIONS";
      outHeaders["access-control-allow-headers"] = "Content-Type, Authorization";
      res.writeHead(proxyRes.statusCode || 502, outHeaders);
      proxyRes.pipe(res);
    },
  );

  proxyReq.on("error", (err) => {
    if (!res.headersSent) {
      setCorsHeaders(res);
      res.writeHead(502, { "content-type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify({
          ok: false,
          error: state.go2rtcRunning
            ? "go2rtc stream noch nicht bereit"
            : "go2rtc Prozess läuft nicht",
          detail: err.message,
        }),
      );
    }
  });

  req.pipe(proxyReq);
}

const server = http.createServer(async (req, res) => {
  setCorsHeaders(res);
  const method = (req.method || "GET").toUpperCase();
  if (method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsed = new URL(req.url || "/", "http://127.0.0.1");
  const pathname = parsed.pathname;

  if (pathname === "/" || pathname === "/health") {
    const base = resolvePublicBase(req);
    const src = encodeURIComponent(GO2RTC_STREAM_NAME);
    res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
    if (method === "HEAD") {
      res.end();
      return;
    }
    res.end(
      JSON.stringify({
        ok: true,
        service: "herd-tuya-bridge",
        mqttConnected: state.mqttConnected,
        go2rtcRunning: state.go2rtcRunning,
        go2rtcConfigured: hasGo2RtcConfig(),
        go2rtcSourceMode: getGo2RtcSourceMode(),
        webrtcSupported: state.webrtcSupported,
        deviceProductName: state.deviceProductName,
        allocatedStreamType: state.allocatedExpiresAt > Date.now() ? state.allocatedStreamType : null,
        lastAllocateError: state.lastAllocateError,
        snapshotReady: Boolean(state.lastSnapshotJpeg && Date.now() - state.lastSnapshotAt < 120_000),
        tuyaConfigured: Boolean(TUYA_ACCESS_ID && TUYA_ACCESS_SECRET && TUYA_DEVICE_ID),
        smeeConfigured: Boolean(SMEE_URL),
        streamName: GO2RTC_STREAM_NAME,
        lastDoorbellAt: state.lastDoorbellAt,
        lastTriggerReason: state.lastTriggerReason,
        endpoints: base
          ? {
              player: `${base}/stream.html?src=${src}&mode=mse,hls,webrtc`,
              hls: `${base}/api/stream.m3u8?src=${src}&mp4`,
              mp4: `${base}/api/stream.mp4?src=${src}`,
              snapshot: `${base}/api/frame.jpeg?src=${src}`,
            }
          : null,
      }),
    );
    return;
  }

  if (pathname === "/api/doorbell-pic.jpg" && method === "GET") {
    if (state.lastSnapshotJpeg && Date.now() - state.lastSnapshotAt < 300_000) {
      res.writeHead(200, {
        "content-type": "image/jpeg",
        "cache-control": "no-store",
      });
      res.end(state.lastSnapshotJpeg);
      return;
    }
    res.writeHead(404, { "content-type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: false, error: "Kein Klingel-Snapshot vorhanden" }));
    return;
  }

  if (pathname === "/stream-probe" && method === "GET") {
    if (!verifyToken(req)) {
      res.writeHead(401, { "content-type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: false, error: "Unauthorized" }));
      return;
    }
    try {
      const apply = parsed.searchParams.get("apply") === "1";
      const wake = parsed.searchParams.get("wake") === "1";
      const result = await probeTuyaStreams({ applyToGo2Rtc: apply, wake });
      res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(502, { "content-type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: false, error: err instanceof Error ? err.message : String(err) }));
    }
    return;
  }

  if (pathname === "/ring" && (method === "POST" || method === "GET")) {
    if (!verifyToken(req)) {
      res.writeHead(401, { "content-type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: false, error: "Unauthorized" }));
      return;
    }
    if (state.webrtcSupported !== false) void ensureTuyaStreamAllocated(false);
    const ok = await pushSmeeDoorbell("ManualRing", { source: "tuya" });
    res.writeHead(ok ? 200 : 502, { "content-type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok, ...buildDoorbellPayload(req) }));
    return;
  }

  if (isAllowedGo2RtcPath(pathname)) {
    if (
      state.webrtcSupported !== false &&
      (pathname === "/stream.html" ||
        pathname === "/player" ||
        pathname.startsWith("/api/") ||
        pathname === "/stream.m3u8" ||
        pathname === "/stream.mp4" ||
        pathname === "/snapshot.jpg" ||
        pathname === "/snapshot.jpeg")
    ) {
      await ensureTuyaStreamAllocated(false);
    }
    proxyHttpToGo2Rtc(req, res);
    return;
  }

  res.writeHead(404, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify({ ok: false, error: "Not Found" }));
});

server.on("upgrade", async (req, clientSocket, head) => {
  const parsed = new URL(req.url || "/", "http://127.0.0.1");
  if (!parsed.pathname.startsWith("/api/ws") && parsed.pathname !== "/ws") {
    clientSocket.destroy();
    return;
  }

  if (state.webrtcSupported !== false) {
    await ensureTuyaStreamAllocated(false);
  }

  const target = net.connect(GO2RTC_PORT, GO2RTC_HOST, () => {
    const rawHeaders = Object.entries(req.headers)
      .filter(([k]) => k.toLowerCase() !== "host")
      .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
      .join("\r\n");
    target.write(
      `${req.method} ${req.url} HTTP/${req.httpVersion}\r\nHost: ${GO2RTC_HOST}:${GO2RTC_PORT}\r\n${rawHeaders}\r\n\r\n`,
    );
    if (head?.length) target.write(head);
    target.pipe(clientSocket);
    clientSocket.pipe(target);
  });

  target.on("error", () => {
    clientSocket.destroy();
  });
  clientSocket.on("error", () => {
    target.destroy();
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`[Bridge] HTTP/go2rtc Proxy aktiv auf 0.0.0.0:${PORT}`);
  void startGo2RtcSupervisor();
  connectTuyaOpenMQ();
  setTimeout(() => {
    void checkDeviceCapabilitiesAtBoot();
  }, 2500);
});
