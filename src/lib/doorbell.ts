import type { DoorbellEvent, DoorbellSource } from "./board-types";

export const DOORBELL_DEFAULT_DURATION_SEC = 25;
export const DOORBELL_MAX_AGE_MS = 90_000;
export const DOORBELL_MAX_FUTURE_MS = 60_000;
export const DOORBELL_MAX_IMAGE_CHARS = 750_000;

const RASTER_DATA_URL_RE =
  /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

const SAFE_ID_RE = /^[A-Za-z0-9_.:-]{1,120}$/;

function isPrivateOrBlockedHost(host: string): boolean {
  const lower = host.toLowerCase().replace(/\.+$/, "");
  if (
    !lower ||
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "::1" ||
    lower === "[::1]" ||
    lower.startsWith("169.254.") ||
    lower.startsWith("10.") ||
    lower.startsWith("192.168.") ||
    lower.endsWith(".localhost") ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal") ||
    lower.endsWith(".localdomain")
  ) {
    return true;
  }
  const m172 = lower.match(/^172\.(\d{1,3})\./);
  if (m172) {
    const second = Number(m172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

export function safeDoorbellImageUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("data:")) {
    if (trimmed.length > DOORBELL_MAX_IMAGE_CHARS) return "";
    return RASTER_DATA_URL_RE.test(trimmed) ? trimmed : "";
  }

  if (trimmed.length > 2048 || /["'\\<>\s]/.test(trimmed)) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
      return "";
    }
    if (isPrivateOrBlockedHost(parsed.hostname)) return "";
    return parsed.toString();
  } catch {
    return "";
  }
}

export function safeDoorbellStreamUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || /["'\\<>\s]/.test(trimmed)) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
      return "";
    }
    if (isPrivateOrBlockedHost(parsed.hostname)) return "";
    return parsed.toString();
  } catch {
    return "";
  }
}

function normalizeSource(raw: unknown): DoorbellSource {
  if (raw === "test" || raw === "webhook" || raw === "tuya") return raw;
  return "tuya";
}

export function normalizeDoorbellEvent(
  raw: unknown,
  nowMs = Date.now(),
): DoorbellEvent | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const rec = raw as Record<string, unknown>;

  const rawId = typeof rec.id === "string" ? rec.id.trim() : "";
  if (!rawId || !SAFE_ID_RE.test(rawId)) return null;

  const rawAt = typeof rec.at === "string" ? rec.at.trim() : "";
  const parsedAt = rawAt ? Date.parse(rawAt) : Number.NaN;
  if (Number.isNaN(parsedAt)) return null;
  if (
    parsedAt < nowMs - DOORBELL_MAX_AGE_MS ||
    parsedAt > nowMs + DOORBELL_MAX_FUTURE_MS
  ) {
    return null;
  }

  const rawTitle = typeof rec.title === "string" ? rec.title.trim() : "";
  const title = (rawTitle || "Es klingelt an der Haustür")
    .replace(/\s+/g, " ")
    .slice(0, 140);

  const rawDur =
    typeof rec.durationSec === "number" && Number.isFinite(rec.durationSec)
      ? Math.round(rec.durationSec)
      : DOORBELL_DEFAULT_DURATION_SEC;
  const durationSec = Math.max(5, Math.min(60, rawDur));

  const image = safeDoorbellImageUrl(rec.image);
  const streamUrl = safeDoorbellStreamUrl(rec.streamUrl);
  const silent = rec.silent === true;

  return {
    id: rawId,
    at: new Date(parsedAt).toISOString(),
    title,
    ...(image ? { image } : {}),
    ...(streamUrl ? { streamUrl } : {}),
    ...(silent ? { silent: true } : {}),
    source: normalizeSource(rec.source),
    durationSec,
  };
}
