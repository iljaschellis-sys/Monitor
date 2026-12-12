import { o as __toESM } from "../_runtime.mjs";
import { t as createServerFn } from "./ssr.mjs";
import { t as createSsrRpc } from "./createSsrRpc-D4VqnxQU.mjs";
import { C as safeDoorbellStreamUrl, S as safeDoorbellImageUrl, T as zonedParts, _ as normalizeIncomingDoorbell, a as DEFAULT_PREFS, b as parseSolixPayload, c as addDaysYmd, d as eventYmd, f as isUpcoming, g as normalizeDoorbellStreamName, h as normalizeDoorbellBridgeUrl, l as buildDoorbellBridgeMedia, m as mergeAgenda, o as DEFAULT_SOLIX_URL, p as manualToLive, r as DEFAULT_DOORBELL_BRIDGE_URL$1, s as DEFAULT_TOOLS, t as APK_RELEASE_URL, u as eventSortKey, v as normalizeSolixUrl, w as weatherLabel, x as safeDoorbellEmbedUrl, y as pad2 } from "./solix-D53wDJYY.mjs";
import { a as number, c as union, i as literal, n as array, o as object, r as boolean, s as string, t as _enum } from "../_libs/zod.mjs";
import { n as parseIcsEvents, t as normalizeIcsUrl } from "./ics-sBpJ7XIQ.mjs";
import { c as normalizeSolixChart, l as normalizeVariation, o as normalizeMonitor, s as normalizeSlots } from "./look-BA4VzqI4.mjs";
import { n as stockTheme } from "./stock-CJui9mDw.mjs";
import { a as require_react, i as require_jsx_runtime, r as useQueryClient, t as useQuery } from "../_libs/react+tanstack__react-query.mjs";
import { A as BatteryMedium, C as CloudDrizzle, D as Camera, M as ArrowDownToLine, O as CalendarDays, S as CloudFog, _ as Cloud, a as Video, b as CloudRain, c as Sun, g as Euro, h as House, i as Volume2, j as ArrowUpFromLine, k as BellRing, l as SunMedium, n as X, p as RefreshCw, r as VolumeX, t as Zap, v as CloudSun, w as Clock3, x as CloudLightning, y as CloudSnow } from "../_libs/lucide-react.mjs";
import { t as Hls } from "../_libs/hls.js.mjs";
import { n as format, t as de } from "../_libs/date-fns.mjs";
import { t as clsx } from "../_libs/clsx.mjs";
import { t as twMerge } from "../_libs/tailwind-merge.mjs";
// node_modules/.nitro/vite/services/ssr/assets/use-herd-D2h_B8ah.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
function clamp(value, min, max) {
	return Math.max(min, Math.min(max, value));
}
function computeDisplayFit(width, height, options) {
	if (options?.embedded) return {
		format: "wide",
		scale: 1,
		basePx: 16,
		width: 1280,
		height: 720
	};
	const w = Number.isFinite(width) && width > 0 ? width : 1280;
	const h = Number.isFinite(height) && height > 0 ? height : 720;
	const ratio = w / h;
	let format;
	let scale;
	if (w <= 640 && !(ratio >= 1.35 && h <= 460)) {
		format = "mobile";
		scale = clamp(w / 400, .85, 1.05);
	} else if (ratio < .98) {
		format = "portrait";
		scale = clamp(Math.min(w / 720, h / 1280), .72, 1.85);
	} else {
		if (ratio < 1.48) format = "compact";
		else if (ratio >= 2.15) format = "ultrawide";
		else format = "wide";
		scale = clamp(Math.min(w / 1280, h / 720), .58, 2.2);
	}
	const roundedScale = Math.round(scale * 1e3) / 1e3;
	const basePx = Math.round(16 * roundedScale * 100) / 100;
	return {
		format,
		scale: roundedScale,
		basePx,
		width: Math.round(w),
		height: Math.round(h)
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
function Mark({ kind, color }) {
	const Icon = ICONS[kind];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "grid h-[1.5em] w-[1.5em] shrink-0 place-items-center rounded-[0.45em]",
		style: {
			background: `${color}22`,
			color
		},
		"aria-hidden": "true",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
			className: "h-[0.85em] w-[0.85em]",
			strokeWidth: 2.2
		})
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
		className: "mt-[0.22em] h-[0.375em] overflow-hidden rounded-full bg-ink/10",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "h-full rounded-full",
			style: {
				width: `${width}%`,
				background: color
			}
		})
	});
}
function RingMark({ soc, size = "h-[5em] w-[5em]" }) {
	const clamped = soc == null ? null : Math.max(0, Math.min(100, soc));
	const radius = 36;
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
				strokeWidth: "8"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx: "50",
				cy: "50",
				r: radius,
				fill: "none",
				stroke: SOLIX_PALETTE.battery,
				strokeWidth: "8",
				strokeLinecap: "round",
				strokeDasharray: `${filled} ${turn - filled}`,
				transform: "rotate(-90 50 50)"
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "text-center leading-none",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-display text-[1.45em] font-semibold leading-none tabular-nums",
				children: clamped == null ? "–" : `${Math.round(clamped)}%`
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-[0.2em] text-[0.625em] tracking-wider text-muted uppercase",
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
		className: "flex items-center gap-[0.85em]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RingMark, { soc: now.soc }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex min-w-0 flex-1 flex-col gap-[0.375em]",
			children: rows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-[0.5em]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mark, {
					kind: row.kind,
					color: row.color
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 flex-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-baseline justify-between gap-[0.5em] text-[0.75em]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-muted",
							children: row.label
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold tabular-nums",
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
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid grid-cols-2 gap-[0.375em] sm:grid-cols-4",
		children: tiles.map((tile) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rounded-[calc(var(--ed-radius)*0.75)] bg-ink/[0.04] px-[0.625em] py-[0.5em]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-[0.375em]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mark, {
					kind: tile.kind,
					color: tile.color
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate text-[0.6875em] text-muted",
					children: tile.label
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-[0.25em] font-display text-[1.45em] font-semibold leading-none tabular-nums",
				children: tile.value
			})]
		}, tile.key))
	});
}
function FlowNode({ title, value, kind, color }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-w-0 flex-1 rounded-[calc(var(--ed-radius)*0.75)] bg-ink/[0.04] px-[0.5em] py-[0.5em] text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex justify-center",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mark, {
					kind,
					color
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-[0.35em] text-[0.6875em] text-muted",
				children: title
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-[0.12em] truncate font-display text-[1.25em] font-semibold leading-none tabular-nums",
				children: value
			})
		]
	});
}
function FlowChart({ now }) {
	const intoHouse = (now.gridW ?? 0) >= -40;
	const soc = now.soc == null ? 0 : Math.max(0, Math.min(100, now.soc));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-[0.5em]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-stretch gap-[0.25em]",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlowNode, {
					title: "Solar",
					value: wattsLabel(now.solarW),
					kind: "sun",
					color: SOLIX_PALETTE.solar
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "self-center text-[0.875em] text-muted",
					"aria-hidden": "true",
					children: "→"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlowNode, {
					title: "Haus",
					value: wattsLabel(now.homeW),
					kind: "house",
					color: SOLIX_PALETTE.home
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "self-center text-[0.875em] text-muted",
					"aria-hidden": "true",
					children: intoHouse ? "←" : "→"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlowNode, {
					title: gridName(now.gridW),
					value: wattsLabel(now.gridW),
					kind: gridKind(now.gridW),
					color: gridColor(now.gridW)
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-baseline justify-between text-[0.75em]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-muted",
				children: "Akku"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-semibold tabular-nums",
				children: now.soc == null ? "–" : `${Math.round(now.soc)} %`
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-[0.25em] h-[0.375em] overflow-hidden rounded-full bg-ink/10",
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
	const sentence = grid < -40 ? `${wattsLabel(grid)} Einspeisung` : grid > 40 ? `${wattsLabel(grid)} aus Netz` : "Netz ausgeglichen";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-baseline justify-between gap-[0.75em]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "font-display text-[2.2em] font-semibold leading-none tabular-nums",
				children: [cover, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-[0.56em]",
					children: " %"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-[0.75em] text-muted",
				children: ["Solar deckt Hauslast · Akku ", now.soc == null ? "–" : `${Math.round(now.soc)} %`]
			})]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-[0.5em] flex h-[0.5em] overflow-hidden rounded-full bg-ink/10",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: {
				width: `${cover}%`,
				background: SOLIX_PALETTE.solar
			} }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: {
				width: `${100 - cover}%`,
				background: grid < -40 ? SOLIX_PALETTE.export : SOLIX_PALETTE.grid
			} })]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-[0.375em] flex justify-between gap-[0.5em] text-[0.75em] text-muted tabular-nums",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Sonne ", wattsLabel(now.solarW)] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Haus ", wattsLabel(now.homeW)] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: sentence })
			]
		})
	] });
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
		className: "grid grid-cols-2 gap-[0.375em]",
		children: tiles.map((tile) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rounded-[calc(var(--ed-radius)*0.75)] bg-ink/[0.04] px-[0.625em] py-[0.5em]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-[0.375em]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mark, {
					kind: tile.kind,
					color: tile.color
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate text-[0.6875em] text-muted",
					children: tile.label
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-[0.25em] font-display text-[1.45em] font-semibold leading-none tabular-nums",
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
		className: "flex items-end gap-[0.75em]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex h-[5.75em] flex-1 items-end justify-around gap-[0.5em]",
			children: items.map((item) => {
				const height = item.watts == null || item.watts === 0 ? 6 : Math.max(10, Math.round(Math.abs(item.watts) / peak * 100));
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex h-full min-w-0 flex-1 flex-col items-center justify-end",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-[0.3em] text-[0.6875em] font-medium tabular-nums",
							children: wattsLabel(item.watts)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-full max-w-[2.75em] rounded-t-[0.35em]",
							style: {
								height: `${height}%`,
								background: item.color
							}
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mt-[0.3em] truncate text-[0.6875em] text-muted",
							children: item.label
						})
					]
				}, item.key);
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RingMark, {
			soc: now.soc,
			size: "h-[5em] w-[5em]"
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
		className: "grid grid-cols-4 gap-[0.5em]",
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
					className: "mt-[0.35em] truncate text-[0.6875em] text-muted",
					children: cell.label
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-[0.12em] truncate font-display text-[1.25em] font-semibold leading-none tabular-nums",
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
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "text-[1em]",
		children: [main, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SolixDetails, { now })]
	});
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
		className: "mt-[0.625em] border-t border-line pt-[0.5em]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid grid-cols-3 gap-[0.5em] tabular-nums",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block truncate text-[0.625em] tracking-wider text-muted uppercase",
						children: "Speicher"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block text-[0.75em] font-semibold",
						children: signedWatts(now.batteryW)
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block truncate text-[0.625em] tracking-wider text-muted uppercase",
						children: "Ertrag"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "block text-[0.75em] font-semibold",
						children: [amount(now.totalKwh, 0), " kWh"]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 text-right",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block truncate text-[0.625em] tracking-wider text-muted uppercase",
						children: "Ersparnis"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "block text-[0.75em] font-semibold",
						children: [amount(now.savedEur, 0), " €"]
					})]
				})
			]
		}), anyString ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-[0.5em] grid grid-cols-4 gap-[0.5em]",
			children: strings.map((value, index) => {
				const width = value == null || value === 0 ? 0 : Math.max(8, Math.round(Math.abs(value) / peak * 100));
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-baseline justify-between gap-[0.25em] text-[0.6875em] tabular-nums",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-muted",
							children: ["PV", index + 1]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: value == null ? "–" : wattsLabel(value) })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-[0.18em] h-[0.25em] overflow-hidden rounded-full bg-ink/10",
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
function useNow(anchor, ms = 1e3) {
	const [now, setNow] = (0, import_react.useState)(() => new Date(anchor));
	(0, import_react.useEffect)(() => {
		setNow(/* @__PURE__ */ new Date());
		const id = window.setInterval(() => setNow(/* @__PURE__ */ new Date()), ms);
		return () => window.clearInterval(id);
	}, [ms]);
	return now;
}
function useStageFit(ref, embedded) {
	const [fit, setFit] = (0, import_react.useState)(() => computeDisplayFit(1280, 720, { embedded }));
	(0, import_react.useEffect)(() => {
		if (embedded) {
			setFit(computeDisplayFit(1280, 720, { embedded: true }));
			return;
		}
		const update = () => {
			const el = ref.current;
			const next = computeDisplayFit(el && el.clientWidth > 0 ? el.clientWidth : window.innerWidth, window.innerHeight > 0 ? window.innerHeight : el?.clientHeight || 720);
			setFit((prev) => prev.format === next.format && prev.basePx === next.basePx && prev.width === next.width && prev.height === next.height ? prev : next);
		};
		update();
		window.addEventListener("resize", update);
		window.addEventListener("orientationchange", update);
		window.visualViewport?.addEventListener("resize", update);
		let ro = null;
		if (typeof ResizeObserver !== "undefined" && ref.current) {
			ro = new ResizeObserver(update);
			ro.observe(ref.current);
		}
		return () => {
			window.removeEventListener("resize", update);
			window.removeEventListener("orientationchange", update);
			window.visualViewport?.removeEventListener("resize", update);
			ro?.disconnect();
		};
	}, [ref, embedded]);
	return fit;
}
function MonitorView({ herd, embedded, anchor, locked }) {
	const stageRef = (0, import_react.useRef)(null);
	const fit = useStageFit(stageRef, embedded);
	const snap = herd.snap;
	const board = snap?.board;
	const prefs = board?.prefs ?? DEFAULT_PREFS;
	const look = prefs?.look ?? DEFAULT_PREFS.look;
	const tz = board?.tz ?? "Europe/Berlin";
	const now = useNow(anchor, 3e4);
	const place = look?.photoPlace ?? "off";
	const ownPhoto = safePhoto(look?.photoUrl ?? "");
	const themeId = look?.slideTheme === "eigen" ? "eigen" : stockTheme(look?.slideTheme).id;
	const slide = useSlide((0, import_react.useMemo)(() => {
		if (place === "off") return [];
		if (themeId === "eigen") return ownPhoto ? [ownPhoto] : [];
		return stockTheme(themeId).shots;
	}, [
		place,
		themeId,
		ownPhoto
	]), look?.slideSeconds ?? 30);
	if (!board) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref: stageRef,
		className: "ed-stage min-h-full",
		"data-format": fit.format,
		style: {
			["--ed-scale"]: String(fit.scale),
			["--ed-base"]: `${fit.basePx}px`,
			fontSize: `${fit.basePx}px`
		}
	});
	const zone = zonedParts(tz, now);
	const tools = {
		...DEFAULT_TOOLS,
		...prefs?.tools
	};
	const days = look?.days ?? 2;
	const agenda = mergeAgenda([
		manualToLive(snap?.events ?? []),
		herd.feed?.events ?? [],
		prefs?.google ? herd.google?.events ?? [] : []
	], tz, now, {
		days,
		allDay: look?.allDay !== false
	});
	const dateLabel = format(new Date(zone.year, zone.month - 1, zone.day), "EEEE, d. MMMM yyyy", { locale: de });
	const hour12 = look?.hour12 === true;
	const showSeconds = look?.seconds !== false;
	const photo = place !== "off" && slide ? slide : look?.background === "photo" ? ownPhoto : "";
	const layout = normalizeMonitor(look?.monitor);
	const stageLayout = layout === "frei" ? "spalte" : layout;
	const trioBlock = look?.trioBlock === true;
	const variation = normalizeVariation(look?.surface);
	const slots = normalizeSlots(look?.slots);
	const chart = normalizeSolixChart(look?.solixChart);
	const sizeOf = (id) => `slot-${slots[id].size}`;
	const isDarkOverride = prefs?.theme === "dark" || Boolean(photo);
	const solixEmptyText = prefs?.solix?.jsonUrl?.trim() ? "Solix wird geladen..." : "Keine Solix-Adresse hinterlegt";
	const stageClass = cn("ed-stage", locked ? "fixed inset-0 z-10 overflow-hidden ed-tv-safe" : embedded ? "ed-stage-embedded h-full w-full overflow-hidden" : fit.format === "mobile" ? "relative min-h-dvh w-full overflow-y-auto" : "relative h-dvh w-full overflow-hidden", isDarkOverride && "ed-dark", Boolean(photo) && "ed-has-photo");
	const stageStyle = {
		["--ed-scale"]: String(fit.scale),
		["--ed-base"]: `${fit.basePx}px`,
		fontSize: `${fit.basePx}px`,
		...photo ? { backgroundImage: `linear-gradient(180deg, rgba(22,20,18,.52), rgba(22,20,18,.44) 45%, rgba(22,20,18,.68)), url("${photo}")` } : {}
	};
	if (trioBlock) {
		const showTrioHeader = tools.clock || tools.date || tools.weather;
		const singleBody = !(tools.calendar && tools.solix);
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			ref: stageRef,
			className: stageClass,
			"data-variation": variation,
			"data-format": fit.format,
			style: stageStyle,
			children: [
				locked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SilkAwake, {}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ed-trio-stage",
					children: [showTrioHeader ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
						className: "ed-trio-block",
						children: [
							tools.clock ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: cn("ed-trio-item ed-trio-clock", sizeOf("clock")),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveClock, {
									tz,
									anchor,
									hour12,
									seconds: showSeconds
								})
							}) : null,
							tools.date ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: cn("ed-trio-item ed-trio-date", sizeOf("date")),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
									className: "ed-hero-date",
									suppressHydrationWarning: true,
									children: dateLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "ed-meta-label",
									children: [board.city || "Küche", " · Küchenmonitor"]
								})]
							}) : null,
							tools.weather ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: cn("ed-trio-item ed-trio-weather", sizeOf("weather")),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditorialWeather, {
									weather: herd.weather,
									city: board.city,
									compact: true
								})
							}) : null
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: cn("ed-trio-body", singleBody && "ed-trio-single"),
						children: [tools.calendar ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: cn("ed-zone ed-zone-cal", sizeOf("calendar")),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "ed-meta-label",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarDays, { className: "h-[1.05em] w-[1.05em] shrink-0" }), "Kommende Termine"]
							}), agenda.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "ed-loading-state",
								children: herd.feed?.error ?? "Keine kommenden Termine"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditorialAgenda, {
								events: agenda,
								timeZone: tz,
								now,
								hour12,
								wide: true,
								formatName: fit.format,
								stageWidth: fit.width
							})]
						}) : null, tools.solix ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: cn("ed-zone ed-zone-solix", sizeOf("solix")),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "ed-meta-label",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SunMedium, { className: "h-[1.05em] w-[1.05em] shrink-0" }), "Energie · Solix"]
							}), !herd.solix?.ok ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "ed-loading-state",
								children: herd.solix?.error ?? solixEmptyText
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "ed-solix-card",
								children: chart === "fluss" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SolixFlow, { now: herd.solix }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SolixViz, {
									now: herd.solix,
									chart
								})
							})]
						}) : null]
					})]
				}),
				tools.doorbell !== false && herd.doorbell ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DoorbellOverlay, {
					event: herd.doorbell,
					tz,
					onDismiss: herd.dismissDoorbell,
					embedded
				}) : null
			]
		});
	}
	if (stageLayout === "spalte") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref: stageRef,
		className: stageClass,
		"data-variation": variation,
		"data-format": fit.format,
		style: stageStyle,
		children: [
			locked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SilkAwake, {}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "ed-split",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
					className: "ed-hero",
					style: photo ? { background: "transparent" } : void 0,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "ed-hero-head",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "ed-meta-label",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock3, { className: "h-[1.05em] w-[1.05em] shrink-0" }),
									board.city || "Küche",
									" · Küchenmonitor"
								]
							}),
							tools.clock ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: cn("ed-hero-time-wrap", sizeOf("clock")),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveClock, {
									tz,
									anchor,
									hour12,
									seconds: showSeconds
								})
							}) : null,
							tools.date ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: sizeOf("date"),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
									className: "ed-hero-date",
									suppressHydrationWarning: true,
									children: dateLabel
								})
							}) : null
						]
					}), tools.weather ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: cn("ed-hero-weather", sizeOf("weather")),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "ed-meta-label",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudSun, { className: "h-[1.05em] w-[1.05em] shrink-0" }), "Wetter"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditorialWeather, {
							weather: herd.weather,
							city: board.city
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
					className: "ed-sidebar",
					style: photo ? {
						background: "rgba(22, 20, 18, 0.84)",
						backdropFilter: "blur(14px)"
					} : void 0,
					children: [tools.calendar ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: cn("ed-sidebar-block ed-sidebar-cal", sizeOf("calendar")),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "ed-meta-label",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarDays, { className: "h-[1.05em] w-[1.05em] shrink-0" }), "Kommende Termine"]
						}), agenda.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "ed-loading-state",
							children: herd.feed?.error ?? "Keine kommenden Termine"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditorialAgenda, {
							events: agenda,
							timeZone: tz,
							now,
							hour12,
							wide: true,
							formatName: fit.format,
							stageWidth: fit.width
						})]
					}) : null, tools.solix ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: cn("ed-sidebar-block ed-sidebar-solix", sizeOf("solix")),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "ed-meta-label",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SunMedium, { className: "h-[1.05em] w-[1.05em] shrink-0" }), "Energie · Solix"]
						}), !herd.solix?.ok ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "ed-loading-state",
							children: herd.solix?.error ?? solixEmptyText
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "ed-solix-card",
							children: chart === "fluss" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SolixFlow, { now: herd.solix }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SolixViz, {
								now: herd.solix,
								chart
							})
						})]
					}) : null]
				})]
			}),
			tools.doorbell !== false && herd.doorbell ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DoorbellOverlay, {
				event: herd.doorbell,
				tz,
				onDismiss: herd.dismissDoorbell,
				embedded
			}) : null
		]
	});
	const wideCal = [
		"leiste",
		"buehne",
		"woche",
		"notiz",
		"rahmen"
	].includes(stageLayout);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref: stageRef,
		className: stageClass,
		"data-variation": variation,
		"data-format": fit.format,
		style: stageStyle,
		children: [
			locked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SilkAwake, {}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "ed-grid",
				"data-layout": stageLayout,
				children: [
					tools.clock ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: cn("ed-zone ed-zone-clock", sizeOf("clock")),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "ed-meta-label",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock3, { className: "h-[1.05em] w-[1.05em] shrink-0" }), "Uhrzeit"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveClock, {
							tz,
							anchor,
							hour12,
							seconds: showSeconds
						})]
					}) : null,
					tools.date ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: cn("ed-zone ed-zone-date", sizeOf("date")),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "ed-meta-label",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarDays, { className: "h-[1.05em] w-[1.05em] shrink-0" }), "Datum"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "ed-hero-date",
							suppressHydrationWarning: true,
							children: dateLabel
						})]
					}) : null,
					tools.weather ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: cn("ed-zone ed-zone-weather", sizeOf("weather")),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "ed-meta-label",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudSun, { className: "h-[1.05em] w-[1.05em] shrink-0" }), "Wetter"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditorialWeather, {
							weather: herd.weather,
							city: board.city
						})]
					}) : null,
					tools.solix ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: cn("ed-zone ed-zone-solix", sizeOf("solix")),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "ed-meta-label",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SunMedium, { className: "h-[1.05em] w-[1.05em] shrink-0" }), "Solix"]
						}), !herd.solix?.ok ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "ed-loading-state",
							children: herd.solix?.error ?? solixEmptyText
						}) : chart === "fluss" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SolixFlow, { now: herd.solix }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SolixViz, {
							now: herd.solix,
							chart
						})]
					}) : null,
					tools.calendar ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: cn("ed-zone ed-zone-cal", sizeOf("calendar")),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "ed-meta-label",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarDays, { className: "h-[1.05em] w-[1.05em] shrink-0" }), "Kalender"]
						}), agenda.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "ed-loading-state",
							children: herd.feed?.error ?? "Keine kommenden Termine"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditorialAgenda, {
							events: agenda,
							timeZone: tz,
							now,
							hour12,
							wide: wideCal || fit.format === "portrait",
							formatName: fit.format,
							stageWidth: fit.width
						})]
					}) : null
				]
			}),
			tools.doorbell !== false && herd.doorbell ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DoorbellOverlay, {
				event: herd.doorbell,
				tz,
				onDismiss: herd.dismissDoorbell,
				embedded
			}) : null
		]
	});
}
function EditorialWeather({ weather, city, compact }) {
	if (!weather) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "ed-weather-details",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "ed-weather-city",
			children: city || "Berlin"
		}), " · Wetter wird geladen …"]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "ed-weather-widget",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "ed-temp-val",
			children: [
				weather.temp,
				"°",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WeatherMark, {
					code: weather.code,
					className: "ed-wmark"
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "ed-weather-details tabular-nums",
			children: compact ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "ed-weather-city",
					children: weatherLabel(weather.code)
				}),
				" · ",
				weather.low,
				"°–",
				weather.high,
				"°",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
				weather.wind,
				" km/h Wind",
				weather.rainChance != null ? ` · ${weather.rainChance}% Regen` : ""
			] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "ed-weather-city",
					children: city || "Berlin"
				}),
				" · ",
				weatherLabel(weather.code),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
				weather.low,
				"°–",
				weather.high,
				"° · ",
				weather.wind,
				" km/h",
				weather.rainChance != null ? ` · ${weather.rainChance}% Regen` : ""
			] })
		})]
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
		className: "ed-hero-time",
		suppressHydrationWarning: true,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
				pad2(hour),
				":",
				pad2(zone.minute)
			] }),
			seconds ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "ed-hero-sec",
				children: pad2(zone.second)
			}) : null,
			meridian ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "ed-hero-sec",
				children: meridian
			}) : null
		]
	});
}
function EditorialAgenda({ events, timeZone, now, hour12, wide, formatName, stageWidth }) {
	const today = zonedParts(timeZone, now).ymd;
	const tomorrow = addDaysYmd(today, 1);
	const groups = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const event of events) {
			if (!isUpcoming(event, timeZone, now)) continue;
			const key = eventYmd(event, timeZone) || today;
			if (key < today) continue;
			const list = map.get(key) ?? [];
			list.push(event);
			map.set(key, list);
		}
		return map;
	}, [
		events,
		timeZone,
		now,
		today
	]);
	const upcoming = (0, import_react.useMemo)(() => [...groups.values()].flat().sort((a, b) => eventSortKey(a, timeZone) - eventSortKey(b, timeZone) || a.title.localeCompare(b.title)), [groups, timeZone]);
	if (groups.size === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "ed-loading-state",
		children: "Keine kommenden Termine"
	});
	const nextKey = upcoming.find((event) => {
		if (event.allDay || /^\d{4}-\d{2}-\d{2}$/.test(event.start)) return false;
		const start = new Date(event.start);
		return !Number.isNaN(start.getTime()) && start.getTime() >= now.getTime();
	}) ?? upcoming[0];
	const orderedDays = [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
	const canMultiCol = Boolean(wide) && formatName !== "mobile" && (formatName !== "portrait" || (stageWidth ?? 0) >= 680);
	const useMultiDayCols = canMultiCol && orderedDays.length >= 2;
	const useThreeCols = useMultiDayCols && formatName === "ultrawide" && orderedDays.length >= 3;
	const useSingleDayCols = canMultiCol && orderedDays.length === 1 && orderedDays[0][1].length >= 4;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: cn("ed-agenda-list", useMultiDayCols && "ed-agenda-multi", useThreeCols && "ed-agenda-3col"),
		children: orderedDays.map(([ymd, items]) => {
			const date = new Date(Number(ymd.slice(0, 4)), Number(ymd.slice(5, 7)) - 1, Number(ymd.slice(8, 10)));
			const name = ymd === today ? "Heute" : ymd === tomorrow ? "Morgen" : format(date, "EEEE", { locale: de });
			const fullDate = format(date, "dd. MMM", { locale: de });
			const ordered = [...items].sort((a, b) => eventSortKey(a, timeZone) - eventSortKey(b, timeZone) || a.title.localeCompare(b.title));
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "ed-agenda-day",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ed-day-title",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: name }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "ed-meta-label tabular-nums",
						children: fullDate
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: cn("ed-day-events", useSingleDayCols && "ed-day-events-2col"),
					children: ordered.map((event) => {
						const allDay = event.allDay || /^\d{4}-\d{2}-\d{2}$/.test(event.start);
						const next = Boolean(nextKey) && event.id === nextKey.id && event.source === nextKey.source && event.start === nextKey.start;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: cn("ed-event-row", next && "ed-event-row-next"),
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "ed-event-time",
									children: allDay ? "Tag" : clockOf(event, timeZone, hour12)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "ed-event-name",
									children: event.title
								}),
								next ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "ed-next-tag",
									children: "Nächster"
								}) : null
							]
						}, `${event.source}-${event.id}-${event.start}`);
					})
				})]
			}, ymd);
		})
	});
}
function powerText(value) {
	if (value == null) return "–";
	const abs = Math.abs(value);
	if (abs >= 1e3) return `${(abs / 1e3).toFixed(1).replace(".", ",")} kW`;
	return `${Math.round(abs)} W`;
}
function SolixFlow({ now }) {
	if (!now?.ok) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "ed-loading-state",
		children: now?.error ?? "Solix wird geladen..."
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
					" ·",
					" ",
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
				fill: "rgba(28,25,23,.08)"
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
function playDoorbellChime() {
	if (typeof window === "undefined") return;
	try {
		const AudioCtx = window.AudioContext || window.webkitAudioContext;
		if (!AudioCtx) return;
		const ctx = new AudioCtx();
		const now = ctx.currentTime;
		[
			523.25,
			659.25,
			783.99
		].forEach((freq, idx) => {
			const osc = ctx.createOscillator();
			const gain = ctx.createGain();
			osc.type = "sine";
			osc.frequency.setValueAtTime(freq, now + idx * .14);
			gain.gain.setValueAtTime(.001, now + idx * .14);
			gain.gain.exponentialRampToValueAtTime(.18, now + idx * .14 + .03);
			gain.gain.exponentialRampToValueAtTime(.001, now + idx * .14 + .55);
			osc.connect(gain);
			gain.connect(ctx.destination);
			osc.start(now + idx * .14);
			osc.stop(now + idx * .14 + .58);
		});
		window.setTimeout(() => {
			ctx.close().catch(() => {});
		}, 1500);
	} catch {}
}
function DoorbellOverlay({ event, tz, onDismiss, embedded }) {
	const [muted, setMuted] = (0, import_react.useState)(Boolean(event.silent));
	(0, import_react.useEffect)(() => {
		setMuted(Boolean(event.silent));
		if (!event.silent && !embedded) playDoorbellChime();
	}, [
		event.id,
		event.silent,
		embedded
	]);
	(0, import_react.useEffect)(() => {
		const onKeyDown = (ev) => {
			if (ev.key === "Escape") onDismiss();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [onDismiss]);
	const eventDate = new Date(event.at);
	const parts = Number.isNaN(eventDate.getTime()) ? zonedParts(tz, /* @__PURE__ */ new Date()) : zonedParts(tz, eventDate);
	const timeLabel = `${pad2(parts.hour)}:${pad2(parts.minute)} Uhr`;
	const durationSec = event.durationSec ?? 35;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "ed-doorbell-overlay",
		role: "dialog",
		"aria-modal": "true",
		"aria-label": event.title,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "ed-doorbell-card",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
					className: "ed-doorbell-head",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "ed-doorbell-badge",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: cn("ed-doorbell-icon-wrap", !event.silent && "ed-doorbell-ringing"),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellRing, { className: "h-[1.15em] w-[1.15em]" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "ed-doorbell-title truncate",
								children: event.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "ed-doorbell-sub",
								children: [
									timeLabel,
									" · ",
									event.source === "test" ? "Test" : event.source === "webhook" ? "Live-Ansicht" : "Tuya Klingel"
								]
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "ed-doorbell-actions",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "ed-doorbell-mode-btn",
							"aria-label": muted ? "Ton an" : "Ton aus",
							onClick: () => setMuted((prev) => !prev),
							children: muted ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VolumeX, { className: "h-[1.1em] w-[1.1em]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Volume2, { className: "h-[1.1em] w-[1.1em]" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							className: "ed-doorbell-dismiss",
							onClick: onDismiss,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-[1.05em] w-[1.05em]" }), "Schließen"]
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DoorbellMediaPlayer, { event }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "ed-doorbell-progress",
					"aria-hidden": "true",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "ed-doorbell-progress-bar",
						style: { animationDuration: `${durationSec}s` }
					}, event.id)
				})
			]
		})
	});
}
function DoorbellMediaPlayer({ event }) {
	const embedUrl = safeDoorbellEmbedUrl(event.embedUrl);
	const hlsUrl = safeDoorbellStreamUrl(event.streamUrl);
	const mp4Url = safeDoorbellStreamUrl(event.mp4Url);
	const imageUrl = safeDoorbellImageUrl(event.image);
	const [mode, setMode] = (0, import_react.useState)(embedUrl ? "embed" : hlsUrl ? "hls" : mp4Url ? "mp4" : "image");
	const [imgBust, setImgBust] = (0, import_react.useState)(() => Date.now());
	const [imgError, setImgError] = (0, import_react.useState)(false);
	const [streamError, setStreamError] = (0, import_react.useState)(null);
	const videoRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		setMode(embedUrl ? "embed" : hlsUrl ? "hls" : mp4Url ? "mp4" : "image");
		setImgError(false);
		setStreamError(null);
		setImgBust(Date.now());
	}, [
		event.id,
		embedUrl,
		hlsUrl,
		mp4Url
	]);
	(0, import_react.useEffect)(() => {
		if (mode !== "hls" || !hlsUrl) return;
		const video = videoRef.current;
		if (!video) return;
		setStreamError(null);
		if (video.canPlayType("application/vnd.apple.mpegurl")) {
			video.src = hlsUrl;
			video.play().catch(() => {});
			return () => {
				video.removeAttribute("src");
				video.load();
			};
		}
		if (Hls.isSupported()) {
			const hls = new Hls({
				enableWorker: true,
				lowLatencyMode: true
			});
			hls.loadSource(hlsUrl);
			hls.attachMedia(video);
			hls.on(Hls.Events.MANIFEST_PARSED, () => {
				video.play().catch(() => {});
			});
			hls.on(Hls.Events.ERROR, (_ev, data) => {
				if (data.fatal) setStreamError("HLS-Stream wartet auf Kamera-Verbindung.");
			});
			return () => {
				hls.destroy();
			};
		}
		setStreamError("HLS wird von diesem Browser nicht direkt unterstützt.");
	}, [mode, hlsUrl]);
	(0, import_react.useEffect)(() => {
		if (mode !== "image" || !imageUrl) return;
		const timer = window.setInterval(() => {
			setImgBust(Date.now());
		}, 3500);
		return () => window.clearInterval(timer);
	}, [mode, imageUrl]);
	const refreshedImageUrl = (0, import_react.useMemo)(() => {
		if (!imageUrl) return "";
		try {
			const parsed = new URL(imageUrl);
			parsed.searchParams.set("t", String(imgBust));
			return parsed.toString();
		} catch {
			return imageUrl;
		}
	}, [imageUrl, imgBust]);
	const modeButtons = [
		{
			id: "embed",
			label: "Live (go2rtc)",
			available: Boolean(embedUrl)
		},
		{
			id: "hls",
			label: "HLS",
			available: Boolean(hlsUrl)
		},
		{
			id: "mp4",
			label: "MP4",
			available: Boolean(mp4Url)
		},
		{
			id: "image",
			label: "Foto",
			available: Boolean(imageUrl)
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "ed-doorbell-media",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "ed-doorbell-status-pill",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ed-doorbell-live-dot" }), mode === "embed" ? "go2rtc Live" : mode === "hls" ? "HLS Stream" : mode === "mp4" ? "fMP4 Stream" : "Schnappschuss"]
			}),
			mode === "embed" && embedUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
				src: embedUrl,
				title: "Haustür Livestream",
				className: "ed-doorbell-iframe",
				allow: "autoplay; fullscreen"
			}, `${event.id}-embed`) : null,
			mode === "hls" && hlsUrl ? streamError ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "ed-doorbell-standby",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "h-[2em] w-[2em]" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: streamError }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "Wechsle auf „Live (go2rtc)“ oder „Foto“, falls die Kamera gerade aufwacht." })
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
				ref: videoRef,
				className: "ed-doorbell-video",
				autoPlay: true,
				muted: true,
				playsInline: true
			}) : null,
			mode === "mp4" && mp4Url ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
				src: mp4Url,
				className: "ed-doorbell-video",
				autoPlay: true,
				muted: true,
				playsInline: true,
				onError: () => setStreamError("MP4-Stream nicht verfügbar.")
			}, `${event.id}-mp4`) : null,
			mode === "image" && refreshedImageUrl && !imgError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				src: refreshedImageUrl,
				alt: event.title,
				className: "ed-doorbell-img",
				onError: () => setImgError(true)
			}) : null,
			mode === "image" && (!refreshedImageUrl || imgError) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "ed-doorbell-standby",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "h-[2em] w-[2em]" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Kamerabild noch nicht bereit" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "Prüfe in Verbindung → Haustür, ob die Render-Bridge und go2rtc laufen." })
				]
			}) : null
		]
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", {
		className: "ed-doorbell-foot",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex flex-wrap items-center gap-1.5",
			children: modeButtons.filter((item) => item.available).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "ed-doorbell-mode-btn",
				"data-active": mode === item.id ? "true" : "false",
				onClick: () => {
					setStreamError(null);
					setImgError(false);
					setMode(item.id);
				},
				children: item.label
			}, item.id))
		}), mode === "image" && imageUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			className: "ed-doorbell-mode-btn",
			onClick: () => {
				setImgError(false);
				setImgBust(Date.now());
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-[1em] w-[1em]" }), "Neu laden"]
		}) : null]
	})] });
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
	solix: object({ jsonUrl: string().max(2048).optional() }).strict().optional(),
	doorbell: object({
		bridgeUrl: string().max(2048).optional(),
		streamName: string().max(64).optional()
	}).strict().optional()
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
var checkDoorbellBridge = createServerFn({ method: "GET" }).validator(object({ bridgeUrl: string().max(2048) })).handler(createSsrRpc("5fb6a5aa49a07db4312b67b2062f21338058971d366de4fc3221a9065c8c3bc0"));
var triggerDoorbellTest = createServerFn({ method: "POST" }).validator(object({
	boardId: string().min(8).max(80),
	live: boolean().optional(),
	silent: boolean().optional()
})).handler(createSsrRpc("266b6cbd524976867383f72e9f8b3ca899a8e66876b5691f93b1c5234a0e1630"));
var LOCAL_SNAP_KEY = "herd.board-snap.v1";
var CLIENT_SENDER_ID = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `tab-${Math.random().toString(36).slice(2)}-${Date.now()}`;
function isRecord(value) {
	return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function isSafeSmeeUrl(raw) {
	return /^https:\/\/smee\.io\/[A-Za-z0-9_-]{4,100}$/.test(raw.trim());
}
function createRandomSmeeUrl() {
	if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
		const bytes = /* @__PURE__ */ new Uint8Array(12);
		crypto.getRandomValues(bytes);
		return `https://smee.io/herd-${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
	}
	return `https://smee.io/herd-${`${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`.slice(0, 24).padEnd(24, "0")}`;
}
function makeDefaultSnap(code) {
	const cleanCode = code?.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "") || "HERD0001";
	const now = (/* @__PURE__ */ new Date()).toISOString();
	const todayEvening = /* @__PURE__ */ new Date();
	todayEvening.setHours(19, 30, 0, 0);
	if (todayEvening.getTime() < Date.now()) todayEvening.setDate(todayEvening.getDate() + 1);
	return {
		board: {
			id: `local-${cleanCode.toLowerCase()}`,
			code: cleanCode,
			name: "Herd",
			city: "Berlin",
			lat: 52.52,
			lon: 13.405,
			tz: "Europe/Berlin",
			icsUrl: "",
			prefs: {
				...DEFAULT_PREFS,
				tools: { ...DEFAULT_TOOLS },
				look: { ...DEFAULT_PREFS.look },
				solix: { jsonUrl: DEFAULT_SOLIX_URL },
				doorbell: {
					bridgeUrl: DEFAULT_DOORBELL_BRIDGE_URL$1,
					streamName: "doorbell"
				},
				smeeUrl: createRandomSmeeUrl()
			},
			createdAt: now
		},
		events: [{
			id: "local-event-1",
			boardId: `local-${cleanCode.toLowerCase()}`,
			title: "Abendessen",
			startsAt: todayEvening.toISOString(),
			endsAt: null,
			place: "Küche",
			createdAt: now
		}]
	};
}
function normalizePrefs(raw) {
	const prefs = isRecord(raw) ? raw : {};
	const rawSolix = isRecord(prefs?.solix) ? prefs.solix : null;
	const solixUrl = rawSolix && typeof rawSolix.jsonUrl === "string" ? normalizeSolixUrl(rawSolix.jsonUrl) : DEFAULT_SOLIX_URL;
	const rawDoorbell = isRecord(prefs?.doorbell) ? prefs.doorbell : null;
	const bridgeUrl = rawDoorbell && typeof rawDoorbell.bridgeUrl === "string" ? normalizeDoorbellBridgeUrl(rawDoorbell.bridgeUrl) : DEFAULT_DOORBELL_BRIDGE_URL$1;
	const streamName = rawDoorbell && typeof rawDoorbell.streamName === "string" ? normalizeDoorbellStreamName(rawDoorbell.streamName) : "doorbell";
	return {
		...DEFAULT_PREFS,
		...prefs,
		tools: {
			...DEFAULT_TOOLS,
			...isRecord(prefs?.tools) ? prefs.tools : {}
		},
		look: {
			...DEFAULT_PREFS.look,
			...isRecord(prefs?.look) ? prefs.look : {}
		},
		solix: { jsonUrl: solixUrl },
		doorbell: {
			bridgeUrl,
			streamName
		}
	};
}
function normalizeSnap(raw, code) {
	if (!isRecord(raw) || !isRecord(raw.board)) return null;
	const rawBoard = raw.board;
	if (typeof rawBoard.id !== "string" || typeof rawBoard.code !== "string") return null;
	const fallback = makeDefaultSnap(code ?? rawBoard.code);
	const prefs = normalizePrefs(rawBoard.prefs);
	if (!prefs.smeeUrl || !isSafeSmeeUrl(prefs.smeeUrl)) prefs.smeeUrl = fallback.board.prefs.smeeUrl;
	return {
		board: {
			...fallback.board,
			...rawBoard,
			icsUrl: typeof rawBoard.icsUrl === "string" ? normalizeIcsUrl(rawBoard.icsUrl) : fallback.board.icsUrl,
			prefs
		},
		events: Array.isArray(raw.events) ? raw.events : []
	};
}
function readLocalSnap(code) {
	if (typeof window !== "undefined") try {
		const saved = window.localStorage.getItem(LOCAL_SNAP_KEY);
		if (saved) {
			const parsed = normalizeSnap(JSON.parse(saved), code);
			if (parsed) return parsed;
		}
	} catch {}
	const fresh = makeDefaultSnap(code);
	writeLocalSnap(fresh);
	return fresh;
}
function writeLocalSnap(snap) {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.setItem(LOCAL_SNAP_KEY, JSON.stringify(snap));
	} catch {}
}
async function fetchBrowserWeather(lat, lon, tz) {
	if (lat == null || lon == null) return null;
	try {
		const wUrl = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(String(lat))}&longitude=${encodeURIComponent(String(lon))}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=${encodeURIComponent(tz)}&forecast_days=1`;
		const res = await fetch(wUrl, { signal: AbortSignal.timeout(4500) });
		if (!res.ok) return null;
		const w = await res.json();
		if (typeof w.current?.temperature_2m !== "number") return null;
		return {
			temp: Math.round(w.current.temperature_2m),
			code: w.current.weather_code ?? 0,
			wind: Math.round(w.current.wind_speed_10m ?? 0),
			high: Math.round(w.daily?.temperature_2m_max?.[0] ?? w.current.temperature_2m),
			low: Math.round(w.daily?.temperature_2m_min?.[0] ?? w.current.temperature_2m),
			rainChance: w.daily?.precipitation_probability_max?.[0]
		};
	} catch {
		return null;
	}
}
async function fetchBrowserSolix(rawUrl) {
	const trimmed = normalizeSolixUrl(rawUrl);
	if (!trimmed) return null;
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol !== "https:") return {
			ok: false,
			error: "Im Browser-Modus ist nur eine HTTPS-Solix-URL erlaubt.",
			solarW: null,
			homeW: null,
			gridW: null,
			batteryW: null,
			soc: null,
			totalKwh: null,
			savedEur: null
		};
		const res = await fetch(parsed.toString(), { signal: AbortSignal.timeout(1e4) });
		if (!res.ok) return {
			ok: false,
			error: `Solix-Endpunkt antwortet mit ${res.status}.`,
			solarW: null,
			homeW: null,
			gridW: null,
			batteryW: null,
			soc: null,
			totalKwh: null,
			savedEur: null
		};
		const raw = await res.json();
		return parseSolixPayload(raw);
	} catch {
		return {
			ok: false,
			error: "Solix im Browser nicht direkt abrufbar (wird auf dem Fire TV Stick geladen).",
			solarW: null,
			homeW: null,
			gridW: null,
			batteryW: null,
			soc: null,
			totalKwh: null,
			savedEur: null
		};
	}
}
async function fetchBrowserIcs(rawUrl, tz) {
	const clean = normalizeIcsUrl(rawUrl);
	if (!clean) return null;
	try {
		const parsed = new URL(clean);
		if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return {
			events: [],
			error: "Bitte einen gültigen iCloud- oder HTTPS-Kalenderlink eingeben."
		};
		const res = await fetch(parsed.toString(), { signal: AbortSignal.timeout(6e3) });
		if (!res.ok) return {
			events: [],
			error: `Kalender antwortet mit Status ${res.status}.`
		};
		const text = await res.text();
		return { events: parseIcsEvents(text, tz) };
	} catch {
		return {
			events: [],
			error: "iCloud-Kalender wird direkt auf dem Fire TV Stick geladen (im Browser wegen Apple-CORS blockiert)."
		};
	}
}
async function searchBrowserCities(queryText) {
	try {
		const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(queryText)}&count=6&language=de&format=json`;
		const res = await fetch(url, { signal: AbortSignal.timeout(5e3) });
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
}
function buildDirectFeedPayload(snap, weather, feedEvents, solix) {
	const board = snap.board;
	const prefs = board?.prefs ?? DEFAULT_PREFS;
	const look = prefs?.look ?? DEFAULT_PREFS.look ?? {};
	const photos = (look.photoPlace ?? "off") === "off" ? [] : look.slideTheme === "eigen" ? look.photoUrl ? [look.photoUrl] : [] : stockTheme(look.slideTheme).shots;
	const manual = manualToLive(snap.events ?? []);
	const merged = mergeAgenda([manual, feedEvents], board.tz, /* @__PURE__ */ new Date(), {
		days: look.days ?? 2,
		allDay: look.allDay !== false
	});
	return {
		_sender: CLIENT_SENDER_ID,
		tz: board.tz,
		name: board.name,
		city: board.city,
		lat: board.lat,
		lon: board.lon,
		ics: normalizeIcsUrl(board.icsUrl ?? ""),
		solixUrl: normalizeSolixUrl(prefs?.solix?.jsonUrl ?? ""),
		doorbellBridgeUrl: normalizeDoorbellBridgeUrl(prefs?.doorbell?.bridgeUrl ?? ""),
		doorbellStream: normalizeDoorbellStreamName(prefs?.doorbell?.streamName),
		apkUrl: APK_RELEASE_URL,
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
		weather: weather ?? null,
		solix: solix ?? null,
		manualEvents: manual.map((e) => ({
			id: e.id,
			title: e.title,
			starts: e.start,
			place: e.place ?? "",
			allDay: e.allDay ?? false
		})),
		events: merged.map((e) => ({
			id: e.id,
			title: e.title,
			starts: e.start,
			place: e.place ?? "",
			allDay: e.allDay ?? false
		}))
	};
}
function makePushStamp(snap, weather, feedEvents, solix) {
	const board = snap.board;
	return JSON.stringify({
		name: board.name,
		city: board.city,
		lat: board.lat,
		lon: board.lon,
		tz: board.tz,
		icsUrl: board.icsUrl,
		prefs: board.prefs ?? DEFAULT_PREFS,
		events: (snap.events ?? []).map((e) => `${e.id}:${e.startsAt}:${e.title}:${e.place ?? ""}`),
		weatherTemp: weather?.temp ?? null,
		weatherCode: weather?.code ?? null,
		feedLen: feedEvents.length,
		soc: solix?.soc ?? null,
		solarW: solix?.solarW ?? null,
		homeW: solix?.homeW ?? null,
		gridW: solix?.gridW ?? null
	});
}
function useHerd(code, options) {
	const queryClient = useQueryClient();
	const [error, setError] = (0, import_react.useState)(null);
	const [doorbell, setDoorbell] = (0, import_react.useState)(null);
	const doorbellTimerRef = (0, import_react.useRef)(null);
	const localOnlyRef = (0, import_react.useRef)(false);
	const listenFeed = options?.listenFeed === true;
	const dismissDoorbell = (0, import_react.useCallback)(() => {
		if (doorbellTimerRef.current !== null) {
			window.clearTimeout(doorbellTimerRef.current);
			doorbellTimerRef.current = null;
		}
		setDoorbell(null);
	}, []);
	const showDoorbell = (0, import_react.useCallback)((event) => {
		if (doorbellTimerRef.current !== null) {
			window.clearTimeout(doorbellTimerRef.current);
			doorbellTimerRef.current = null;
		}
		setDoorbell(event);
		const sec = event.durationSec ?? 35;
		doorbellTimerRef.current = window.setTimeout(() => {
			doorbellTimerRef.current = null;
			setDoorbell(null);
		}, sec * 1e3);
	}, []);
	(0, import_react.useEffect)(() => {
		return () => {
			if (doorbellTimerRef.current !== null) window.clearTimeout(doorbellTimerRef.current);
		};
	}, []);
	const snap = normalizeSnap(useQuery({
		queryKey: ["board", code ?? "default"],
		queryFn: async () => {
			try {
				const normalized = normalizeSnap(await getBoardSnapshot({ data: { code } }), code);
				if (normalized) {
					localOnlyRef.current = false;
					writeLocalSnap(normalized);
					return normalized;
				}
			} catch {}
			localOnlyRef.current = true;
			return readLocalSnap(code);
		},
		refetchInterval: () => localOnlyRef.current ? false : 1e4
	}).data, code);
	const board = snap?.board;
	const prefs = board?.prefs ?? DEFAULT_PREFS;
	const normalizedSolixUrl = normalizeSolixUrl(prefs?.solix?.jsonUrl ?? "");
	const liveQuery = useQuery({
		queryKey: [
			"live",
			board?.id ?? "none",
			board?.lat ?? null,
			board?.lon ?? null,
			board?.tz ?? "Europe/Berlin",
			board?.icsUrl ?? "",
			normalizedSolixUrl
		],
		enabled: Boolean(board),
		queryFn: async () => {
			const lat = board?.lat ?? null;
			const lon = board?.lon ?? null;
			const tz = board?.tz ?? "Europe/Berlin";
			try {
				const res = await fetchLiveStatus({ data: {
					lat,
					lon,
					tz,
					icsUrl: board?.icsUrl ?? "",
					solixUrl: normalizedSolixUrl
				} });
				if (!(res instanceof Response) && isRecord(res) && ("weather" in res || "feed" in res || "solix" in res)) return res;
			} catch {}
			const weather = await fetchBrowserWeather(lat, lon, tz);
			const solix = normalizedSolixUrl ? await fetchBrowserSolix(normalizedSolixUrl) : null;
			return {
				weather,
				feed: board?.icsUrl?.trim() ? await fetchBrowserIcs(board.icsUrl, tz) : null,
				solix
			};
		},
		refetchInterval: normalizedSolixUrl ? 5e3 : 12e4
	});
	const weather = liveQuery.data?.weather ?? null;
	const solix = liveQuery.data?.solix ?? null;
	const feed = liveQuery.data?.feed ?? null;
	const latestWeatherRef = (0, import_react.useRef)(weather);
	const latestSolixRef = (0, import_react.useRef)(solix);
	const latestFeedRef = (0, import_react.useRef)(feed);
	const lastPushedRef = (0, import_react.useRef)("");
	latestWeatherRef.current = weather;
	latestSolixRef.current = solix;
	latestFeedRef.current = feed;
	const pushFeed = (0, import_react.useCallback)(async (snapOverride) => {
		const freshSnap = snapOverride ?? normalizeSnap(queryClient.getQueryData(["board", code ?? "default"]), code);
		if (!freshSnap?.board) return false;
		const currentBoard = freshSnap.board;
		const curWeather = latestWeatherRef.current;
		const curFeedEvents = latestFeedRef.current?.events ?? [];
		const curSolix = latestSolixRef.current;
		lastPushedRef.current = makePushStamp(freshSnap, curWeather, curFeedEvents, curSolix);
		if (!localOnlyRef.current) try {
			const res = await pushMonitorFeed({ data: {
				boardId: currentBoard.id,
				weather: curWeather,
				feedEvents: curFeedEvents,
				solix: curSolix ? {
					ok: curSolix.ok,
					solarW: curSolix.solarW,
					homeW: curSolix.homeW,
					gridW: curSolix.gridW,
					batteryW: curSolix.batteryW,
					batteryStatus: curSolix.batteryStatus ?? null,
					soc: curSolix.soc,
					pv1W: curSolix.pv1W ?? null,
					pv2W: curSolix.pv2W ?? null,
					pv3W: curSolix.pv3W ?? null,
					pv4W: curSolix.pv4W ?? null,
					totalKwh: curSolix.totalKwh,
					savedEur: curSolix.savedEur
				} : null
			} });
			if (res && !(res instanceof Response) && isRecord(res) && typeof res.ok === "boolean") return res.ok;
			localOnlyRef.current = true;
		} catch {
			localOnlyRef.current = true;
		}
		const smeeUrl = currentBoard.prefs?.smeeUrl?.trim() ?? "";
		if (!isSafeSmeeUrl(smeeUrl)) return false;
		try {
			const payload = buildDirectFeedPayload(freshSnap, curWeather, curFeedEvents, curSolix);
			return (await fetch(smeeUrl, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(payload),
				signal: AbortSignal.timeout(6e3)
			})).ok;
		} catch {
			return false;
		}
	}, [queryClient, code]);
	(0, import_react.useEffect)(() => {
		if (listenFeed || !snap?.board) return;
		if (makePushStamp(snap, weather, feed?.events ?? [], solix) === lastPushedRef.current) return;
		const timer = window.setTimeout(() => {
			pushFeed(snap);
		}, 150);
		return () => window.clearTimeout(timer);
	}, [
		listenFeed,
		snap,
		weather,
		feed,
		solix,
		pushFeed
	]);
	const smeeListenUrl = prefs?.smeeUrl ?? "";
	(0, import_react.useEffect)(() => {
		if (!listenFeed || !isSafeSmeeUrl(smeeListenUrl)) return;
		let source = null;
		let wait = 1e3;
		let timer;
		let closed = false;
		const connect = () => {
			if (closed) return;
			source?.close();
			source = new EventSource(smeeListenUrl);
			source.onopen = () => {
				wait = 1e3;
			};
			source.onmessage = (ev) => {
				try {
					let rawBody = JSON.parse(ev.data)?.body;
					if (typeof rawBody === "string") rawBody = JSON.parse(rawBody);
					if (!rawBody || !isRecord(rawBody)) return;
					const body = rawBody;
					if (body.doorbell) {
						const currentSnap = normalizeSnap(queryClient.getQueryData(["board", code ?? "default"]), code) ?? readLocalSnap(code);
						const incomingDoorbell = normalizeIncomingDoorbell(body.doorbell, currentSnap.board.prefs?.doorbell?.bridgeUrl, currentSnap.board.prefs?.doorbell?.streamName);
						if (incomingDoorbell && currentSnap.board.prefs?.tools?.doorbell !== false) showDoorbell(incomingDoorbell);
					}
					if (body._sender === CLIENT_SENDER_ID) return;
					if (!("tz" in body || "look" in body || "tools" in body || "events" in body || "manualEvents" in body || "weather" in body || "solix" in body)) return;
					const prev = normalizeSnap(queryClient.getQueryData(["board", code ?? "default"]), code) ?? readLocalSnap(code);
					const rawLook = isRecord(body.look) ? body.look : {};
					const incomingLook = rawLook;
					const incomingTools = isRecord(body.tools) ? body.tools : {};
					const incomingManual = Array.isArray(body.manualEvents) ? body.manualEvents.map((item, idx) => {
						const rec = isRecord(item) ? item : {};
						return {
							id: typeof rec.id === "string" ? rec.id : `remote-${idx}`,
							boardId: prev.board.id,
							title: typeof rec.title === "string" ? rec.title : "Termin",
							startsAt: typeof rec.starts === "string" ? rec.starts : "",
							endsAt: null,
							place: typeof rec.place === "string" ? rec.place : "",
							createdAt: prev.board.createdAt
						};
					}) : prev.events;
					const nextSnap = {
						board: {
							...prev.board,
							name: typeof body.name === "string" ? body.name : prev.board.name,
							city: typeof body.city === "string" ? body.city : prev.board.city,
							lat: typeof body.lat === "number" ? body.lat : prev.board.lat,
							lon: typeof body.lon === "number" ? body.lon : prev.board.lon,
							tz: typeof body.tz === "string" ? body.tz : prev.board.tz,
							icsUrl: typeof body.ics === "string" ? normalizeIcsUrl(body.ics) : prev.board.icsUrl,
							prefs: normalizePrefs({
								...prev.board.prefs,
								theme: body.theme === "light" || body.theme === "dark" || body.theme === "auto" ? body.theme : prev.board.prefs?.theme,
								tools: {
									...prev.board.prefs?.tools,
									...incomingTools
								},
								look: {
									...prev.board.prefs?.look,
									...incomingLook,
									monitor: typeof rawLook.layout === "string" ? normalizeMonitor(rawLook.layout) : normalizeMonitor(incomingLook.monitor ?? prev.board.prefs?.look?.monitor),
									solixChart: typeof rawLook.chart === "string" ? normalizeSolixChart(rawLook.chart) : normalizeSolixChart(incomingLook.solixChart ?? prev.board.prefs?.look?.solixChart)
								},
								solix: typeof body.solixUrl === "string" ? { jsonUrl: normalizeSolixUrl(body.solixUrl) } : prev.board.prefs?.solix,
								doorbell: typeof body.doorbellBridgeUrl === "string" ? {
									bridgeUrl: normalizeDoorbellBridgeUrl(body.doorbellBridgeUrl),
									streamName: normalizeDoorbellStreamName(typeof body.doorbellStream === "string" ? body.doorbellStream : prev.board.prefs?.doorbell?.streamName)
								} : prev.board.prefs?.doorbell
							})
						},
						events: incomingManual
					};
					writeLocalSnap(nextSnap);
					queryClient.setQueryData(["board", code ?? "default"], nextSnap);
					if ("weather" in body || "solix" in body) {
						const liveKey = [
							"live",
							nextSnap.board.id,
							nextSnap.board.lat ?? null,
							nextSnap.board.lon ?? null,
							nextSnap.board.tz ?? "Europe/Berlin",
							nextSnap.board.icsUrl ?? "",
							nextSnap.board.prefs?.solix?.jsonUrl ?? ""
						];
						queryClient.setQueryData(liveKey, (oldLive) => {
							const prevLive = isRecord(oldLive) ? oldLive : {};
							return {
								weather: isRecord(body.weather) ? body.weather : prevLive.weather ?? null,
								solix: isRecord(body.solix) ? body.solix : prevLive.solix ?? null,
								feed: isRecord(prevLive.feed) ? prevLive.feed : null
							};
						});
					}
				} catch {}
			};
			source.onerror = () => {
				source?.close();
				timer = window.setTimeout(connect, wait);
				wait = Math.min(wait * 2, 15e3);
			};
		};
		connect();
		const onOnline = () => connect();
		window.addEventListener("online", onOnline);
		return () => {
			closed = true;
			window.removeEventListener("online", onOnline);
			source?.close();
			if (timer) window.clearTimeout(timer);
		};
	}, [
		listenFeed,
		smeeListenUrl,
		queryClient,
		code,
		showDoorbell
	]);
	const saveBoard = (0, import_react.useCallback)(async (patch) => {
		if (!board) return;
		setError(null);
		const normalizedSolixPatch = patch.solix && typeof patch.solix.jsonUrl === "string" ? {
			...patch.solix,
			jsonUrl: normalizeSolixUrl(patch.solix.jsonUrl)
		} : patch.solix;
		const normalizedDoorbellPatch = patch.doorbell ? {
			...patch.doorbell.bridgeUrl !== void 0 ? { bridgeUrl: normalizeDoorbellBridgeUrl(patch.doorbell.bridgeUrl) } : {},
			...patch.doorbell.streamName !== void 0 ? { streamName: normalizeDoorbellStreamName(patch.doorbell.streamName) } : {}
		} : void 0;
		const applyLocalPatch = () => {
			const current = normalizeSnap(queryClient.getQueryData(["board", code ?? "default"]), code) ?? normalizeSnap(snap, code) ?? readLocalSnap(code);
			const curBoard = current.board;
			const curPrefs = curBoard?.prefs ?? DEFAULT_PREFS;
			const nextSnap = {
				...current,
				board: {
					...curBoard,
					name: patch.name ?? curBoard.name,
					city: patch.city ?? curBoard.city,
					lat: patch.lat !== void 0 ? patch.lat : curBoard.lat,
					lon: patch.lon !== void 0 ? patch.lon : curBoard.lon,
					tz: patch.tz ?? curBoard.tz,
					icsUrl: patch.icsUrl !== void 0 ? normalizeIcsUrl(patch.icsUrl) : curBoard.icsUrl,
					prefs: normalizePrefs({
						...curPrefs,
						...patch.smeeUrl ? { smeeUrl: patch.smeeUrl } : {},
						...patch.theme ? { theme: patch.theme } : {},
						...patch.tools ? { tools: {
							...curPrefs.tools,
							...patch.tools
						} } : {},
						...patch.look ? { look: {
							...curPrefs.look,
							...patch.look
						} } : {},
						...normalizedSolixPatch ? { solix: {
							...curPrefs.solix,
							...normalizedSolixPatch
						} } : {},
						...normalizedDoorbellPatch ? { doorbell: {
							...curPrefs.doorbell,
							...normalizedDoorbellPatch
						} } : {}
					})
				}
			};
			writeLocalSnap(nextSnap);
			queryClient.setQueryData(["board", code ?? "default"], nextSnap);
			return nextSnap;
		};
		if (localOnlyRef.current) {
			const nextSnap = applyLocalPatch();
			pushFeed(nextSnap);
			return;
		}
		try {
			const res = await saveBoardPatch({ data: {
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
				solix: normalizedSolixPatch,
				doorbell: normalizedDoorbellPatch
			} });
			const updated = res instanceof Response ? null : normalizeSnap(res, code);
			if (updated) {
				writeLocalSnap(updated);
				queryClient.setQueryData(["board", code ?? "default"], updated);
				pushFeed(updated);
				return;
			}
			localOnlyRef.current = true;
			const nextSnap = applyLocalPatch();
			pushFeed(nextSnap);
		} catch (err) {
			if (localOnlyRef.current) {
				const nextSnap = applyLocalPatch();
				pushFeed(nextSnap);
				return;
			}
			setError(err instanceof Error ? err.message : "Änderung konnte nicht gespeichert werden.");
		}
	}, [
		board,
		snap,
		code,
		queryClient,
		pushFeed
	]);
	const addEvent = (0, import_react.useCallback)(async (title, startsAt, place) => {
		if (!board) return;
		setError(null);
		const saveEventLocally = () => {
			const current = normalizeSnap(queryClient.getQueryData(["board", code ?? "default"]), code) ?? normalizeSnap(snap, code) ?? readLocalSnap(code);
			const nextSnap = {
				...current,
				events: [...current.events, {
					id: `local-${Date.now()}`,
					boardId: board.id,
					title,
					startsAt,
					endsAt: null,
					place,
					createdAt: (/* @__PURE__ */ new Date()).toISOString()
				}]
			};
			writeLocalSnap(nextSnap);
			queryClient.setQueryData(["board", code ?? "default"], nextSnap);
			return nextSnap;
		};
		if (localOnlyRef.current) {
			const nextSnap = saveEventLocally();
			pushFeed(nextSnap);
			return;
		}
		try {
			const created = await createBoardEvent({ data: {
				boardId: board.id,
				title,
				startsAt,
				place
			} });
			if (created instanceof Response || !isRecord(created) || typeof created.id !== "string") {
				localOnlyRef.current = true;
				const nextSnap = saveEventLocally();
				pushFeed(nextSnap);
				return;
			}
			await queryClient.invalidateQueries({ queryKey: ["board", code ?? "default"] });
			pushFeed();
		} catch (err) {
			setError(err instanceof Error ? err.message : "Termin konnte nicht gespeichert werden.");
		}
	}, [
		board,
		snap,
		code,
		queryClient,
		pushFeed
	]);
	const removeEvent = (0, import_react.useCallback)(async (eventId) => {
		if (!board) return;
		setError(null);
		const removeEventLocally = () => {
			const current = normalizeSnap(queryClient.getQueryData(["board", code ?? "default"]), code) ?? normalizeSnap(snap, code) ?? readLocalSnap(code);
			const nextSnap = {
				...current,
				events: current.events.filter((e) => e.id !== eventId)
			};
			writeLocalSnap(nextSnap);
			queryClient.setQueryData(["board", code ?? "default"], nextSnap);
			return nextSnap;
		};
		if (localOnlyRef.current) {
			const nextSnap = removeEventLocally();
			pushFeed(nextSnap);
			return;
		}
		try {
			const deleted = await deleteBoardEvent({ data: {
				boardId: board.id,
				eventId
			} });
			if (deleted instanceof Response || !isRecord(deleted) || deleted.ok !== true) {
				localOnlyRef.current = true;
				const nextSnap = removeEventLocally();
				pushFeed(nextSnap);
				return;
			}
			await queryClient.invalidateQueries({ queryKey: ["board", code ?? "default"] });
			pushFeed();
		} catch (err) {
			setError(err instanceof Error ? err.message : "Termin konnte nicht entfernt werden.");
		}
	}, [
		board,
		snap,
		code,
		queryClient,
		pushFeed
	]);
	const refreshLive = (0, import_react.useCallback)(async () => {
		await queryClient.invalidateQueries({ queryKey: ["live"] });
		pushFeed();
	}, [queryClient, pushFeed]);
	const testDoorbell = (0, import_react.useCallback)(async (options) => {
		const currentSnap = normalizeSnap(queryClient.getQueryData(["board", code ?? "default"]), code) ?? normalizeSnap(snap, code);
		if (!currentSnap?.board) return false;
		const currentBoard = currentSnap.board;
		const bridgeUrl = currentBoard.prefs?.doorbell?.bridgeUrl ?? "https://herd-tuya-bridge.onrender.com";
		const streamName = normalizeDoorbellStreamName(currentBoard.prefs?.doorbell?.streamName);
		const live = options?.live === true;
		const silent = options?.silent === true || live;
		const makeEvent = () => ({
			id: `${live ? "live" : "test"}-${Date.now()}`,
			at: (/* @__PURE__ */ new Date()).toISOString(),
			title: live ? "Haustür · Live-Kamera (go2rtc)" : "Klingel-Test · Haustür",
			source: live ? "webhook" : "test",
			...buildDoorbellBridgeMedia(bridgeUrl, streamName),
			durationSec: 35,
			silent
		});
		if (!localOnlyRef.current) try {
			const res = await triggerDoorbellTest({ data: {
				boardId: currentBoard.id,
				live,
				silent
			} });
			if (res && !(res instanceof Response) && isRecord(res)) {
				const ev = normalizeIncomingDoorbell(res.event, bridgeUrl, streamName);
				if (ev) showDoorbell(ev);
				if (res.ok === true) return true;
			}
		} catch {
			localOnlyRef.current = true;
		}
		const fallbackEvent = makeEvent();
		showDoorbell(fallbackEvent);
		const smeeUrl = currentBoard.prefs?.smeeUrl?.trim() ?? "";
		if (!isSafeSmeeUrl(smeeUrl)) return false;
		try {
			return (await fetch(smeeUrl, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ doorbell: fallbackEvent }),
				signal: AbortSignal.timeout(6e3)
			})).ok;
		} catch {
			return false;
		}
	}, [
		queryClient,
		code,
		snap,
		showDoorbell
	]);
	const stablePushFeed = (0, import_react.useCallback)(() => pushFeed(), [pushFeed]);
	return {
		snap,
		weather,
		solix,
		feed,
		google: null,
		doorbell,
		feedLink: board?.prefs?.smeeUrl || "",
		error,
		saveBoard,
		addEvent,
		removeEvent,
		refreshLive,
		pushFeed: stablePushFeed,
		testDoorbell,
		dismissDoorbell
	};
}
export { createRandomSmeeUrl as a, searchBrowserCities as c, cn as i, useHerd as l, SolixViz as n, fetchCities as o, checkDoorbellBridge as r, isSafeSmeeUrl as s, MonitorView as t };
