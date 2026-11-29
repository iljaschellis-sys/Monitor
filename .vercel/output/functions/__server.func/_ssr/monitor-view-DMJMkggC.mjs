import { o as __toESM } from "../_runtime.mjs";
import { _ as CloudDrizzle, a as SunMedium, b as ArrowUpFromLine, d as Cloud, f as CloudSun, g as CloudFog, h as CloudLightning, i as Sun, l as House, m as CloudRain, p as CloudSnow, t as Zap, u as Euro, v as CalendarDays, x as ArrowDownToLine, y as BatteryMedium } from "../_libs/lucide-react.mjs";
import { n as format, t as de } from "../_libs/date-fns.mjs";
import { a as number, c as union, i as literal, n as array, o as object, r as boolean, s as string, t as _enum } from "../_libs/zod.mjs";
import { a as require_react, i as require_jsx_runtime, r as useQueryClient, t as useQuery } from "../_libs/react+tanstack__react-query.mjs";
import { a as manualToLive, c as weatherLabel, i as isUpcoming, l as zonedParts, n as eventSortKey, o as mergeAgenda, r as eventYmd, s as pad2, t as addDaysYmd } from "./agenda-CP6h6Vqb.mjs";
import { t as DEFAULT_TOOLS } from "./board-types-CAyA_Ap2.mjs";
import { t as clsx } from "../_libs/clsx.mjs";
import { t as twMerge } from "../_libs/tailwind-merge.mjs";
import { t as createSsrRpc } from "./createSsrRpc-D4VqnxQU.mjs";
import { t as createServerFn } from "./ssr.mjs";
// node_modules/.nitro/vite/services/ssr/assets/monitor-view-DMJMkggC.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
var BLOCKS = [
	{
		id: "clock",
		name: "Uhr"
	},
	{
		id: "date",
		name: "Datum"
	},
	{
		id: "weather",
		name: "Wetter"
	},
	{
		id: "calendar",
		name: "Kalender"
	},
	{
		id: "solix",
		name: "Solix"
	},
	{
		id: "week",
		name: "Woche"
	},
	{
		id: "rain",
		name: "Regen"
	},
	{
		id: "allday",
		name: "Ganztägig"
	},
	{
		id: "nextUp",
		name: "Nächstes"
	},
	{
		id: "countdown",
		name: "Countdown"
	},
	{
		id: "note",
		name: "Hinweis"
	}
];
var MONITOR_LAYOUTS = [
	{
		id: "spalte",
		name: "Spalte"
	},
	{
		id: "buehne",
		name: "Bühne"
	},
	{
		id: "leiste",
		name: "Leiste"
	},
	{
		id: "kacheln",
		name: "Kacheln"
	},
	{
		id: "poster",
		name: "Poster"
	},
	{
		id: "fokus",
		name: "Fokus"
	},
	{
		id: "streifen",
		name: "Streifen"
	},
	{
		id: "rahmen",
		name: "Rahmen"
	},
	{
		id: "stapel",
		name: "Stapel"
	},
	{
		id: "wetter",
		name: "Wetter"
	},
	{
		id: "woche",
		name: "Woche"
	},
	{
		id: "notiz",
		name: "Notiz"
	},
	{
		id: "frei",
		name: "Frei"
	}
];
var SOLIX_CHARTS = [
	{
		id: "ring",
		name: "Ring",
		hint: "Akkustand im Ring und Live-Balken."
	},
	{
		id: "dashboard",
		name: "Kacheln",
		hint: "Vier gleichgewichtige Kennzahlen."
	},
	{
		id: "fluss",
		name: "Hausfluss",
		hint: "Animierter Energiefluss am Haus."
	},
	{
		id: "bilanz",
		name: "Bilanz",
		hint: "Wie viel Hausverbrauch die Sonne deckt."
	},
	{
		id: "kacheln",
		name: "Kompakt",
		hint: "Vier kompakte Karten im Raster."
	},
	{
		id: "saeulen",
		name: "Säulen",
		hint: "Leistungssäulen neben dem Akku-Ring."
	},
	{
		id: "zeile",
		name: "Zeile",
		hint: "Alle Werte in einer ruhigen Zeile."
	}
];
var DEFAULT_SLOTS = {
	clock: { size: "l" },
	date: { size: "m" },
	weather: { size: "m" },
	calendar: { size: "m" },
	solix: { size: "m" },
	week: { size: "s" },
	rain: { size: "s" },
	allday: { size: "s" },
	nextUp: { size: "m" },
	countdown: { size: "m" },
	note: { size: "m" }
};
var VALID_LAYOUTS = new Set(MONITOR_LAYOUTS.map((l) => l.id));
var VALID_CHARTS = new Set(SOLIX_CHARTS.map((c) => c.id));
var VALID_SIZES = /* @__PURE__ */ new Set([
	"xs",
	"s",
	"m",
	"l"
]);
function normalizeMonitor(value) {
	if (value && VALID_LAYOUTS.has(value)) return value;
	return "spalte";
}
function normalizeSolixChart(value) {
	if (value && VALID_CHARTS.has(value)) return value;
	return "ring";
}
function normalizeSlots(slots) {
	const result = { ...DEFAULT_SLOTS };
	if (!slots) return result;
	for (const block of BLOCKS) {
		const incoming = slots[block.id];
		if (incoming && VALID_SIZES.has(incoming.size)) result[block.id] = { size: incoming.size };
	}
	return result;
}
function shellLook(look, night) {
	return [night ? "night" : "", look?.surface ? `surface-${look.surface}` : ""].filter(Boolean).join(" ");
}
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
	solix: boolean().optional()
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
var getBoardSnapshot = createServerFn({ method: "GET" }).validator(object({ code: string().max(32).optional() })).handler(createSsrRpc("86a7a31c4c26a40f3ccb59ec42c12c12f099b80aca9c141e3c07e55a7b144c04"));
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
	solix: object({ jsonUrl: string().max(2048).optional() }).strict().optional()
})).handler(createSsrRpc("b54ffbb5d811038612c5ed905a074e48a557b635687956aabf50daa07c3cc6c0"));
var createBoardEvent = createServerFn({ method: "POST" }).validator(object({
	boardId: string().min(8).max(80),
	title: string().trim().min(1).max(200),
	startsAt: string().regex(STARTS_AT_RE),
	place: string().max(200).optional()
})).handler(createSsrRpc("0773e1bb300f3ad6aef65b94706f28daee4a314682d817902cd5911957da542f"));
var deleteBoardEvent = createServerFn({ method: "POST" }).validator(object({
	boardId: string().min(8).max(80),
	eventId: string().min(8).max(80)
})).handler(createSsrRpc("4d8ac3d1b5c3704e93d678f7c9dbaa2b528ea33065a4eac797436c00eb71007c"));
var fetchCities = createServerFn({ method: "GET" }).validator(object({ query: string().trim().min(2).max(100) })).handler(createSsrRpc("10554bdb369ce74a489424d1c090132e5c4326ef6a0fbbb7d1f128e80e0d113b"));
var fetchLiveStatus = createServerFn({ method: "GET" }).validator(object({
	lat: number().min(-90).max(90).nullable(),
	lon: number().min(-180).max(180).nullable(),
	tz: string().min(1).max(80),
	icsUrl: string().max(2048),
	solixUrl: string().max(2048)
})).handler(createSsrRpc("660eb12f4d8037985764795f093edc59a568c5a58a42c0f2f665d8c79c529f75"));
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
})).handler(createSsrRpc("cec312343d1b7a556ebc66eeef4e9a77ea7dd924ca1ce43e711c8f60267af3ae"));
function useNight(theme, tz) {
	const compute = (0, import_react.useCallback)(() => {
		if (theme === "dark") return true;
		if (theme === "light") return false;
		const hour = zonedParts(tz, /* @__PURE__ */ new Date()).hour;
		return hour >= 20 || hour < 7;
	}, [theme, tz]);
	const [night, setNight] = (0, import_react.useState)(compute);
	(0, import_react.useEffect)(() => {
		setNight(compute());
		const id = window.setInterval(() => setNight(compute()), 6e4);
		return () => window.clearInterval(id);
	}, [compute]);
	return night;
}
function useHerd(code) {
	const queryClient = useQueryClient();
	const [error, setError] = (0, import_react.useState)(null);
	const snap = useQuery({
		queryKey: ["board", code ?? "default"],
		queryFn: () => getBoardSnapshot({ data: { code } }),
		refetchInterval: 1e4
	}).data ?? null;
	const board = snap?.board;
	const liveQuery = useQuery({
		queryKey: [
			"live",
			board?.id ?? "none",
			board?.lat ?? null,
			board?.lon ?? null,
			board?.tz ?? "Europe/Berlin",
			board?.icsUrl ?? "",
			board?.prefs.solix?.jsonUrl ?? ""
		],
		enabled: Boolean(board),
		queryFn: () => fetchLiveStatus({ data: {
			lat: board?.lat ?? null,
			lon: board?.lon ?? null,
			tz: board?.tz ?? "Europe/Berlin",
			icsUrl: board?.icsUrl ?? "",
			solixUrl: board?.prefs.solix?.jsonUrl ?? ""
		} }),
		refetchInterval: board?.prefs.solix?.jsonUrl ? 5e3 : 12e4
	});
	const weather = liveQuery.data?.weather ?? null;
	const solix = liveQuery.data?.solix ?? null;
	const feed = liveQuery.data?.feed ?? null;
	const pushFeed = (0, import_react.useCallback)(async () => {
		if (!board) return false;
		try {
			return (await pushMonitorFeed({ data: {
				boardId: board.id,
				weather,
				feedEvents: feed?.events ?? [],
				solix: solix ? {
					ok: solix.ok,
					solarW: solix.solarW,
					homeW: solix.homeW,
					gridW: solix.gridW,
					batteryW: solix.batteryW,
					batteryStatus: solix.batteryStatus ?? null,
					soc: solix.soc,
					pv1W: solix.pv1W ?? null,
					pv2W: solix.pv2W ?? null,
					pv3W: solix.pv3W ?? null,
					pv4W: solix.pv4W ?? null,
					totalKwh: solix.totalKwh,
					savedEur: solix.savedEur
				} : null
			} })).ok;
		} catch {
			return false;
		}
	}, [
		board,
		weather,
		feed?.events,
		solix
	]);
	const lastPushedRef = (0, import_react.useRef)("");
	(0, import_react.useEffect)(() => {
		if (!board) return;
		const stamp = JSON.stringify({
			board: board.prefs,
			city: board.city,
			icsUrl: board.icsUrl,
			events: snap?.events.map((e) => `${e.id}:${e.startsAt}:${e.title}`),
			weatherTemp: weather?.temp,
			feedLen: feed?.events.length ?? 0,
			soc: solix?.soc
		});
		if (stamp === lastPushedRef.current) return;
		lastPushedRef.current = stamp;
		pushFeed();
	}, [
		board,
		snap?.events,
		weather?.temp,
		feed?.events.length,
		solix?.soc,
		pushFeed
	]);
	const saveBoard = (0, import_react.useCallback)(async (patch) => {
		if (!board) return;
		setError(null);
		try {
			const updated = await saveBoardPatch({ data: {
				boardId: board.id,
				name: patch.name,
				city: patch.city,
				lat: patch.lat,
				lon: patch.lon,
				tz: patch.tz,
				icsUrl: patch.icsUrl,
				theme: patch.theme,
				tools: patch.tools,
				look: patch.look,
				solix: patch.solix
			} });
			queryClient.setQueryData(["board", code ?? "default"], updated);
			pushFeed();
		} catch (err) {
			setError(err instanceof Error ? err.message : "Änderung konnte nicht gespeichert werden.");
		}
	}, [
		board,
		code,
		queryClient,
		pushFeed
	]);
	const addEvent = (0, import_react.useCallback)(async (title, startsAt, place) => {
		if (!board) return;
		setError(null);
		try {
			await createBoardEvent({ data: {
				boardId: board.id,
				title,
				startsAt,
				place
			} });
			await queryClient.invalidateQueries({ queryKey: ["board", code ?? "default"] });
			pushFeed();
		} catch (err) {
			setError(err instanceof Error ? err.message : "Termin konnte nicht gespeichert werden.");
		}
	}, [
		board,
		code,
		queryClient,
		pushFeed
	]);
	const removeEvent = (0, import_react.useCallback)(async (eventId) => {
		if (!board) return;
		setError(null);
		try {
			await deleteBoardEvent({ data: {
				boardId: board.id,
				eventId
			} });
			await queryClient.invalidateQueries({ queryKey: ["board", code ?? "default"] });
			pushFeed();
		} catch (err) {
			setError(err instanceof Error ? err.message : "Termin konnte nicht entfernt werden.");
		}
	}, [
		board,
		code,
		queryClient,
		pushFeed
	]);
	const refreshLive = (0, import_react.useCallback)(async () => {
		await queryClient.invalidateQueries({ queryKey: ["live"] });
		pushFeed();
	}, [queryClient, pushFeed]);
	return {
		snap,
		weather,
		solix,
		feed,
		google: null,
		feedLink: board?.prefs.smeeUrl || "",
		error,
		saveBoard,
		addEvent,
		removeEvent,
		refreshLive,
		pushFeed
	};
}
function WeatherMark({ code, className }) {
	const props = {
		className,
		strokeWidth: 1.75,
		"aria-hidden": true
	};
	if (code === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { ...props });
	if (code <= 2) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudSun, { ...props });
	if (code === 3) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cloud, { ...props });
	if (code <= 48) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudFog, { ...props });
	if (code <= 57) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudDrizzle, { ...props });
	if (code <= 67) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudRain, { ...props });
	if (code <= 77) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudSnow, { ...props });
	if (code <= 82) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudRain, { ...props });
	if (code <= 86) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudSnow, { ...props });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudLightning, { ...props });
}
/**
* Keeps Silk from treating the page as idle. The Fire TV system screensaver
* is separate: the page cannot change sleep_timeout. That has to be "Nie"
* in the stick settings, or the ADB command shown under Verbindung.
*/
function SilkAwake() {
	(0, import_react.useEffect)(() => {
		let closed = false;
		let lock = null;
		let ticket = 0;
		const ask = () => {
			if (closed || document.visibilityState !== "visible") return;
			const wake = navigator.wakeLock;
			if (!wake) return;
			const mine = ++ticket;
			wake.request("screen").then((next) => {
				if (closed || mine !== ticket) {
					next.release();
					return;
				}
				const previous = lock;
				lock = next;
				if (previous && previous !== next) previous.release();
				next.addEventListener("release", () => {
					if (lock !== next || closed) return;
					lock = null;
					ask();
				});
			}).catch(() => {});
		};
		ask();
		const onVisible = () => {
			if (document.visibilityState === "visible") ask();
		};
		document.addEventListener("visibilitychange", onVisible);
		const relock = window.setInterval(ask, 6e4);
		const canvas = document.createElement("canvas");
		canvas.width = 16;
		canvas.height = 16;
		const ctx = canvas.getContext("2d");
		const video = document.createElement("video");
		video.muted = true;
		video.defaultMuted = true;
		video.playsInline = true;
		video.setAttribute("playsinline", "");
		video.setAttribute("muted", "");
		video.loop = true;
		video.style.cssText = "position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:0.02;pointer-events:none";
		let stream = null;
		if (ctx && typeof canvas.captureStream === "function") {
			stream = canvas.captureStream(2);
			video.srcObject = stream;
			document.body.appendChild(video);
			video.play().catch(() => {});
		}
		let shade = 0;
		const paint = window.setInterval(() => {
			if (!ctx) return;
			shade = (shade + 19) % 255;
			ctx.fillStyle = `rgb(${shade},20,0)`;
			ctx.fillRect(0, 0, 16, 16);
		}, 400);
		const dot = document.createElement("div");
		dot.setAttribute("aria-hidden", "true");
		dot.style.cssText = "position:fixed;top:0;left:0;width:3px;height:3px;border-radius:50%;background:currentColor;opacity:0.04;pointer-events:none;z-index:20";
		document.body.appendChild(dot);
		const point = (clientX, clientY) => {
			dot.style.transform = `translate(${clientX}px, ${clientY}px)`;
			const event = {
				bubbles: true,
				cancelable: true,
				clientX,
				clientY,
				screenX: clientX,
				screenY: clientY,
				view: window
			};
			document.dispatchEvent(new MouseEvent("mousemove", event));
			try {
				document.dispatchEvent(new PointerEvent("pointermove", event));
			} catch {}
		};
		const runway = document.createElement("div");
		runway.setAttribute("aria-hidden", "true");
		runway.style.cssText = "height:calc(100dvh + 240px);width:100%;pointer-events:none;";
		document.body.appendChild(runway);
		if ("scrollRestoration" in history) history.scrollRestoration = "manual";
		let drag = 0;
		const hideMenu = () => {
			window.clearInterval(drag);
			const scroller = document.scrollingElement ?? document.documentElement;
			const distance = 200;
			const x = Math.round(window.innerWidth / 2);
			let y = Math.round(window.innerHeight * .28);
			point(x, y);
			try {
				document.dispatchEvent(new PointerEvent("pointerdown", {
					bubbles: true,
					cancelable: true,
					clientX: x,
					clientY: y,
					buttons: 1,
					pointerId: 1
				}));
			} catch {}
			let step = 0;
			const steps = 16;
			drag = window.setInterval(() => {
				step += 1;
				const top = Math.round(distance * step / steps);
				scroller.scrollTop = top;
				window.scrollTo(0, top);
				y = Math.round(window.innerHeight * (.28 + .62 * (step / steps)));
				point(x, y);
				document.dispatchEvent(new WheelEvent("wheel", {
					bubbles: true,
					cancelable: true,
					deltaY: 60,
					clientX: x,
					clientY: y
				}));
				if (step >= steps) {
					window.clearInterval(drag);
					scroller.scrollTop = distance;
					window.scrollTo(0, distance);
					try {
						document.dispatchEvent(new PointerEvent("pointerup", {
							bubbles: true,
							cancelable: true,
							clientX: x,
							clientY: y,
							buttons: 0,
							pointerId: 1
						}));
					} catch {}
					point(x, window.innerHeight - 1);
				}
			}, 36);
		};
		const start = window.setTimeout(hideMenu, 400);
		const again = window.setTimeout(() => {
			const scroller = document.scrollingElement;
			if (!scroller || scroller.scrollTop < 80) hideMenu();
		}, 1600);
		const nudge = window.setInterval(() => {
			const scroller = document.scrollingElement;
			if (!scroller || scroller.scrollTop < 80) hideMenu();
			else point(Math.round(window.innerWidth / 2), window.innerHeight - 1);
			video.play().catch(() => {});
			ask();
		}, 45e3);
		return () => {
			closed = true;
			document.removeEventListener("visibilitychange", onVisible);
			window.clearInterval(paint);
			window.clearInterval(relock);
			window.clearInterval(nudge);
			window.clearInterval(drag);
			window.clearTimeout(start);
			window.clearTimeout(again);
			lock?.release();
			stream?.getTracks().forEach((track) => track.stop());
			video.remove();
			dot.remove();
			runway.remove();
		};
	}, []);
	return null;
}
var SOLIX_PALETTE = {
	solar: "#E2A322",
	home: "#E07A3D",
	grid: "#D25B4A",
	export: "#3E9B6D",
	battery: "#3AA89A",
	euro: "#C9A227"
};
var ICONS = {
	sun: Sun,
	house: House,
	grid: ArrowDownToLine,
	export: ArrowUpFromLine,
	battery: BatteryMedium,
	euro: Euro,
	zap: Zap
};
function Mark({ kind, color, size = 16 }) {
	const Icon = ICONS[kind];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "grid h-8 w-8 shrink-0 place-items-center rounded-xl",
		style: {
			background: `${color}26`,
			color
		},
		"aria-hidden": "true",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
			size,
			strokeWidth: 2.2
		})
	});
}
function ColorKey() {
	const items = [
		["Solar", SOLIX_PALETTE.solar],
		["Haus", SOLIX_PALETTE.home],
		["Bezug", SOLIX_PALETTE.grid],
		["Einspeisung", SOLIX_PALETTE.export],
		["Akku", SOLIX_PALETTE.battery]
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex flex-wrap gap-x-3 gap-y-1",
		children: items.map(([name, color]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "inline-flex items-center gap-1.5 text-xs text-muted",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {
					className: "inline-block h-2.5 w-2.5 rounded-full",
					style: { background: color }
				}),
				name,
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-mono tabular-nums opacity-80",
					children: color
				})
			]
		}, name))
	});
}
function wattsLabel(value) {
	if (value == null) return "–";
	const abs = Math.abs(value);
	return abs >= 1e3 ? `${(abs / 1e3).toLocaleString("de-DE", { maximumFractionDigits: 1 })} kW` : `${Math.round(abs)} W`;
}
function gridName(value) {
	if (value == null) return "Netz";
	if (value < -40) return "Einspeisung";
	if (value > 40) return "Bezug";
	return "Netz";
}
function gridColor(value) {
	return value != null && value < -40 ? SOLIX_PALETTE.export : SOLIX_PALETTE.grid;
}
function gridKind(value) {
	return value != null && value < -40 ? "export" : "grid";
}
function Meter({ value, peak, color }) {
	const width = value == null || value === 0 ? 0 : Math.max(6, Math.round(Math.abs(value) / peak * 100));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "mt-1 h-2.5 overflow-hidden rounded-full bg-ink/10",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "h-full rounded-full",
			style: {
				width: `${width}%`,
				background: color
			}
		})
	});
}
function RingMark({ soc, size = "h-28 w-28" }) {
	const clamped = soc == null ? null : Math.max(0, Math.min(100, soc));
	const radius = 34;
	const turn = 2 * Math.PI * radius;
	const filled = clamped == null ? 0 : clamped / 100 * turn;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `relative grid shrink-0 place-items-center ${size}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 100 100",
			className: "absolute inset-0 h-full w-full",
			"aria-hidden": "true",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx: "50",
				cy: "50",
				r: radius,
				fill: "none",
				stroke: "currentColor",
				strokeOpacity: "0.12",
				strokeWidth: "9"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx: "50",
				cy: "50",
				r: radius,
				fill: "none",
				stroke: SOLIX_PALETTE.battery,
				strokeWidth: "9",
				strokeLinecap: "round",
				strokeDasharray: `${filled} ${turn - filled}`,
				transform: "rotate(-90 50 50)"
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "text-center",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-display text-4xl italic leading-none tabular-nums",
				children: clamped == null ? "–" : Math.round(clamped)
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs tracking-wide text-muted",
				children: "Akku"
			})]
		})]
	});
}
function RingChart({ now }) {
	const rows = [
		{
			key: "solar",
			label: "Solar",
			watts: now.solarW,
			color: SOLIX_PALETTE.solar,
			kind: "sun"
		},
		{
			key: "home",
			label: "Haus",
			watts: now.homeW,
			color: SOLIX_PALETTE.home,
			kind: "house"
		},
		{
			key: "grid",
			label: gridName(now.gridW),
			watts: now.gridW,
			color: gridColor(now.gridW),
			kind: gridKind(now.gridW)
		}
	];
	const peak = Math.max(500, ...rows.map((row) => Math.abs(row.watts ?? 0)));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-3 flex items-center gap-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RingMark, { soc: now.soc }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex min-w-0 flex-1 flex-col gap-2.5",
			children: rows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mark, {
					kind: row.kind,
					color: row.color
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 flex-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-baseline justify-between gap-3 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-muted",
							children: row.label
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "tabular-nums",
							children: wattsLabel(row.watts)
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Meter, {
						value: row.watts,
						peak,
						color: row.color
					})]
				})]
			}, row.key))
		})]
	});
}
function DashboardChart({ now }) {
	const tiles = [
		{
			key: "solar",
			label: "Solar",
			value: wattsLabel(now.solarW),
			color: SOLIX_PALETTE.solar,
			kind: "sun"
		},
		{
			key: "home",
			label: "Haus",
			value: wattsLabel(now.homeW),
			color: SOLIX_PALETTE.home,
			kind: "house"
		},
		{
			key: "grid",
			label: gridName(now.gridW),
			value: wattsLabel(now.gridW),
			color: gridColor(now.gridW),
			kind: gridKind(now.gridW)
		},
		{
			key: "soc",
			label: "Akku",
			value: now.soc == null ? "–" : `${Math.round(now.soc)} %`,
			color: SOLIX_PALETTE.battery,
			kind: "battery"
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-3 grid gap-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid grid-cols-2 gap-2 md:grid-cols-4",
			children: tiles.map((tile) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-2xl bg-ink/5 px-3 py-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mark, {
						kind: tile.kind,
						color: tile.color
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted",
						children: tile.label
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 font-display text-3xl italic leading-none tabular-nums",
					children: tile.value
				})]
			}, tile.key))
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ColorKey, {})]
	});
}
function FlowNode({ title, value, note, kind, color }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-w-0 flex-1 rounded-2xl bg-ink/5 px-2 py-3 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex justify-center",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mark, {
					kind,
					color
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-xs text-muted",
				children: title
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 truncate font-display text-2xl italic leading-none tabular-nums",
				children: value
			}),
			note ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-xs text-muted",
				children: note
			}) : null
		]
	});
}
function FlowChart({ now }) {
	const intoHouse = (now.gridW ?? 0) >= -40;
	const soc = now.soc == null ? 0 : Math.max(0, Math.min(100, now.soc));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-3 flex flex-col gap-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-stretch gap-1",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlowNode, {
					title: "Solar",
					value: wattsLabel(now.solarW),
					note: "Erzeugung",
					kind: "sun",
					color: SOLIX_PALETTE.solar
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "self-center text-lg text-muted",
					"aria-hidden": "true",
					children: "→"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlowNode, {
					title: "Haus",
					value: wattsLabel(now.homeW),
					note: "Verbrauch",
					kind: "house",
					color: SOLIX_PALETTE.home
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "self-center text-lg text-muted",
					"aria-hidden": "true",
					children: intoHouse ? "←" : "→"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlowNode, {
					title: "Netz",
					value: wattsLabel(now.gridW),
					note: gridName(now.gridW),
					kind: gridKind(now.gridW),
					color: gridColor(now.gridW)
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-baseline justify-between text-sm",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-muted",
				children: "Akku"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "tabular-nums",
				children: now.soc == null ? "–" : `${Math.round(now.soc)} %`
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-1 h-2.5 overflow-hidden rounded-full bg-ink/10",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "h-full rounded-full",
				style: {
					width: `${soc}%`,
					background: SOLIX_PALETTE.battery
				}
			})
		})] })]
	});
}
function BalanceChart({ now }) {
	const home = Math.max(0, now.homeW ?? 0);
	const solar = Math.max(0, now.solarW ?? 0);
	const cover = home <= 0 ? 0 : Math.min(100, Math.round(Math.min(solar, home) / home * 100));
	const grid = now.gridW ?? 0;
	const sentence = grid < -40 ? `${wattsLabel(grid)} gehen ins Netz` : grid > 40 ? `${wattsLabel(grid)} kommen aus dem Netz` : "Das Netz ist gerade ruhig";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "font-display text-5xl italic leading-none tabular-nums",
				children: [cover, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-2xl",
					children: " %"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted",
				children: "vom Hausverbrauch deckt die Sonne"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 flex h-3 overflow-hidden rounded-full bg-ink/10",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: {
					width: `${cover}%`,
					background: SOLIX_PALETTE.solar
				} }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: {
					width: `${100 - cover}%`,
					background: grid < -40 ? SOLIX_PALETTE.export : SOLIX_PALETTE.grid
				} })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-2 flex justify-between gap-3 text-sm text-muted",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Sonne ", wattsLabel(now.solarW)] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Haus ", wattsLabel(now.homeW)] })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 text-sm",
				children: [
					sentence,
					" · Akku ",
					now.soc == null ? "–" : `${Math.round(now.soc)} %`
				]
			})
		]
	});
}
function TilesChart({ now }) {
	const tiles = [
		{
			label: "Akku",
			value: now.soc == null ? "–" : `${Math.round(now.soc)} %`,
			color: SOLIX_PALETTE.battery,
			kind: "battery"
		},
		{
			label: "Solar",
			value: wattsLabel(now.solarW),
			color: SOLIX_PALETTE.solar,
			kind: "sun"
		},
		{
			label: "Haus",
			value: wattsLabel(now.homeW),
			color: SOLIX_PALETTE.home,
			kind: "house"
		},
		{
			label: gridName(now.gridW),
			value: wattsLabel(now.gridW),
			color: gridColor(now.gridW),
			kind: gridKind(now.gridW)
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "mt-3 grid grid-cols-2 gap-2",
		children: tiles.map((tile) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rounded-2xl bg-ink/5 px-3 py-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mark, {
					kind: tile.kind,
					color: tile.color
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted",
					children: tile.label
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 font-display text-3xl italic leading-none tabular-nums",
				children: tile.value
			})]
		}, tile.label))
	});
}
function ColumnsChart({ now }) {
	const items = [
		{
			key: "solar",
			label: "Solar",
			watts: now.solarW,
			color: SOLIX_PALETTE.solar
		},
		{
			key: "home",
			label: "Haus",
			watts: now.homeW,
			color: SOLIX_PALETTE.home
		},
		{
			key: "grid",
			label: gridName(now.gridW),
			watts: now.gridW,
			color: gridColor(now.gridW)
		}
	];
	const peak = Math.max(500, ...items.map((item) => Math.abs(item.watts ?? 0)));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-3 flex items-end gap-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex h-36 flex-1 items-end justify-around gap-2",
			children: items.map((item) => {
				const height = item.watts == null || item.watts === 0 ? 4 : Math.max(10, Math.round(Math.abs(item.watts) / peak * 100));
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex h-full min-w-0 flex-1 flex-col items-center justify-end",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-1 text-xs tabular-nums",
							children: wattsLabel(item.watts)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-full max-w-14 rounded-t-xl",
							style: {
								height: `${height}%`,
								background: item.color
							}
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mt-1 truncate text-xs text-muted",
							children: item.label
						})
					]
				}, item.key);
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RingMark, {
			soc: now.soc,
			size: "h-24 w-24"
		})]
	});
}
function StripChart({ now }) {
	const cells = [
		{
			label: "Akku",
			value: now.soc == null ? "–" : `${Math.round(now.soc)} %`,
			color: SOLIX_PALETTE.battery,
			kind: "battery"
		},
		{
			label: "Solar",
			value: wattsLabel(now.solarW),
			color: SOLIX_PALETTE.solar,
			kind: "sun"
		},
		{
			label: "Haus",
			value: wattsLabel(now.homeW),
			color: SOLIX_PALETTE.home,
			kind: "house"
		},
		{
			label: gridName(now.gridW),
			value: wattsLabel(now.gridW),
			color: gridColor(now.gridW),
			kind: gridKind(now.gridW)
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "mt-3 grid grid-cols-4 gap-2",
		children: cells.map((cell) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "min-w-0 text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex justify-center",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mark, {
						kind: cell.kind,
						color: cell.color
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 truncate text-xs text-muted",
					children: cell.label
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 truncate font-display text-2xl italic leading-none tabular-nums",
					children: cell.value
				})
			]
		}, cell.label))
	});
}
var SolixViz = (0, import_react.memo)(function SolixViz({ now, chart }) {
	let main = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RingChart, { now });
	if (chart === "dashboard") main = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DashboardChart, { now });
	else if (chart === "fluss") main = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlowChart, { now });
	else if (chart === "bilanz") main = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BalanceChart, { now });
	else if (chart === "kacheln") main = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TilesChart, { now });
	else if (chart === "saeulen") main = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ColumnsChart, { now });
	else if (chart === "zeile") main = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StripChart, { now });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [main, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SolixDetails, { now })] });
});
function amount(value, digits) {
	if (value == null) return "–";
	return value.toLocaleString("de-DE", {
		minimumFractionDigits: digits,
		maximumFractionDigits: digits
	});
}
function signedWatts(value) {
	if (value == null) return "–";
	if (value < 0) return `−${wattsLabel(value)}`;
	return wattsLabel(value);
}
function SolixDetails({ now }) {
	const strings = [
		now.pv1W,
		now.pv2W,
		now.pv3W,
		now.pv4W
	];
	const anyString = strings.some((value) => value != null);
	const hasBattery = now.batteryW != null || Boolean(now.batteryStatus);
	const hasTotals = now.totalKwh != null || now.savedEur != null;
	if (!anyString && !hasBattery && !hasTotals) return null;
	const peak = Math.max(1, ...strings.map((value) => Math.abs(value ?? 0)));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-4 grid gap-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid grid-cols-3 gap-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Figure, {
					label: "Speicher",
					value: signedWatts(now.batteryW),
					unit: now.batteryStatus ?? "Leistung",
					kind: "battery",
					color: SOLIX_PALETTE.battery
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Figure, {
					label: "Ertrag",
					value: amount(now.totalKwh, 0),
					unit: "kWh gesamt",
					kind: "zap",
					color: SOLIX_PALETTE.solar
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Figure, {
					label: "Ersparnis",
					value: amount(now.savedEur, 0),
					unit: "Euro",
					kind: "euro",
					color: SOLIX_PALETTE.euro
				})
			]
		}), anyString ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid grid-cols-4 gap-2",
			children: strings.map((value, index) => {
				const width = value == null || value === 0 ? 0 : Math.max(8, Math.round(Math.abs(value) / peak * 100));
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-2xl bg-ink/5 px-2 py-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-baseline justify-between gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-[11px] tracking-wide text-muted",
							children: ["PV", index + 1]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs tabular-nums",
							children: value == null ? "–" : wattsLabel(value)
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/10",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-full rounded-full",
							style: {
								width: `${width}%`,
								background: SOLIX_PALETTE.solar
							}
						})
					})]
				}, index);
			})
		}) : null]
	});
}
function Figure({ label, value, unit, kind, color }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-w-0 rounded-2xl bg-ink/5 px-3 py-2.5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mark, {
					kind,
					color,
					size: 15
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate text-[11px] tracking-wide text-muted uppercase",
					children: label
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 truncate font-display text-2xl italic leading-none tabular-nums",
				children: value
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 truncate text-xs text-muted",
				children: unit
			})
		]
	});
}
function svgBackdrop(stops) {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${stops[0]}"/><stop offset="55%" stop-color="${stops[1]}"/><stop offset="100%" stop-color="${stops[2]}"/></linearGradient></defs><rect width="1600" height="900" fill="url(#g)"/></svg>`;
	return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
var STOCK_THEMES = [
	{
		id: "wald",
		name: "Wald",
		shots: [svgBackdrop([
			"#172219",
			"#2c422c",
			"#506d48"
		])]
	},
	{
		id: "abend",
		name: "Abend",
		shots: [svgBackdrop([
			"#241712",
			"#623724",
			"#b4673d"
		])]
	},
	{
		id: "oliven",
		name: "Oliven",
		shots: [svgBackdrop([
			"#1f1f16",
			"#585633",
			"#9b8b42"
		])]
	},
	{
		id: "schiefer",
		name: "Schiefer",
		shots: [svgBackdrop([
			"#1d1f26",
			"#454249",
			"#8c6953"
		])]
	},
	{
		id: "kirsche",
		name: "Kirsche",
		shots: [svgBackdrop([
			"#24161a",
			"#5f2a38",
			"#9f4b5e"
		])]
	},
	{
		id: "schnee",
		name: "Schnee",
		shots: [svgBackdrop([
			"#cad5e0",
			"#8fa1b5",
			"#516278"
		])]
	}
];
function stockTheme(id) {
	return STOCK_THEMES.find((t) => t.id === id) ?? STOCK_THEMES[0];
}
function useNow(anchor, ms = 1e3) {
	const [now, setNow] = (0, import_react.useState)(() => new Date(anchor));
	(0, import_react.useEffect)(() => {
		setNow(/* @__PURE__ */ new Date());
		const id = window.setInterval(() => setNow(/* @__PURE__ */ new Date()), ms);
		return () => window.clearInterval(id);
	}, [ms]);
	return now;
}
function MonitorView({ herd, embedded, onRemote, anchor, locked }) {
	const snap = herd.snap;
	const now = useNow(anchor, 3e4);
	const night = useNight(snap?.board.prefs.theme ?? "auto", snap?.board.tz ?? "Europe/Berlin");
	const place = snap?.board.prefs.look?.photoPlace ?? "off";
	const ownPhoto = safePhoto(snap?.board.prefs.look?.photoUrl ?? "");
	const themeId = snap?.board.prefs.look?.slideTheme === "eigen" ? "eigen" : stockTheme(snap?.board.prefs.look?.slideTheme).id;
	const slide = useSlide((0, import_react.useMemo)(() => {
		if (place === "off") return [];
		if (themeId === "eigen") return ownPhoto ? [ownPhoto] : [];
		return stockTheme(themeId).shots;
	}, [
		place,
		themeId,
		ownPhoto
	]), snap?.board.prefs.look?.slideSeconds ?? 30);
	if (!snap) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: cn("shell min-h-full", night && "night") });
	const zone = zonedParts(snap.board.tz, now);
	const prefs = snap.board.prefs;
	const look = prefs.look;
	const tools = {
		...DEFAULT_TOOLS,
		...prefs.tools
	};
	const agenda = mergeAgenda([
		manualToLive(snap.events),
		herd.feed?.events ?? [],
		prefs.google ? herd.google?.events ?? [] : []
	], snap.board.tz, now, {
		days: look?.days ?? 2,
		allDay: look?.allDay !== false
	});
	const dateLabel = format(new Date(zone.year, zone.month - 1, zone.day), "EEEE, d. MMMM yyyy", { locale: de });
	const hour12 = look?.hour12 === true;
	const photo = place !== "off" && slide ? slide : look?.background === "photo" ? ownPhoto : "";
	const layout = normalizeMonitor(look?.monitor);
	const stageLayout = layout === "frei" ? "spalte" : layout;
	const slots = normalizeSlots(look?.slots);
	const chart = normalizeSolixChart(look?.solixChart);
	const sizeOf = (id) => `slot-${slots[id].size}`;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("stage", locked ? "fixed inset-0 z-10" : "relative min-h-dvh", embedded ? "h-full" : "lg:h-dvh", shellLook(look, night)),
		"data-layout": stageLayout,
		style: photo ? { backgroundImage: `linear-gradient(rgba(12,10,8,.42), rgba(12,10,8,.55)), url("${photo}")` } : void 0,
		children: [
			locked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SilkAwake, {}) : null,
			tools.clock ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: cn("zone zone-clock", sizeOf("clock")),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveClock, {
					tz: snap.board.tz,
					anchor,
					hour12,
					seconds: look?.seconds === true
				})
			}) : null,
			tools.date ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: cn("zone zone-date", sizeOf("date")),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "zone-tag",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarDays, { className: "size-4" }), " Datum"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "dak-date",
					suppressHydrationWarning: true,
					children: dateLabel
				})]
			}) : null,
			tools.weather ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: cn("zone zone-weather", sizeOf("weather")),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "zone-tag",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudSun, { className: "size-4" }), " Wetter"]
				}), herd.weather ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "dak-meta",
						children: [
							herd.weather.wind,
							" km/h · ",
							herd.weather.low,
							"°–",
							herd.weather.high,
							"°"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "dak-temp",
						children: [
							herd.weather.temp,
							"°",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WeatherMark, {
								code: herd.weather.code,
								className: "dak-mark"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "dak-meta",
						children: weatherLabel(herd.weather.code)
					})
				] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "dak-meta",
					children: snap.board.city
				})]
			}) : null,
			tools.solix ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: cn("zone zone-solix", sizeOf("solix")),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "zone-tag",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SunMedium, { className: "size-4" }), " Solix"]
				}), !herd.solix?.ok ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "flow-wait",
					children: herd.solix?.error ?? "Solix wird geladen"
				}) : chart === "fluss" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SolixFlow, { now: herd.solix }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SolixViz, {
					now: herd.solix,
					chart
				})]
			}) : null,
			tools.calendar ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: cn("zone zone-cal", sizeOf("calendar")),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "zone-tag",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarDays, { className: "size-4" }), " Kalender"]
				}), agenda.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "dak-empty",
					children: herd.feed?.error ?? "Keine Termine"
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DakAgenda, {
					events: agenda,
					timeZone: snap.board.tz,
					now,
					hour12
				})]
			}) : null
		]
	});
}
function LiveClock({ tz, anchor, hour12, seconds }) {
	const now = useNow(anchor, seconds ? 1e3 : 3e4);
	const zone = zonedParts(tz, now);
	let hour = zone.hour;
	let meridian = "";
	if (hour12) {
		meridian = hour >= 12 ? " nachm." : " vorm.";
		hour = hour % 12;
		if (hour === 0) hour = 12;
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
		className: "clock-face dak-time",
		suppressHydrationWarning: true,
		children: [
			pad2(hour),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: ":" }),
			pad2(zone.minute),
			seconds ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "dak-sec",
				children: pad2(zone.second)
			}) : null,
			meridian ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "dak-sec",
				children: meridian
			}) : null
		]
	});
}
function powerText(value) {
	if (value == null) return "–";
	const abs = Math.abs(value);
	if (abs >= 1e3) return `${(abs / 1e3).toFixed(1).replace(".", ",")} kW`;
	return `${Math.round(abs)} W`;
}
function SolixFlow({ now }) {
	if (!now?.ok) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "flow-wait",
		children: now?.error ?? "Solix wird geladen"
	});
	const gridOut = (now.gridW ?? 0) < -40;
	const strings = [
		now.pv1W,
		now.pv2W,
		now.pv3W,
		now.pv4W
	].flatMap((value, index) => value == null ? [] : [`PV${index + 1} ${powerText(value)}`]);
	const extra = [now.totalKwh == null ? "" : `${Math.round(now.totalKwh)} kWh`, now.savedEur == null ? "" : `${Math.round(now.savedEur)} €`].filter(Boolean);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flow",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flow-top",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Solarbetrieb" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: powerText(now.solarW) })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flow-end",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Hauslast" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: powerText(now.homeW) })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlowHouse, {
				battery: now.batteryW ?? 0,
				solar: now.solarW ?? 0,
				home: now.homeW ?? 0,
				grid: now.gridW ?? 0
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flow-top",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Solarbank" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("b", { children: [
					now.soc == null ? "–" : `${Math.round(now.soc)} %`,
					" · ",
					powerText(now.batteryW)
				] })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flow-end",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: gridOut ? "Einspeisung" : "Aus Netz" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: powerText(now.gridW) })]
				})]
			}),
			strings.length || extra.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "flow-extra",
				children: [...strings, ...extra].join(" · ")
			}) : null
		]
	});
}
function FlowHouse({ solar, home, battery, grid }) {
	const on = (value) => Math.abs(value) > 30;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		className: "flow-house",
		viewBox: "0 0 640 250",
		role: "img",
		"aria-label": "Energiefluss",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
				cx: "320",
				cy: "228",
				rx: "250",
				ry: "16",
				fill: "rgba(255,255,255,.28)"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M468 132 H600 V214 H468 Z",
				fill: "#dfe7f0"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M478 148 H590 V206 H478 Z",
				fill: "#c9d4e2"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M78 132 H468 V220 H78 Z",
				fill: "#f7fafc"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M78 156 H468 M78 180 H468 M78 204 H468",
				stroke: "#e4ebf2",
				strokeWidth: "2"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M58 134 L268 58 L468 134 Z",
				fill: "#2a3340"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M468 134 L548 96 L610 134 Z",
				fill: "#2a3340"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
				fill: "#141a22",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
						x: "118",
						y: "86",
						width: "34",
						height: "18",
						transform: "rotate(-16 135 95)"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
						x: "162",
						y: "74",
						width: "34",
						height: "18",
						transform: "rotate(-16 179 83)"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
						x: "206",
						y: "62",
						width: "34",
						height: "18",
						transform: "rotate(-16 223 71)"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
						x: "500",
						y: "104",
						width: "28",
						height: "14",
						transform: "rotate(16 514 111)"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M300 108 L352 84 L404 108 V134 H300 Z",
				fill: "#f7fafc"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "338",
				y: "104",
				width: "22",
				height: "22",
				rx: "2",
				fill: "#ffe3a8"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "108",
				y: "158",
				width: "42",
				height: "48",
				rx: "2",
				fill: "#ffe3a8"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "164",
				y: "158",
				width: "28",
				height: "48",
				rx: "2",
				fill: "#ffe7c2"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "390",
				y: "156",
				width: "34",
				height: "52",
				rx: "2",
				fill: "#d7e4f4"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "286",
				y: "196",
				width: "40",
				height: "20",
				rx: "3",
				fill: "#1c2430"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "288",
				y: "212",
				width: "36",
				height: "4",
				fill: "#d7a15a"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
				className: on(solar) ? "flow-live" : "",
				x1: "210",
				y1: "92",
				x2: "210",
				y2: "168",
				stroke: "#f2c14e",
				strokeWidth: "3"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
				className: on(home) ? "flow-live" : "",
				x1: "470",
				y1: "110",
				x2: "470",
				y2: "168",
				stroke: "#7eb6ff",
				strokeWidth: "3"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
				className: on(battery) ? "flow-live" : "",
				x1: "306",
				y1: "168",
				x2: "306",
				y2: "196",
				stroke: "#7ddec8",
				strokeWidth: "3"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
				className: on(grid) ? "flow-live" : "",
				x1: "520",
				y1: "190",
				x2: "580",
				y2: "214",
				stroke: "#9db7d8",
				strokeWidth: "3"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "262",
				y: "146",
				width: "72",
				height: "26",
				rx: "13",
				fill: "#243041"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
				x: "298",
				y: "164",
				textAnchor: "middle",
				fill: "#fff",
				fontSize: "14",
				fontFamily: "sans-serif",
				children: powerText(battery)
			})
		]
	});
}
function DakAgenda({ events, timeZone, now, hour12 }) {
	const today = zonedParts(timeZone, now).ymd;
	const tomorrow = addDaysYmd(today, 1);
	const groups = /* @__PURE__ */ new Map();
	for (const event of events) {
		if (!isUpcoming(event, timeZone, now)) continue;
		const key = eventYmd(event, timeZone) || today;
		if (key < today) continue;
		const list = groups.get(key) ?? [];
		list.push(event);
		groups.set(key, list);
	}
	const upcoming = [...groups.values()].flat().sort((a, b) => eventSortKey(a, timeZone) - eventSortKey(b, timeZone) || a.title.localeCompare(b.title));
	const nextKey = upcoming.find((event) => {
		if (event.allDay || /^\d{4}-\d{2}-\d{2}$/.test(event.start)) return false;
		const start = new Date(event.start);
		return !Number.isNaN(start.getTime()) && start.getTime() >= now.getTime();
	}) ?? upcoming[0];
	if (groups.size === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "dak-empty",
		children: "Keine kommenden Termine"
	});
	let lastMonth = "";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([ymd, items]) => {
		const date = new Date(Number(ymd.slice(0, 4)), Number(ymd.slice(5, 7)) - 1, Number(ymd.slice(8, 10)));
		const month = format(date, "LLLL yyyy", { locale: de });
		const showMonth = month !== lastMonth;
		lastMonth = month;
		const day = Number(ymd.slice(8, 10));
		const name = ymd === today ? "Heute" : ymd === tomorrow ? "Morgen" : format(date, "EEEE", { locale: de });
		const monthShort = format(date, "MMM", { locale: de });
		const ordered = [...items].sort((a, b) => eventSortKey(a, timeZone) - eventSortKey(b, timeZone) || a.title.localeCompare(b.title));
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
			showMonth ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "dak-month",
				children: month
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
				className: "dak-day",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: day }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [name, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { children: monthShort })] })]
			}),
			ordered.map((event) => {
				const allDay = event.allDay || /^\d{4}-\d{2}-\d{2}$/.test(event.start);
				const next = nextKey && event.id === nextKey.id && event.source === nextKey.source;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: cn("dak-row", next && "dak-next"),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "dak-pill",
							children: allDay ? "Ganztägig" : clockOf(event, timeZone, hour12)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "min-w-0 flex-1 truncate",
							children: event.title
						}),
						next ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "dak-next-badge",
							children: "Nächster"
						}) : null
					]
				}, `${event.source}-${event.id}`);
			})
		] }, ymd);
	}) });
}
function useSlide(urls, seconds) {
	const [index, setIndex] = (0, import_react.useState)(0);
	(0, import_react.useEffect)(() => {
		setIndex(0);
	}, [urls]);
	(0, import_react.useEffect)(() => {
		if (urls.length < 2) return;
		const id = window.setInterval(() => setIndex((value) => (value + 1) % urls.length), Math.max(10, seconds) * 1e3);
		return () => window.clearInterval(id);
	}, [urls, seconds]);
	return urls[index] ?? "";
}
function safePhoto(raw) {
	try {
		const url = new URL(raw.trim());
		if (url.protocol !== "https:" || url.username || url.password) return "";
		const normalized = url.toString();
		if (/["'()\\<>\s]/.test(normalized)) return "";
		return normalized;
	} catch {
		return "";
	}
}
function clockOf(event, timeZone, hour12) {
	if (event.allDay || /^\d{4}-\d{2}-\d{2}$/.test(event.start)) return "Tag";
	const date = new Date(event.start);
	if (Number.isNaN(date.getTime())) return "";
	const parts = zonedParts(timeZone, date);
	let hour = parts.hour;
	let suffix = "";
	if (hour12) {
		suffix = hour >= 12 ? " n." : " v.";
		hour = hour % 12 || 12;
	}
	return `${pad2(hour)}:${pad2(parts.minute)}${suffix}`;
}
export { STOCK_THEMES as a, fetchCities as c, normalizeSolixChart as d, shellLook as f, SOLIX_CHARTS as i, normalizeMonitor as l, useNight as m, MONITOR_LAYOUTS as n, SolixViz as o, useHerd as p, MonitorView as r, cn as s, BLOCKS as t, normalizeSlots as u };
