import { randomBytes, randomInt, randomUUID } from "node:crypto";
import { query } from "./db-CzOb5aNe.mjs";
import { t as DEFAULT_TOOLS } from "./board-types-CAyA_Ap2.mjs";
import { assertSafeSmeeUrl } from "./url-safety.server-BxpBBUG6.mjs";
// node_modules/.nitro/vite/services/ssr/assets/board.server-DqdyV9SK.js
var CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function generateCode() {
	let out = "";
	for (let i = 0; i < 8; i++) out += CODE_CHARS[randomInt(0, 32)];
	return out;
}
function createDefaultSmeeUrl() {
	return `https://smee.io/herd-${randomBytes(12).toString("hex")}`;
}
function isValidTimeZone(tz) {
	try {
		new Intl.DateTimeFormat("en-GB", { timeZone: tz });
		return true;
	} catch {
		return false;
	}
}
function hasControlChar(value) {
	for (let i = 0; i < value.length; i += 1) {
		const code = value.charCodeAt(i);
		if (code <= 31 || code === 127) return true;
	}
	return false;
}
function validateSafePhotoUrl(raw) {
	const trimmed = raw.trim();
	if (!trimmed) return "";
	if (trimmed.length > 2048 || hasControlChar(trimmed) || /["'()\\<>\s]/.test(trimmed)) throw new Error("Ungültige Bild-URL.");
	let parsed;
	try {
		parsed = new URL(trimmed);
	} catch {
		throw new Error("Ungültige Bild-URL.");
	}
	if (parsed.protocol !== "https:" || parsed.username || parsed.password) throw new Error("Nur sichere HTTPS-Bild-URLs ohne Zugangsdaten sind erlaubt.");
	return parsed.toString();
}
function parsePrefs(raw) {
	try {
		const parsed = JSON.parse(raw);
		return parsed && typeof parsed === "object" ? parsed : {};
	} catch {
		return {};
	}
}
function rowToBoard(row) {
	return {
		id: row.id,
		code: row.code,
		name: row.name,
		city: row.city,
		lat: row.lat,
		lon: row.lon,
		tz: row.tz,
		icsUrl: row.ics_url,
		prefs: parsePrefs(row.prefs_json),
		createdAt: row.created_at
	};
}
function rowToEvent(row) {
	return {
		id: row.id,
		boardId: row.board_id,
		title: row.title,
		startsAt: row.starts_at,
		endsAt: row.ends_at,
		place: row.place,
		createdAt: row.created_at
	};
}
async function ensureBoardSmeeUrl(row) {
	const rawPrefs = parsePrefs(row.prefs_json);
	if (rawPrefs.smeeUrl) try {
		assertSafeSmeeUrl(rawPrefs.smeeUrl);
		return row;
	} catch {}
	rawPrefs.smeeUrl = createDefaultSmeeUrl();
	const json = JSON.stringify(rawPrefs);
	await query("UPDATE boards SET prefs_json = $1 WHERE id = $2", [json, row.id]);
	return {
		...row,
		prefs_json: json
	};
}
async function ensureDefaultBoard() {
	const existing = await query("SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards ORDER BY created_at ASC LIMIT 1");
	if (existing.rows[0]) return ensureBoardSmeeUrl(existing.rows[0]);
	const id = randomUUID();
	const code = generateCode();
	const now = (/* @__PURE__ */ new Date()).toISOString();
	const defaultPrefs = {
		theme: "auto",
		smeeUrl: createDefaultSmeeUrl(),
		tools: {
			...DEFAULT_TOOLS,
			solix: false
		},
		look: {
			monitor: "spalte",
			days: 2,
			allDay: true,
			photoPlace: "off",
			solixChart: "ring"
		}
	};
	await query("INSERT INTO boards (id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)", [
		id,
		code,
		"Herd",
		"Berlin",
		52.52,
		13.405,
		"Europe/Berlin",
		"",
		JSON.stringify(defaultPrefs),
		now
	]);
	const todayEvening = /* @__PURE__ */ new Date();
	todayEvening.setHours(19, 30, 0, 0);
	if (todayEvening.getTime() < Date.now()) todayEvening.setDate(todayEvening.getDate() + 1);
	const tomorrowMorning = new Date(todayEvening);
	tomorrowMorning.setDate(tomorrowMorning.getDate() + 1);
	tomorrowMorning.setHours(8, 0, 0, 0);
	await query("INSERT INTO events (id, board_id, title, starts_at, ends_at, place, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)", [
		randomUUID(),
		id,
		"Abendessen",
		todayEvening.toISOString(),
		null,
		"Küche",
		now
	]);
	await query("INSERT INTO events (id, board_id, title, starts_at, ends_at, place, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)", [
		randomUUID(),
		id,
		"Müll rausstellen",
		tomorrowMorning.toISOString(),
		null,
		"",
		now
	]);
	return (await query("SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards WHERE id = $1", [id])).rows[0];
}
async function readStoredApk(boardId, code) {
	const row = (await query("SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards WHERE id = $1 AND upper(code) = upper($2)", [boardId, code])).rows[0];
	if (!row) return null;
	return parsePrefs(row.prefs_json).apk ?? null;
}
async function writeStoredApk(boardId, code, url, version) {
	const row = (await query("SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards WHERE id = $1 AND upper(code) = upper($2)", [boardId, code])).rows[0];
	if (!row) return;
	const prefs = parsePrefs(row.prefs_json);
	prefs.apk = {
		url,
		version
	};
	await query("UPDATE boards SET prefs_json = $1 WHERE id = $2", [JSON.stringify(prefs), boardId]);
}
function parseIcsEvents(icsText) {
	const lines = icsText.replace(/\r?\n[ \t]/g, "").split(/\r?\n/);
	const events = [];
	let inEvent = false;
	let uid = "";
	let summary = "";
	let dtstart = "";
	let dtend = "";
	let location = "";
	const parseIcsDate = (raw) => {
		const val = raw.trim();
		if (/^\d{8}$/.test(val)) return {
			iso: `${val.slice(0, 4)}-${val.slice(4, 6)}-${val.slice(6, 8)}`,
			allDay: true
		};
		const m = val.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/);
		if (m) return {
			iso: `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}${m[7] || ""}`,
			allDay: false
		};
		return {
			iso: val,
			allDay: false
		};
	};
	for (const line of lines) {
		if (events.length >= 2e3) break;
		if (line === "BEGIN:VEVENT") {
			inEvent = true;
			uid = "";
			summary = "";
			dtstart = "";
			dtend = "";
			location = "";
		} else if (line === "END:VEVENT") {
			inEvent = false;
			if (summary && dtstart) {
				const start = parseIcsDate(dtstart);
				const end = dtend ? parseIcsDate(dtend) : void 0;
				events.push({
					id: uid || `${summary}-${dtstart}`,
					title: summary.slice(0, 300),
					start: start.iso,
					end: end?.iso ?? null,
					allDay: start.allDay,
					place: location ? location.slice(0, 200) : void 0,
					source: "icloud"
				});
			}
		} else if (inEvent) {
			const idx = line.indexOf(":");
			if (idx === -1) continue;
			const key = line.slice(0, idx).split(";")[0]?.toUpperCase();
			const val = line.slice(idx + 1);
			if (key === "UID") uid = val;
			else if (key === "SUMMARY") summary = val.replace(/\\,/g, ",").replace(/\\n/g, " ");
			else if (key === "DTSTART") dtstart = val;
			else if (key === "DTEND") dtend = val;
			else if (key === "LOCATION") location = val.replace(/\\,/g, ",");
		}
	}
	return events;
}
export { ensureBoardSmeeUrl, ensureDefaultBoard, isValidTimeZone, parseIcsEvents, parsePrefs, readStoredApk, rowToBoard, rowToEvent, validateSafePhotoUrl, writeStoredApk };
