import { r as __exportAll } from "../_runtime.mjs";
import { t as __exportAll$1 } from "./rolldown-runtime-D3KUYPsf.mjs";
// node_modules/.nitro/vite/services/ssr/assets/look-BA4VzqI4.js
var look_BA4VzqI4_exports = /* @__PURE__ */ __exportAll({ a: () => look_exports });
var look_exports = /* @__PURE__ */ __exportAll$1({
	normalizeMonitor: () => normalizeMonitor,
	normalizeSlots: () => normalizeSlots,
	normalizeSolixChart: () => normalizeSolixChart,
	normalizeVariation: () => normalizeVariation
});
var DESIGN_VARIATIONS = [
	{
		id: "editorial",
		name: "Editorial",
		tagline: "Elfenbein, klare Linien & Cormorant-Serife",
		swatches: [
			"#fdfcf9",
			"#f8f7f4",
			"#b83728"
		],
		dark: false
	},
	{
		id: "firetv",
		name: "Fire TV Dunkel",
		tagline: "Dunkler TV-Schiefer & warmes Bernstein",
		swatches: [
			"#121418",
			"#171a1f",
			"#e7a15a"
		],
		dark: true
	},
	{
		id: "pergament",
		name: "Küche Warm",
		tagline: "Warmes Leinen, Fraunces & Terrakotta",
		swatches: [
			"#ebe3d6",
			"#fcf8f2",
			"#c25128"
		],
		dark: false
	},
	{
		id: "nordic",
		name: "Nordisch Klar",
		tagline: "Kühles Schneeweiß, Schiefergrau & Kobalt",
		swatches: [
			"#f4f6f8",
			"#e9eef3",
			"#1d4ed8"
		],
		dark: false
	},
	{
		id: "botanik",
		name: "Salbei & Moos",
		tagline: "Tiefes Tannengrün & sanftes Salbei",
		swatches: [
			"#111c17",
			"#182720",
			"#84cc96"
		],
		dark: true
	}
];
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
var VALID_VARIATIONS = new Set(DESIGN_VARIATIONS.map((v) => v.id));
var VALID_LAYOUTS = new Set(MONITOR_LAYOUTS.map((l) => l.id));
var VALID_CHARTS = new Set(SOLIX_CHARTS.map((c) => c.id));
var VALID_SIZES = /* @__PURE__ */ new Set([
	"xs",
	"s",
	"m",
	"l"
]);
function normalizeVariation(value) {
	if (value && VALID_VARIATIONS.has(value)) return value;
	return "editorial";
}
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
	return [night ? "night" : "", `variation-${normalizeVariation(look?.surface)}`].filter(Boolean).join(" ");
}
export { look_BA4VzqI4_exports as a, normalizeSolixChart as c, SOLIX_CHARTS as i, normalizeVariation as l, DESIGN_VARIATIONS as n, normalizeMonitor as o, MONITOR_LAYOUTS as r, normalizeSlots as s, BLOCKS as t, shellLook as u };
