// node_modules/.nitro/vite/services/ssr/assets/doorbell-DX9Y4bk9.js
var RASTER_DATA_URL_RE = /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
var SAFE_ID_RE = /^[A-Za-z0-9_.:-]{1,120}$/;
function isPrivateOrBlockedHost(host) {
	const lower = host.toLowerCase().replace(/\.+$/, "");
	if (!lower || lower === "localhost" || lower === "127.0.0.1" || lower === "::1" || lower === "[::1]" || lower.startsWith("169.254.") || lower.startsWith("10.") || lower.startsWith("192.168.") || lower.endsWith(".localhost") || lower.endsWith(".local") || lower.endsWith(".internal") || lower.endsWith(".localdomain")) return true;
	const m172 = lower.match(/^172\.(\d{1,3})\./);
	if (m172) {
		const second = Number(m172[1]);
		if (second >= 16 && second <= 31) return true;
	}
	return false;
}
function safeDoorbellImageUrl(raw) {
	if (typeof raw !== "string") return "";
	const trimmed = raw.trim();
	if (!trimmed) return "";
	if (trimmed.startsWith("data:")) {
		if (trimmed.length > 75e4) return "";
		return RASTER_DATA_URL_RE.test(trimmed) ? trimmed : "";
	}
	if (trimmed.length > 2048 || /["'\\<>\s]/.test(trimmed)) return "";
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol !== "https:" || parsed.username || parsed.password) return "";
		if (isPrivateOrBlockedHost(parsed.hostname)) return "";
		return parsed.toString();
	} catch {
		return "";
	}
}
function normalizeSource(raw) {
	if (raw === "test" || raw === "webhook" || raw === "tuya") return raw;
	return "tuya";
}
function normalizeDoorbellEvent(raw, nowMs = Date.now()) {
	if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
	const rec = raw;
	const rawId = typeof rec.id === "string" ? rec.id.trim() : "";
	if (!rawId || !SAFE_ID_RE.test(rawId)) return null;
	const rawAt = typeof rec.at === "string" ? rec.at.trim() : "";
	const parsedAt = rawAt ? Date.parse(rawAt) : NaN;
	if (Number.isNaN(parsedAt)) return null;
	if (parsedAt < nowMs - 9e4 || parsedAt > nowMs + 6e4) return null;
	const title = ((typeof rec.title === "string" ? rec.title.trim() : "") || "Es klingelt an der Haustür").replace(/\s+/g, " ").slice(0, 140);
	const rawDur = typeof rec.durationSec === "number" && Number.isFinite(rec.durationSec) ? Math.round(rec.durationSec) : 25;
	const durationSec = Math.max(5, Math.min(60, rawDur));
	const image = safeDoorbellImageUrl(rec.image);
	return {
		id: rawId,
		at: new Date(parsedAt).toISOString(),
		title,
		...image ? { image } : {},
		source: normalizeSource(rec.source),
		durationSec
	};
}
export { safeDoorbellImageUrl as n, normalizeDoorbellEvent as t };
