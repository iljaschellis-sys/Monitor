// node_modules/.nitro/vite/services/ssr/assets/solix-D53wDJYY.js
var APK_RELEASE_URL = "https://github.com/iljaschellis-sys/Monitor/releases/download/v.1.0/herd-monitor.apk";
var DEFAULT_TOOLS = {
	clock: true,
	date: true,
	week: true,
	weather: true,
	rain: true,
	calendar: true,
	allday: true,
	nextUp: true,
	countdown: true,
	note: true,
	solix: true,
	doorbell: true
};
var DEFAULT_SOLIX_URL = "https://solix-live.onrender.com/";
var DEFAULT_DOORBELL_BRIDGE_URL$1 = "https://herd-tuya-bridge.onrender.com";
var DEFAULT_PREFS = {
	theme: "auto",
	tools: { ...DEFAULT_TOOLS },
	look: {
		monitor: "spalte",
		trioBlock: false,
		days: 2,
		allDay: true,
		photoPlace: "off",
		solixChart: "ring"
	},
	solix: { jsonUrl: DEFAULT_SOLIX_URL },
	doorbell: {
		bridgeUrl: DEFAULT_DOORBELL_BRIDGE_URL$1,
		streamName: "doorbell"
	}
};
function pad2(n) {
	return String(Math.floor(Math.abs(n))).padStart(2, "0");
}
function zonedParts(timeZone, date = /* @__PURE__ */ new Date()) {
	let parts;
	try {
		parts = new Intl.DateTimeFormat("en-GB", {
			timeZone,
			year: "numeric",
			month: "2-digit",
			day: "2-digit",
			hour: "2-digit",
			minute: "2-digit",
			second: "2-digit",
			hour12: false
		}).formatToParts(date);
	} catch {
		parts = new Intl.DateTimeFormat("en-GB", {
			year: "numeric",
			month: "2-digit",
			day: "2-digit",
			hour: "2-digit",
			minute: "2-digit",
			second: "2-digit",
			hour12: false
		}).formatToParts(date);
	}
	const map = {};
	for (const part of parts) if (part.type !== "literal") map[part.type] = part.value;
	const year = Number(map.year ?? date.getFullYear());
	const month = Number(map.month ?? date.getMonth() + 1);
	const day = Number(map.day ?? date.getDate());
	let hour = Number(map.hour ?? date.getHours());
	if (hour === 24) hour = 0;
	const minute = Number(map.minute ?? date.getMinutes());
	const second = Number(map.second ?? date.getSeconds());
	return {
		year,
		month,
		day,
		hour,
		minute,
		second,
		ymd: `${year}-${pad2(month)}-${pad2(day)}`
	};
}
function addDaysYmd(ymd, days) {
	const [y, m, d] = ymd.split("-").map(Number);
	const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + days));
	return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}
function eventYmd(event, timeZone) {
	if (/^\d{4}-\d{2}-\d{2}$/.test(event.start)) return event.start;
	const date = new Date(event.start);
	if (Number.isNaN(date.getTime())) return "";
	return zonedParts(timeZone, date).ymd;
}
function zonedMidnightMs(ymd, timeZone) {
	const approx = Date.parse(`${ymd}T00:00:00Z`);
	if (Number.isNaN(approx)) return 0;
	const p = zonedParts(timeZone, new Date(approx));
	return approx - (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - approx);
}
function eventSortKey(event, timeZone = "Europe/Berlin") {
	if (event.allDay || /^\d{4}-\d{2}-\d{2}$/.test(event.start)) return zonedMidnightMs(event.start.slice(0, 10), timeZone);
	const ms = Date.parse(event.start);
	return Number.isNaN(ms) ? 0 : ms;
}
function isUpcoming(event, timeZone, now = /* @__PURE__ */ new Date()) {
	const today = zonedParts(timeZone, now).ymd;
	if (event.allDay || /^\d{4}-\d{2}-\d{2}$/.test(event.start)) return (event.end ? event.end.slice(0, 10) : event.start.slice(0, 10)) >= today;
	const endMs = event.end ? Date.parse(event.end) : NaN;
	if (!Number.isNaN(endMs)) return endMs >= now.getTime() - 6e5;
	const startMs = Date.parse(event.start);
	if (Number.isNaN(startMs)) return false;
	return startMs >= now.getTime() - 18e5;
}
function withinDays(event, timeZone, now = /* @__PURE__ */ new Date(), days = 2) {
	const today = zonedParts(timeZone, now).ymd;
	const maxYmd = addDaysYmd(today, Math.max(0, days - 1));
	const ymd = eventYmd(event, timeZone);
	if (!ymd) return false;
	return ymd >= today && ymd <= maxYmd;
}
function weatherLabel(code) {
	if (code === 0) return "Klar";
	if (code <= 2) return "Heiter";
	if (code === 3) return "Bewölkt";
	if (code <= 48) return "Nebel";
	if (code <= 57) return "Nieselregen";
	if (code <= 67) return "Regen";
	if (code <= 77) return "Schnee";
	if (code <= 82) return "Schauer";
	if (code <= 86) return "Schneeschauer";
	return "Gewitter";
}
function manualToLive(events) {
	return events.map((event) => ({
		id: event.id,
		title: event.title,
		start: event.startsAt,
		end: event.endsAt,
		allDay: /^\d{4}-\d{2}-\d{2}$/.test(event.startsAt),
		place: event.place,
		source: "tafel"
	}));
}
function mergeAgenda(groups, timeZone, now = /* @__PURE__ */ new Date(), options) {
	const days = options?.days ?? 2;
	const allDay = options?.allDay !== false;
	const seen = /* @__PURE__ */ new Set();
	const merged = [];
	for (const group of groups) for (const event of group) {
		if (!allDay && event.allDay) continue;
		if (!withinDays(event, timeZone, now, days)) continue;
		if (!isUpcoming(event, timeZone, now)) continue;
		const key = `${event.title.trim().toLowerCase()}@${event.start.slice(0, 16)}`;
		if (seen.has(key)) continue;
		seen.add(key);
		merged.push(event);
	}
	merged.sort((a, b) => eventSortKey(a, timeZone) - eventSortKey(b, timeZone) || a.title.localeCompare(b.title));
	const cap = days >= 14 ? 28 : days > 2 ? 20 : 10;
	return merged.slice(0, cap);
}
var DEFAULT_DOORBELL_BRIDGE_URL = "https://herd-tuya-bridge.onrender.com";
var DEFAULT_DOORBELL_STREAM_NAME = "doorbell";
function hasControlChar(value) {
	for (let i = 0; i < value.length; i += 1) {
		const code = value.charCodeAt(i);
		if (code <= 31 || code === 127) return true;
	}
	return false;
}
function isBlockedClientHost(rawHost) {
	const host = rawHost.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.+$/, "");
	if (!host || host === "localhost" || host === "localhost.localdomain" || host === "ip6-localhost" || host === "ip6-loopback" || host === "::" || host === "::1" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".localdomain")) return true;
	if (/^(?:0x[0-9a-f]+|0[0-7]+|\d+)$/i.test(host)) return true;
	const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
	if (ipv4) {
		const a = Number(ipv4[1]);
		const b = Number(ipv4[2]);
		if (a === 0 || a === 10 || a === 127 || a === 100 && b >= 64 && b <= 127 || a === 169 && b === 254 || a === 172 && b >= 16 && b <= 31 || a === 192 && b === 168 || a >= 224) return true;
	}
	return false;
}
function validateSafeHttpsUrl(raw) {
	if (typeof raw !== "string") return "";
	const trimmed = raw.trim();
	if (!trimmed || trimmed.length > 2048 || hasControlChar(trimmed) || /["'()\\<>\s]/.test(trimmed)) return "";
	let parsed;
	try {
		parsed = new URL(trimmed);
	} catch {
		return "";
	}
	if (parsed.protocol !== "https:" || parsed.username || parsed.password) return "";
	if (isBlockedClientHost(parsed.hostname)) return "";
	return parsed.toString();
}
function safeDoorbellImageUrl(raw) {
	return validateSafeHttpsUrl(raw);
}
function safeDoorbellStreamUrl(raw) {
	return validateSafeHttpsUrl(raw);
}
function safeDoorbellEmbedUrl(raw) {
	return validateSafeHttpsUrl(raw);
}
function normalizeDoorbellBridgeUrl(raw) {
	if (typeof raw !== "string") return "";
	const trimmed = raw.trim();
	if (!trimmed) return "";
	const valid = validateSafeHttpsUrl(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
	if (!valid) return "";
	const parsed = new URL(valid);
	parsed.search = "";
	parsed.hash = "";
	return parsed.toString().replace(/\/+$/, "");
}
function normalizeDoorbellStreamName(raw) {
	if (typeof raw !== "string") return DEFAULT_DOORBELL_STREAM_NAME;
	return raw.trim().replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64) || "doorbell";
}
function buildDoorbellBridgeMedia(bridgeUrlRaw, streamNameRaw) {
	const base = normalizeDoorbellBridgeUrl(bridgeUrlRaw);
	if (!base) return {};
	const src = encodeURIComponent(normalizeDoorbellStreamName(streamNameRaw));
	return {
		embedUrl: `${base}/stream.html?src=${src}&mode=webrtc,mse,hls,mjpeg`,
		streamUrl: `${base}/api/stream.m3u8?src=${src}&mp4`,
		mp4Url: `${base}/api/stream.mp4?src=${src}`,
		image: `${base}/api/frame.jpeg?src=${src}&t=${Date.now()}`
	};
}
function normalizeIncomingDoorbell(raw, fallbackBridgeUrl, fallbackStreamName) {
	if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
	const rec = raw;
	const id = typeof rec.id === "string" && rec.id.trim() ? rec.id.trim().slice(0, 120) : `doorbell-${Date.now()}`;
	const at = typeof rec.at === "string" && !Number.isNaN(Date.parse(rec.at)) ? rec.at : (/* @__PURE__ */ new Date()).toISOString();
	const title = typeof rec.title === "string" && rec.title.trim() ? rec.title.trim().slice(0, 140) : "Es klingelt an der Haustür";
	const source = rec.source === "test" || rec.source === "webhook" || rec.source === "tuya" ? rec.source : "tuya";
	const bridgeFallback = buildDoorbellBridgeMedia(fallbackBridgeUrl, fallbackStreamName);
	const image = safeDoorbellImageUrl(rec.image) || bridgeFallback.image;
	const streamUrl = safeDoorbellStreamUrl(rec.streamUrl) || bridgeFallback.streamUrl;
	const mp4Url = safeDoorbellStreamUrl(rec.mp4Url) || bridgeFallback.mp4Url;
	const embedUrl = safeDoorbellEmbedUrl(rec.embedUrl) || bridgeFallback.embedUrl;
	const rawDuration = typeof rec.durationSec === "number" ? rec.durationSec : 35;
	const durationSec = Math.max(8, Math.min(120, Math.round(rawDuration)));
	return {
		id,
		at,
		title,
		source,
		...image ? { image } : {},
		...streamUrl ? { streamUrl } : {},
		...mp4Url ? { mp4Url } : {},
		...embedUrl ? { embedUrl } : {},
		durationSec,
		silent: rec.silent === true
	};
}
function normalizeSolixUrl(raw) {
	const trimmed = raw.trim();
	if (!trimmed) return "";
	if (/^https?:\/\//i.test(trimmed)) return trimmed;
	return `https://${trimmed}`;
}
function toFiniteNumber(value) {
	if (typeof value === "number") return Number.isFinite(value) ? value : null;
	if (typeof value === "string") {
		const cleaned = value.trim().replace(/\s*%$/, "");
		if (!cleaned) return null;
		const n = Number(cleaned);
		return Number.isFinite(n) ? n : null;
	}
	return null;
}
function firstNum(obj, keys) {
	for (const k of keys) if (k in obj) {
		const n = toFiniteNumber(obj[k]);
		if (n !== null) return n;
	}
	return null;
}
function parseSolixPayload(rawInput) {
	const root = rawInput && typeof rawInput === "object" && !Array.isArray(rawInput) ? rawInput : {};
	const nested = root.data && typeof root.data === "object" && !Array.isArray(root.data) ? root.data : root;
	if (nested.ok === false && typeof nested.error === "string" && nested.error.trim()) return {
		ok: false,
		error: nested.error,
		solarW: null,
		homeW: null,
		gridW: null,
		batteryW: null,
		soc: null,
		totalKwh: null,
		savedEur: null
	};
	const solarW = firstNum(nested, [
		"solarW",
		"solar_w",
		"solar_power",
		"pv_power",
		"photovoltaic_power",
		"input_power",
		"solar"
	]);
	const homeW = firstNum(nested, [
		"homeW",
		"home_w",
		"home_load",
		"load_power",
		"home_power",
		"to_home_load",
		"home"
	]);
	const gridW = firstNum(nested, [
		"gridW",
		"grid_w",
		"grid_power",
		"grid_to_home_power",
		"grid"
	]);
	const batteryW = firstNum(nested, [
		"batteryW",
		"battery_w",
		"battery_power",
		"charging_power",
		"battery"
	]);
	const soc = firstNum(nested, [
		"soc",
		"battery_soc",
		"batterySoc",
		"soc_pct"
	]);
	const pv1W = firstNum(nested, [
		"pv1W",
		"pv1_w",
		"pv1"
	]);
	const pv2W = firstNum(nested, [
		"pv2W",
		"pv2_w",
		"pv2"
	]);
	const pv3W = firstNum(nested, [
		"pv3W",
		"pv3_w",
		"pv3"
	]);
	const pv4W = firstNum(nested, [
		"pv4W",
		"pv4_w",
		"pv4"
	]);
	const totalKwh = firstNum(nested, [
		"totalKwh",
		"total_kwh",
		"yield_kwh"
	]);
	const savedEur = firstNum(nested, ["savedEur", "saved_eur"]);
	const batteryStatus = typeof nested.batteryStatus === "string" ? nested.batteryStatus : typeof nested.status === "string" ? nested.status : null;
	if (!(solarW !== null || homeW !== null || gridW !== null || batteryW !== null || soc !== null)) return {
		ok: false,
		error: "Solix-Antwort enthält noch keine Messwerte.",
		solarW: null,
		homeW: null,
		gridW: null,
		batteryW: null,
		soc: null,
		totalKwh: null,
		savedEur: null
	};
	return {
		ok: true,
		solarW,
		homeW,
		gridW,
		batteryW,
		batteryStatus,
		soc,
		pv1W,
		pv2W,
		pv3W,
		pv4W,
		totalKwh,
		savedEur
	};
}
export { safeDoorbellStreamUrl as C, safeDoorbellImageUrl as S, zonedParts as T, normalizeIncomingDoorbell as _, DEFAULT_PREFS as a, parseSolixPayload as b, addDaysYmd as c, eventYmd as d, isUpcoming as f, normalizeDoorbellStreamName as g, normalizeDoorbellBridgeUrl as h, DEFAULT_DOORBELL_STREAM_NAME as i, buildDoorbellBridgeMedia as l, mergeAgenda as m, DEFAULT_DOORBELL_BRIDGE_URL as n, DEFAULT_SOLIX_URL as o, manualToLive as p, DEFAULT_DOORBELL_BRIDGE_URL$1 as r, DEFAULT_TOOLS as s, APK_RELEASE_URL as t, eventSortKey as u, normalizeSolixUrl as v, weatherLabel as w, safeDoorbellEmbedUrl as x, pad2 as y };
