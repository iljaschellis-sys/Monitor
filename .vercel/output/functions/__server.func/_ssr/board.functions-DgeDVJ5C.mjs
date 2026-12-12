import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
import { a as number, c as union, i as literal, n as array, o as object, r as boolean, s as string, t as _enum } from "../_libs/zod.mjs";
import { a as DEFAULT_PREFS, b as parseSolixPayload, g as normalizeDoorbellStreamName, h as normalizeDoorbellBridgeUrl, l as buildDoorbellBridgeMedia, m as mergeAgenda, p as manualToLive, s as DEFAULT_TOOLS, v as normalizeSolixUrl } from "./solix-HqRFgJBI.mjs";
// node_modules/.nitro/vite/services/ssr/assets/board.functions-DgeDVJ5C.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var BLOCK_SIZE_SCHEMA = _enum([
	"xs",
	"s",
	"m",
	"l"
]);
var SLOT_SCHEMA = object({ size: BLOCK_SIZE_SCHEMA });
var TOOLS_SCHEMA = object({
	clock: boolean().optional(),
	date: boolean().optional(),
	week: boolean().optional(),
	weather: boolean().optional(),
	rain: boolean().optional(),
	calendar: boolean().optional(),
	allday: boolean().optional(),
	nextUp: boolean().optional(),
	countdown: boolean().optional(),
	note: boolean().optional(),
	solix: boolean().optional(),
	doorbell: boolean().optional()
}).strict();
var LOOK_SCHEMA = object({
	monitor: _enum([
		"spalte",
		"buehne",
		"leiste",
		"kacheln",
		"poster",
		"fokus",
		"streifen",
		"rahmen",
		"stapel",
		"wetter",
		"woche",
		"notiz",
		"frei"
	]).optional(),
	trioBlock: boolean().optional(),
	slots: object({
		clock: SLOT_SCHEMA.optional(),
		date: SLOT_SCHEMA.optional(),
		week: SLOT_SCHEMA.optional(),
		weather: SLOT_SCHEMA.optional(),
		rain: SLOT_SCHEMA.optional(),
		calendar: SLOT_SCHEMA.optional(),
		allday: SLOT_SCHEMA.optional(),
		nextUp: SLOT_SCHEMA.optional(),
		countdown: SLOT_SCHEMA.optional(),
		note: SLOT_SCHEMA.optional(),
		solix: SLOT_SCHEMA.optional()
	}).strict().optional(),
	solixChart: _enum([
		"ring",
		"dashboard",
		"fluss",
		"bilanz",
		"kacheln",
		"saeulen",
		"zeile"
	]).optional(),
	photoPlace: _enum(["off", "background"]).optional(),
	photoUrl: string().max(2048).optional(),
	slideTheme: string().max(64).optional(),
	slideSeconds: union([
		literal(10),
		literal(20),
		literal(30),
		literal(60),
		literal(300)
	]).optional(),
	background: string().max(64).optional(),
	surface: string().max(64).optional(),
	days: union([
		literal(1),
		literal(2),
		literal(3),
		literal(7),
		literal(14)
	]).optional(),
	allDay: boolean().optional(),
	hour12: boolean().optional(),
	seconds: boolean().optional()
}).strict();
var STARTS_AT_RE = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;
var getBoardSnapshot_createServerFn_handler = createServerRpc({
	id: "86a7a31c4c26a40f3ccb59ec42c12c12f099b80aca9c141e3c07e55a7b144c04",
	name: "getBoardSnapshot",
	filename: "src/lib/board.functions.ts"
}, (opts) => getBoardSnapshot.__executeServer(opts));
var getBoardSnapshot = createServerFn({ method: "GET" }).validator(object({ code: string().max(32).optional() })).handler(getBoardSnapshot_createServerFn_handler, async ({ data }) => {
	const { query } = await import("./db-BErQChDJ.mjs");
	const { ensureBoardSmeeUrl, ensureDefaultBoard, rowToBoard, rowToEvent } = await import("./board.server-CClrL9q6.mjs");
	let row;
	if (data.code) {
		const res = await query("SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards WHERE upper(code) = upper($1) LIMIT 1", [data.code]);
		if (res.rows[0]) row = await ensureBoardSmeeUrl(res.rows[0]);
	}
	if (!row) row = await ensureDefaultBoard();
	const eventsRes = await query("SELECT id, board_id, title, starts_at, ends_at, place, created_at FROM events WHERE board_id = $1 ORDER BY starts_at ASC", [row.id]);
	return {
		board: rowToBoard(row),
		events: eventsRes.rows.map(rowToEvent)
	};
});
var saveBoardPatch_createServerFn_handler = createServerRpc({
	id: "b54ffbb5d811038612c5ed905a074e48a557b635687956aabf50daa07c3cc6c0",
	name: "saveBoardPatch",
	filename: "src/lib/board.functions.ts"
}, (opts) => saveBoardPatch.__executeServer(opts));
var saveBoardPatch = createServerFn({ method: "POST" }).validator(object({
	boardId: string().min(8).max(80),
	city: string().max(120).optional(),
	lat: number().min(-90).max(90).nullable().optional(),
	lon: number().min(-180).max(180).nullable().optional(),
	tz: string().min(1).max(80).optional(),
	icsUrl: string().max(2048).optional(),
	name: string().min(1).max(80).optional(),
	theme: _enum([
		"auto",
		"light",
		"dark"
	]).optional(),
	tools: TOOLS_SCHEMA.optional(),
	look: LOOK_SCHEMA.optional(),
	solix: object({ jsonUrl: string().max(2048).optional() }).strict().optional(),
	doorbell: object({
		bridgeUrl: string().max(2048).optional(),
		streamName: string().max(64).optional()
	}).strict().optional()
})).handler(saveBoardPatch_createServerFn_handler, async ({ data }) => {
	const { assertSameSiteRequest } = await import("./isolation.server-DAzzJKMf.mjs");
	assertSameSiteRequest();
	const { query } = await import("./db-BErQChDJ.mjs");
	const { isValidTimeZone, parsePrefs, rowToBoard, rowToEvent, validateSafePhotoUrl } = await import("./board.server-CClrL9q6.mjs");
	const { assertSafePublicUrl } = await import("./url-safety.server-vSdBG1fm.mjs");
	const row = (await query("SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards WHERE id = $1 LIMIT 1", [data.boardId])).rows[0];
	if (!row) throw new Error("Board nicht gefunden.");
	if (data.tz !== void 0 && !isValidTimeZone(data.tz)) throw new Error("Ungültige Zeitzone.");
	let nextIcsUrl = row.ics_url;
	if (data.icsUrl !== void 0) {
		const trimmed = data.icsUrl.trim();
		nextIcsUrl = trimmed ? await assertSafePublicUrl(trimmed, { allowWebcal: true }) : "";
	}
	const prefs = parsePrefs(row.prefs_json);
	if (data.theme) prefs.theme = data.theme;
	if (data.tools) prefs.tools = {
		...prefs.tools,
		...data.tools
	};
	if (data.look) {
		const nextLook = {
			...prefs.look,
			...data.look
		};
		if (data.look.photoUrl !== void 0) nextLook.photoUrl = validateSafePhotoUrl(data.look.photoUrl);
		prefs.look = nextLook;
	}
	if (data.solix) {
		let jsonUrl = prefs.solix?.jsonUrl;
		if (data.solix.jsonUrl !== void 0) {
			const trimmed = normalizeSolixUrl(data.solix.jsonUrl);
			jsonUrl = trimmed ? await assertSafePublicUrl(trimmed) : "";
		}
		prefs.solix = {
			...prefs.solix,
			jsonUrl
		};
	}
	if (data.doorbell) {
		let bridgeUrl = prefs.doorbell?.bridgeUrl ?? "https://herd-tuya-bridge-1.onrender.com";
		if (data.doorbell.bridgeUrl !== void 0) {
			const trimmed = normalizeDoorbellBridgeUrl(data.doorbell.bridgeUrl);
			bridgeUrl = trimmed ? (await assertSafePublicUrl(trimmed, { httpsOnly: true })).replace(/\/+$/, "") : "";
		}
		const streamName = data.doorbell.streamName !== void 0 ? normalizeDoorbellStreamName(data.doorbell.streamName) : normalizeDoorbellStreamName(prefs.doorbell?.streamName);
		prefs.doorbell = {
			bridgeUrl,
			streamName
		};
	}
	await query("UPDATE boards SET name = $1, city = $2, lat = $3, lon = $4, tz = $5, ics_url = $6, prefs_json = $7 WHERE id = $8", [
		data.name !== void 0 ? data.name.trim() : row.name,
		data.city !== void 0 ? data.city.trim() : row.city,
		data.lat !== void 0 ? data.lat : row.lat,
		data.lon !== void 0 ? data.lon : row.lon,
		data.tz ?? row.tz,
		nextIcsUrl,
		JSON.stringify(prefs),
		row.id
	]);
	const eventsRes = await query("SELECT id, board_id, title, starts_at, ends_at, place, created_at FROM events WHERE board_id = $1 ORDER BY starts_at ASC", [row.id]);
	return {
		board: rowToBoard((await query("SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards WHERE id = $1", [row.id])).rows[0] ?? row),
		events: eventsRes.rows.map(rowToEvent)
	};
});
var createBoardEvent_createServerFn_handler = createServerRpc({
	id: "0773e1bb300f3ad6aef65b94706f28daee4a314682d817902cd5911957da542f",
	name: "createBoardEvent",
	filename: "src/lib/board.functions.ts"
}, (opts) => createBoardEvent.__executeServer(opts));
var createBoardEvent = createServerFn({ method: "POST" }).validator(object({
	boardId: string().min(8).max(80),
	title: string().trim().min(1).max(200),
	startsAt: string().regex(STARTS_AT_RE),
	place: string().max(200).optional()
})).handler(createBoardEvent_createServerFn_handler, async ({ data }) => {
	const { assertSameSiteRequest } = await import("./isolation.server-DAzzJKMf.mjs");
	assertSameSiteRequest();
	const { query } = await import("./db-BErQChDJ.mjs");
	const { randomUUID } = await import("node:crypto");
	if (!(await query("SELECT id FROM boards WHERE id = $1 LIMIT 1", [data.boardId])).rows[0]) throw new Error("Board nicht gefunden.");
	const id = randomUUID();
	const now = (/* @__PURE__ */ new Date()).toISOString();
	const place = (data.place ?? "").trim();
	await query("INSERT INTO events (id, board_id, title, starts_at, ends_at, place, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)", [
		id,
		data.boardId,
		data.title,
		data.startsAt,
		null,
		place,
		now
	]);
	return {
		id,
		boardId: data.boardId,
		title: data.title,
		startsAt: data.startsAt,
		endsAt: null,
		place,
		createdAt: now
	};
});
var deleteBoardEvent_createServerFn_handler = createServerRpc({
	id: "4d8ac3d1b5c3704e93d678f7c9dbaa2b528ea33065a4eac797436c00eb71007c",
	name: "deleteBoardEvent",
	filename: "src/lib/board.functions.ts"
}, (opts) => deleteBoardEvent.__executeServer(opts));
var deleteBoardEvent = createServerFn({ method: "POST" }).validator(object({
	boardId: string().min(8).max(80),
	eventId: string().min(8).max(80)
})).handler(deleteBoardEvent_createServerFn_handler, async ({ data }) => {
	const { assertSameSiteRequest } = await import("./isolation.server-DAzzJKMf.mjs");
	assertSameSiteRequest();
	const { query } = await import("./db-BErQChDJ.mjs");
	await query("DELETE FROM events WHERE id = $1 AND board_id = $2", [data.eventId, data.boardId]);
	return { ok: true };
});
var fetchCities_createServerFn_handler = createServerRpc({
	id: "10554bdb369ce74a489424d1c090132e5c4326ef6a0fbbb7d1f128e80e0d113b",
	name: "fetchCities",
	filename: "src/lib/board.functions.ts"
}, (opts) => fetchCities.__executeServer(opts));
var fetchCities = createServerFn({ method: "GET" }).validator(object({ query: string().trim().min(2).max(100) })).handler(fetchCities_createServerFn_handler, async ({ data }) => {
	try {
		const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(data.query)}&count=6&language=de&format=json`;
		const res = await fetch(url, {
			redirect: "error",
			signal: AbortSignal.timeout(5e3)
		});
		if (!res.ok) return [];
		return ((await res.json()).results ?? []).flatMap((item) => {
			if (typeof item.name !== "string" || typeof item.latitude !== "number" || typeof item.longitude !== "number") return [];
			return [{
				city: [
					item.name,
					item.admin1,
					item.country
				].filter(Boolean).join(", ") || item.name,
				lat: item.latitude,
				lon: item.longitude,
				tz: item.timezone || "Europe/Berlin"
			}];
		});
	} catch {
		return [];
	}
});
var fetchLiveStatus_createServerFn_handler = createServerRpc({
	id: "660eb12f4d8037985764795f093edc59a568c5a58a42c0f2f665d8c79c529f75",
	name: "fetchLiveStatus",
	filename: "src/lib/board.functions.ts"
}, (opts) => fetchLiveStatus.__executeServer(opts));
var fetchLiveStatus = createServerFn({ method: "GET" }).validator(object({
	lat: number().min(-90).max(90).nullable(),
	lon: number().min(-180).max(180).nullable(),
	tz: string().min(1).max(80),
	icsUrl: string().max(2048),
	solixUrl: string().max(2048)
})).handler(fetchLiveStatus_createServerFn_handler, async ({ data }) => {
	const { isValidTimeZone, parseIcsEvents } = await import("./board.server-CClrL9q6.mjs");
	const { safeFetchPublicText } = await import("./url-safety.server-vSdBG1fm.mjs");
	const safeTz = isValidTimeZone(data.tz) ? data.tz : "Europe/Berlin";
	let weather = null;
	if (data.lat != null && data.lon != null) try {
		const wUrl = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(String(data.lat))}&longitude=${encodeURIComponent(String(data.lon))}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=${encodeURIComponent(safeTz)}&forecast_days=1`;
		const res = await fetch(wUrl, {
			redirect: "error",
			signal: AbortSignal.timeout(4500)
		});
		if (res.ok) {
			const w = await res.json();
			if (typeof w.current?.temperature_2m === "number") weather = {
				temp: Math.round(w.current.temperature_2m),
				code: w.current.weather_code ?? 0,
				wind: Math.round(w.current.wind_speed_10m ?? 0),
				high: Math.round(w.daily?.temperature_2m_max?.[0] ?? w.current.temperature_2m),
				low: Math.round(w.daily?.temperature_2m_min?.[0] ?? w.current.temperature_2m),
				rainChance: w.daily?.precipitation_probability_max?.[0]
			};
		}
	} catch {}
	let feed = null;
	if (data.icsUrl.trim()) try {
		const fetched = await safeFetchPublicText(data.icsUrl, {
			allowWebcal: true,
			timeoutMs: 6e3,
			maxBytes: 2097152
		});
		if (!fetched.ok) feed = {
			events: [],
			error: `Kalender nicht erreichbar (${fetched.status}).`
		};
		else feed = { events: parseIcsEvents(fetched.text, safeTz) };
	} catch (err) {
		feed = {
			events: [],
			error: err instanceof Error && err.message ? err.message : "Kalender-Link konnte nicht geladen werden."
		};
	}
	let solix = null;
	const cleanSolixUrl = normalizeSolixUrl(data.solixUrl);
	if (cleanSolixUrl) try {
		const fetched = await safeFetchPublicText(cleanSolixUrl, {
			timeoutMs: 1e4,
			maxBytes: 524288
		});
		if (!fetched.ok) solix = {
			ok: false,
			error: `Solix-Endpunkt antwortet mit ${fetched.status}.`,
			solarW: null,
			homeW: null,
			gridW: null,
			batteryW: null,
			soc: null,
			totalKwh: null,
			savedEur: null
		};
		else solix = parseSolixPayload(JSON.parse(fetched.text));
	} catch (err) {
		solix = {
			ok: false,
			error: err instanceof Error && err.message ? err.message : "Solix-Endpunkt nicht erreichbar.",
			solarW: null,
			homeW: null,
			gridW: null,
			batteryW: null,
			soc: null,
			totalKwh: null,
			savedEur: null
		};
	}
	return {
		weather,
		feed,
		solix
	};
});
var pushMonitorFeed_createServerFn_handler = createServerRpc({
	id: "cec312343d1b7a556ebc66eeef4e9a77ea7dd924ca1ce43e711c8f60267af3ae",
	name: "pushMonitorFeed",
	filename: "src/lib/board.functions.ts"
}, (opts) => pushMonitorFeed.__executeServer(opts));
var pushMonitorFeed = createServerFn({ method: "POST" }).validator(object({
	boardId: string().min(8).max(80),
	weather: object({
		temp: number(),
		low: number(),
		high: number(),
		wind: number(),
		code: number()
	}).nullable().optional(),
	feedEvents: array(object({
		id: string().max(200),
		title: string().max(300),
		start: string().max(64),
		end: string().max(64).nullable().optional(),
		allDay: boolean().optional(),
		place: string().max(200).optional(),
		source: _enum([
			"tafel",
			"icloud",
			"google"
		])
	})).max(2e3).optional(),
	solix: object({
		ok: boolean(),
		solarW: number().nullable(),
		homeW: number().nullable(),
		gridW: number().nullable(),
		batteryW: number().nullable(),
		batteryStatus: string().max(64).nullable().optional(),
		soc: number().nullable(),
		pv1W: number().nullable().optional(),
		pv2W: number().nullable().optional(),
		pv3W: number().nullable().optional(),
		pv4W: number().nullable().optional(),
		totalKwh: number().nullable(),
		savedEur: number().nullable()
	}).nullable().optional()
})).handler(pushMonitorFeed_createServerFn_handler, async ({ data }) => {
	const { assertSameSiteRequest } = await import("./isolation.server-DAzzJKMf.mjs");
	assertSameSiteRequest();
	const { query } = await import("./db-BErQChDJ.mjs");
	const { ensureBoardSmeeUrl, rowToBoard, rowToEvent } = await import("./board.server-CClrL9q6.mjs");
	const { buildPermanentApkUrl } = await import("./apk-link.functions-By1_GINE.mjs");
	const { resolveRequestOrigin } = await import("./apk-origin.server-Bve6vwr3.mjs");
	const { assertSafeSmeeUrl } = await import("./url-safety.server-vSdBG1fm.mjs");
	const row = (await query("SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards WHERE id = $1 LIMIT 1", [data.boardId])).rows[0];
	if (!row) return {
		ok: false,
		apkUrl: ""
	};
	const board = rowToBoard(await ensureBoardSmeeUrl(row));
	const apkUrl = buildPermanentApkUrl(board.code, resolveRequestOrigin());
	const eventsRes = await query("SELECT id, board_id, title, starts_at, ends_at, place, created_at FROM events WHERE board_id = $1 ORDER BY starts_at ASC", [board.id]);
	const manual = manualToLive(eventsRes.rows.map(rowToEvent));
	const prefs = board?.prefs ?? DEFAULT_PREFS;
	const look = prefs?.look ?? DEFAULT_PREFS.look ?? {};
	const merged = mergeAgenda([manual, data.feedEvents ?? []], board.tz, /* @__PURE__ */ new Date(), {
		days: look.days ?? 2,
		allDay: look.allDay !== false
	});
	let smeeUrl;
	try {
		smeeUrl = assertSafeSmeeUrl(prefs?.smeeUrl ?? "");
	} catch {
		return {
			ok: false,
			apkUrl
		};
	}
	const { stockTheme } = await import("./stock-CJui9mDw.mjs").then((n) => n.r).then((n) => n.r);
	const { normalizeMonitor, normalizeSlots, normalizeSolixChart, normalizeVariation } = await import("./look-BA4VzqI4.mjs").then((n) => n.a).then((n) => n.a);
	const photos = (look.photoPlace ?? "off") === "off" ? [] : look.slideTheme === "eigen" ? look.photoUrl ? [look.photoUrl] : [] : stockTheme(look.slideTheme).shots;
	const payload = {
		tz: board.tz,
		name: board.name,
		city: board.city,
		lat: board.lat,
		lon: board.lon,
		ics: board.icsUrl,
		solixUrl: prefs?.solix?.jsonUrl ?? "",
		doorbellBridgeUrl: prefs?.doorbell?.bridgeUrl ?? "https://herd-tuya-bridge-1.onrender.com",
		doorbellStream: normalizeDoorbellStreamName(prefs?.doorbell?.streamName),
		apkUrl,
		theme: prefs?.theme ?? "auto",
		tools: {
			...DEFAULT_TOOLS,
			...prefs?.tools
		},
		look: {
			...look,
			surface: normalizeVariation(look.surface),
			layout: normalizeMonitor(look.monitor),
			chart: normalizeSolixChart(look.solixChart),
			slots: normalizeSlots(look.slots),
			photos
		},
		weather: data.weather ?? null,
		solix: data.solix ?? null,
		manualEvents: manual.map((event) => ({
			id: event.id,
			title: event.title,
			starts: event.start,
			place: event.place ?? "",
			allDay: event.allDay ?? false
		})),
		events: merged.map((event) => ({
			id: event.id,
			title: event.title,
			starts: event.start,
			place: event.place ?? "",
			allDay: event.allDay ?? false
		}))
	};
	try {
		return {
			ok: (await fetch(smeeUrl, {
				method: "POST",
				redirect: "error",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(payload),
				signal: AbortSignal.timeout(5e3)
			})).ok,
			apkUrl
		};
	} catch {
		return {
			ok: false,
			apkUrl
		};
	}
});
var checkDoorbellBridge_createServerFn_handler = createServerRpc({
	id: "5fb6a5aa49a07db4312b67b2062f21338058971d366de4fc3221a9065c8c3bc0",
	name: "checkDoorbellBridge",
	filename: "src/lib/board.functions.ts"
}, (opts) => checkDoorbellBridge.__executeServer(opts));
var checkDoorbellBridge = createServerFn({ method: "GET" }).validator(object({ bridgeUrl: string().max(2048) })).handler(checkDoorbellBridge_createServerFn_handler, async ({ data }) => {
	const clean = normalizeDoorbellBridgeUrl(data.bridgeUrl);
	if (!clean) return {
		ok: false,
		error: "Bitte eine gültige HTTPS-Bridge-URL eingeben."
	};
	try {
		const { safeFetchPublicText } = await import("./url-safety.server-vSdBG1fm.mjs");
		const fetched = await safeFetchPublicText(`${clean}/health`, {
			httpsOnly: true,
			timeoutMs: 9e3,
			maxBytes: 65536
		});
		if (!fetched.ok) return {
			ok: false,
			error: `Bridge antwortet mit Status ${fetched.status}.`
		};
		const trimmed = fetched.text.trim();
		if (trimmed.toLowerCase() === "ok") return {
			ok: false,
			error: "Diese URL liefert nur „ok“ (alte Bridge ohne go2rtc). Bitte die neue Render-URL (z. B. https://herd-tuya-bridge-1.onrender.com) eintragen."
		};
		let parsed;
		try {
			const json = JSON.parse(trimmed);
			if (!json || typeof json !== "object" || Array.isArray(json)) return {
				ok: false,
				error: "Bridge-/health liefert kein gültiges JSON-Objekt."
			};
			parsed = json;
		} catch {
			return {
				ok: false,
				error: "Bridge-/health liefert kein gültiges JSON."
			};
		}
		return {
			ok: parsed.ok !== false,
			mqttConnected: parsed.mqttConnected === true,
			go2rtcRunning: parsed.go2rtcRunning === true,
			go2rtcConfigured: parsed.go2rtcConfigured === true,
			tuyaConfigured: parsed.tuyaConfigured === true,
			smeeConfigured: parsed.smeeConfigured === true,
			streamName: typeof parsed.streamName === "string" ? parsed.streamName : void 0,
			lastDoorbellAt: typeof parsed.lastDoorbellAt === "string" ? parsed.lastDoorbellAt : null,
			lastTriggerReason: typeof parsed.lastTriggerReason === "string" ? parsed.lastTriggerReason : null
		};
	} catch (err) {
		return {
			ok: false,
			error: err instanceof Error && err.message ? err.message : "Render-Bridge nicht erreichbar (evtl. im Standby)."
		};
	}
});
var triggerDoorbellTest_createServerFn_handler = createServerRpc({
	id: "266b6cbd524976867383f72e9f8b3ca899a8e66876b5691f93b1c5234a0e1630",
	name: "triggerDoorbellTest",
	filename: "src/lib/board.functions.ts"
}, (opts) => triggerDoorbellTest.__executeServer(opts));
var triggerDoorbellTest = createServerFn({ method: "POST" }).validator(object({
	boardId: string().min(8).max(80),
	live: boolean().optional(),
	silent: boolean().optional()
})).handler(triggerDoorbellTest_createServerFn_handler, async ({ data }) => {
	const { assertSameSiteRequest } = await import("./isolation.server-DAzzJKMf.mjs");
	assertSameSiteRequest();
	const { query } = await import("./db-BErQChDJ.mjs");
	const { ensureBoardSmeeUrl, rowToBoard } = await import("./board.server-CClrL9q6.mjs");
	const { assertSafeSmeeUrl } = await import("./url-safety.server-vSdBG1fm.mjs");
	const row = (await query("SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards WHERE id = $1 LIMIT 1", [data.boardId])).rows[0];
	if (!row) return {
		ok: false,
		event: null
	};
	const prefs = rowToBoard(await ensureBoardSmeeUrl(row)).prefs ?? DEFAULT_PREFS;
	const bridgeUrl = prefs.doorbell?.bridgeUrl ?? "https://herd-tuya-bridge-1.onrender.com";
	const streamName = normalizeDoorbellStreamName(prefs.doorbell?.streamName);
	const media = buildDoorbellBridgeMedia(bridgeUrl, streamName);
	const event = {
		id: `${data.live ? "live" : "test"}-${Date.now()}`,
		at: (/* @__PURE__ */ new Date()).toISOString(),
		title: data.live ? "Haustür · Live-Kamera (go2rtc)" : "Klingel-Test · Haustür",
		source: data.live ? "webhook" : "test",
		...media,
		durationSec: 35,
		silent: data.silent === true || data.live === true
	};
	try {
		const smeeUrl = assertSafeSmeeUrl(prefs.smeeUrl ?? "");
		return {
			ok: (await fetch(smeeUrl, {
				method: "POST",
				redirect: "error",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ doorbell: event }),
				signal: AbortSignal.timeout(5e3)
			})).ok,
			event
		};
	} catch {
		return {
			ok: false,
			event
		};
	}
});
export { checkDoorbellBridge_createServerFn_handler, createBoardEvent_createServerFn_handler, deleteBoardEvent_createServerFn_handler, fetchCities_createServerFn_handler, fetchLiveStatus_createServerFn_handler, getBoardSnapshot_createServerFn_handler, pushMonitorFeed_createServerFn_handler, saveBoardPatch_createServerFn_handler, triggerDoorbellTest_createServerFn_handler };
