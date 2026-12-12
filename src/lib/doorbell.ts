export type DoorbellSource = "tuya" | "webhook" | "test";

export type DoorbellEvent = {
  id: string;
  at: string;
  title: string;
  source: DoorbellSource;
  image?: string;
  streamUrl?: string;
  mp4Url?: string;
  embedUrl?: string;
  durationSec?: number;
  silent?: boolean;
  videoSupported?: boolean;
  note?: string;
};

export type DoorbellBridgeHealth = {
  ok: boolean;
  error?: string;
  mqttConnected?: boolean;
  go2rtcRunning?: boolean;
  go2rtcConfigured?: boolean;
  go2rtcSourceMode?: string | null;
  webrtcSupported?: boolean | null;
  deviceProductName?: string | null;
  allocatedStreamType?: string | null;
  snapshotReady?: boolean;
  tuyaConfigured?: boolean;
  smeeConfigured?: boolean;
  streamName?: string;
  lastDoorbellAt?: string | null;
  lastTriggerReason?: string | null;
};

export const DOORBELL_DEFAULT_DURATION_SEC = 35;
export const DEFAULT_DOORBELL_BRIDGE_URL = "https://herd-tuya-bridge-1.onrender.com";
export const DEFAULT_DOORBELL_STREAM_NAME = "doorbell";

function hasControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

function isBlockedClientHost(rawHost: string): boolean {
  const host = rawHost.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.+$/, "");
  if (
    !host ||
    host === "localhost" ||
    host === "localhost.localdomain" ||
    host === "ip6-localhost" ||
    host === "ip6-loopback" ||
    host === "::" ||
    host === "::1" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localdomain")
  ) {
    return true;
  }
  if (/^(?:0x[0-9a-f]+|0[0-7]+|\d+)$/i.test(host)) return true;
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    ) {
      return true;
    }
  }
  return false;
}

function validateSafeHttpsUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || hasControlChar(trimmed) || /["'()\\<>\s]/.test(trimmed)) {
    return "";
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return "";
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
    return "";
  }
  if (isBlockedClientHost(parsed.hostname)) {
    return "";
  }
  return parsed.toString();
}

export function safeDoorbellImageUrl(raw: unknown): string {
  return validateSafeHttpsUrl(raw);
}

export function safeDoorbellStreamUrl(raw: unknown): string {
  return validateSafeHttpsUrl(raw);
}

export function safeDoorbellEmbedUrl(raw: unknown): string {
  return validateSafeHttpsUrl(raw);
}

export function normalizeDoorbellBridgeUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const valid = validateSafeHttpsUrl(candidate);
  if (!valid) return "";
  const parsed = new URL(valid);
  parsed.search = "";
  parsed.hash = "";
  return parsed.toString().replace(/\/+$/, "");
}

export function normalizeDoorbellStreamName(raw: unknown): string {
  if (typeof raw !== "string") return DEFAULT_DOORBELL_STREAM_NAME;
  const cleaned = raw.trim().replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
  return cleaned || DEFAULT_DOORBELL_STREAM_NAME;
}

export function buildDoorbellBridgeMedia(
  bridgeUrlRaw: unknown,
  streamNameRaw?: unknown,
): {
  embedUrl?: string;
  streamUrl?: string;
  mp4Url?: string;
  image?: string;
} {
  const base = normalizeDoorbellBridgeUrl(bridgeUrlRaw);
  if (!base) return {};
  const src = encodeURIComponent(normalizeDoorbellStreamName(streamNameRaw));
  return {
    embedUrl: `${base}/stream.html?src=${src}&mode=mse,hls,webrtc`,
    streamUrl: `${base}/api/stream.m3u8?src=${src}&mp4`,
    mp4Url: `${base}/api/stream.mp4?src=${src}`,
    image: `${base}/api/frame.jpeg?src=${src}&t=${Date.now()}`,
  };
}

export function normalizeIncomingDoorbell(
  raw: unknown,
  fallbackBridgeUrl?: string,
  fallbackStreamName?: string,
): DoorbellEvent | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const rec = raw as Record<string, unknown>;
  const id =
    typeof rec.id === "string" && rec.id.trim()
      ? rec.id.trim().slice(0, 120)
      : `doorbell-${Date.now()}`;
  const at =
    typeof rec.at === "string" && !Number.isNaN(Date.parse(rec.at))
      ? rec.at
      : new Date().toISOString();
  const title =
    typeof rec.title === "string" && rec.title.trim()
      ? rec.title.trim().slice(0, 140)
      : "Es klingelt an der Haustür";
  const source: DoorbellSource =
    rec.source === "test" || rec.source === "webhook" || rec.source === "tuya"
      ? rec.source
      : "tuya";

  const videoSupported = rec.videoSupported !== false;
  const bridgeFallback = videoSupported
    ? buildDoorbellBridgeMedia(fallbackBridgeUrl, fallbackStreamName)
    : {};
  const image = safeDoorbellImageUrl(rec.image) || bridgeFallback.image;
  const streamUrl = videoSupported
    ? safeDoorbellStreamUrl(rec.streamUrl) || bridgeFallback.streamUrl
    : "";
  const mp4Url = videoSupported
    ? safeDoorbellStreamUrl(rec.mp4Url) || bridgeFallback.mp4Url
    : "";
  const embedUrl = videoSupported
    ? safeDoorbellEmbedUrl(rec.embedUrl) || bridgeFallback.embedUrl
    : "";
  const note =
    typeof rec.note === "string" && rec.note.trim() ? rec.note.trim().slice(0, 220) : undefined;

  const rawDuration = typeof rec.durationSec === "number" ? rec.durationSec : DOORBELL_DEFAULT_DURATION_SEC;
  const durationSec = Math.max(8, Math.min(120, Math.round(rawDuration)));

  return {
    id,
    at,
    title,
    source,
    ...(image ? { image } : {}),
    ...(streamUrl ? { streamUrl } : {}),
    ...(mp4Url ? { mp4Url } : {}),
    ...(embedUrl ? { embedUrl } : {}),
    durationSec,
    silent: rec.silent === true,
    videoSupported,
    ...(note ? { note } : {}),
  };
}
