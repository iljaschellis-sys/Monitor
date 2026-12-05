import { randomBytes } from "node:crypto";
import { query } from "./db.mjs";
import { t as assertSafeSmeeUrl } from "../index.mjs";
// src/lib/board.server.ts
function createDefaultSmeeUrl() {
	return `https://smee.io/herd-${randomBytes(12).toString("hex")}`;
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
export { ensureBoardSmeeUrl, rowToBoard };
