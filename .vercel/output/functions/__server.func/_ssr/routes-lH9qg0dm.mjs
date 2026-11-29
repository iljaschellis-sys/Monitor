import { o as __toESM } from "../_runtime.mjs";
import { c as Settings2, n as Tv, o as Smartphone, r as Trash2, s as SlidersHorizontal, v as CalendarDays } from "../_libs/lucide-react.mjs";
import { a as require_react, i as require_jsx_runtime } from "../_libs/react+tanstack__react-query.mjs";
import { a as STOCK_THEMES, c as fetchCities, d as normalizeSolixChart, f as shellLook, i as SOLIX_CHARTS, l as normalizeMonitor, m as useNight, n as MONITOR_LAYOUTS, o as SolixViz, p as useHerd, r as MonitorView, s as cn, t as BLOCKS, u as normalizeSlots } from "./monitor-view-DMJMkggC.mjs";
import { n as mintApkLink } from "./apk-link.functions-CqZ8ik45.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-lH9qg0dm.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var TABS = [
	{
		id: "cal",
		label: "Kalender",
		icon: CalendarDays
	},
	{
		id: "look",
		label: "Anzeige",
		icon: SlidersHorizontal
	},
	{
		id: "more",
		label: "Verbindung",
		icon: Settings2
	}
];
var TOOLS = [
	{
		key: "clock",
		label: "Uhr"
	},
	{
		key: "date",
		label: "Datum"
	},
	{
		key: "weather",
		label: "Wetter"
	},
	{
		key: "calendar",
		label: "Kalender"
	},
	{
		key: "solix",
		label: "Solix"
	}
];
function RemoteView({ herd }) {
	const snap = herd.snap;
	const night = useNight(snap?.board.prefs.theme ?? "auto", snap?.board.tz ?? "Europe/Berlin");
	const [tab, setTab] = (0, import_react.useState)("cal");
	const [preview, setPreview] = (0, import_react.useState)(false);
	const [anchor] = (0, import_react.useState)(() => (/* @__PURE__ */ new Date()).toISOString());
	if (!snap) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: cn("shell min-h-dvh", night && "night") });
	if (preview) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("relative h-dvh", shellLook(snap.board.prefs.look, night)),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MonitorView, {
			herd,
			embedded: true,
			quiet: true,
			anchor
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			className: "btn absolute bottom-4 left-1/2 z-30 -translate-x-1/2",
			onClick: () => setPreview(false),
			children: "Vorschau schließen"
		})]
	});
	const title = /herd/i.test(snap.board.name) ? "Monitor" : snap.board.name;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("shell flex h-dvh min-h-0 flex-col", shellLook(snap.board.prefs.look, night)),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex items-end justify-between gap-3 px-4 pt-4 pb-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "kicker",
						children: snap.board.city || "Küche"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "truncate font-display text-3xl italic leading-none",
						children: title
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex shrink-0 flex-col items-end gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "btn btn-ghost min-h-9 px-3 text-sm",
							onClick: () => setPreview(true),
							children: "Vorschau"
						}),
						herd.weather ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm tabular-nums text-muted",
							children: [herd.weather.temp, "°"]
						}) : null,
						herd.solix?.ok && herd.solix.soc != null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm tabular-nums text-muted",
							children: [
								"Akku ",
								Math.round(herd.solix.soc),
								" %"
							]
						}) : null
					]
				})]
			}),
			herd.error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mx-4 mb-3 rounded-2xl bg-surface px-4 py-3 text-sm text-alert",
				role: "alert",
				children: herd.error
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-h-0 flex-1 overflow-auto px-4 pb-4",
				children: [
					tab === "cal" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarPane, { herd }) : null,
					tab === "look" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LookPane, { herd }) : null,
					tab === "more" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MorePane, { herd }) : null
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				"aria-label": "Fernbedienung",
				className: "safe-bottom grid grid-cols-3 gap-1 border-t border-line px-2 pt-2",
				children: TABS.map((item) => {
					const Icon = item.icon;
					const on = tab === item.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						"aria-pressed": on,
						className: cn("flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-xs font-medium", on ? "text-accent" : "text-muted"),
						onClick: () => setTab(item.id),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
							className: "size-5",
							strokeWidth: 1.75
						}), item.label]
					}, item.id);
				})
			})
		]
	});
}
function FireTvLink({ feedUrl, boardId, code, onPush }) {
	const [apk, setApk] = (0, import_react.useState)("");
	const [apkError, setApkError] = (0, import_react.useState)(null);
	const [copied, setCopied] = (0, import_react.useState)(null);
	const [pushState, setPushState] = (0, import_react.useState)("idle");
	const loadApk = () => {
		if (!boardId || !code) return;
		setApkError(null);
		mintApkLink({ data: {
			boardId,
			code
		} }).then((result) => setApk(result.url)).catch(() => setApkError("Öffentlicher Link gerade nicht erreichbar."));
	};
	(0, import_react.useEffect)(() => {
		loadApk();
	}, [boardId, code]);
	const copy = (text, which) => {
		navigator.clipboard.writeText(text).then(() => {
			setCopied(which);
			window.setTimeout(() => setCopied(null), 1400);
		});
	};
	const sendUpdate = async () => {
		setPushState("sending");
		const ok = await onPush();
		setPushState(ok ? "sent" : "err");
		window.setTimeout(() => setPushState("idle"), 2400);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "card p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "kicker",
				children: "Fire-TV-App"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-pretty text-sm text-muted",
				children: "Den Monitor-Link einmal eintragen. Er bleibt nach einem Update erhalten. Eine neue Version startest du auf dem Stick über „App aktualisieren“."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "kicker mb-2 mt-4",
				children: "Monitor-Link"
			}),
			feedUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "break-all text-sm font-medium",
				children: feedUrl
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted",
				children: "Link wird erzeugt …"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 flex flex-wrap gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "btn",
					disabled: !feedUrl,
					onClick: () => copy(feedUrl, "link"),
					children: copied === "link" ? "Kopiert" : "Monitor-Link kopieren"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "btn btn-ghost",
					disabled: !feedUrl || pushState === "sending",
					onClick: () => void sendUpdate(),
					children: pushState === "sending" ? "Wird gesendet …" : pushState === "sent" ? "An Stick gesendet ✓" : pushState === "err" ? "Erneut senden" : "Update an Stick senden"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "kicker mb-2 mt-5",
				children: "Dein APK-Link"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-pretty text-sm text-muted",
				children: "Dieser Link gehört zu deiner Küche und bleibt nach jedem Update gleich. Auf dem Stick: Zurück-Taste (wo der Link eingetragen wird), dann „App aktualisieren“."
			}),
			apk ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 break-all text-sm font-medium",
				children: apk
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-muted",
				children: apkError ?? "Link wird erzeugt …"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "btn mt-3",
				disabled: !apk,
				onClick: () => copy(apk, "apk"),
				children: copied === "apk" ? "Kopiert" : "APK-Link kopieren"
			}),
			apkError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "btn btn-ghost mt-2",
				onClick: loadApk,
				children: "Nochmal versuchen"
			}) : null
		]
	});
}
function when(iso, tz) {
	if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
		const [y, m, d] = iso.split("-").map(Number);
		return `${new Date(y, (m || 1) - 1, d || 1).toLocaleDateString("de-DE", {
			weekday: "short",
			day: "2-digit",
			month: "2-digit"
		})} · Ganztägig`;
	}
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return iso;
	return date.toLocaleString("de-DE", {
		timeZone: tz,
		weekday: "short",
		day: "2-digit",
		month: "2-digit",
		hour: "2-digit",
		minute: "2-digit"
	});
}
function CalendarPane({ herd }) {
	const snap = herd.snap;
	const [title, setTitle] = (0, import_react.useState)("");
	const [at, setAt] = (0, import_react.useState)("");
	const [allDay, setAllDay] = (0, import_react.useState)(false);
	const orderedEvents = [...snap.events].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "card p-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "kicker",
					children: "Eigener Termin"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					className: "field mt-3",
					value: title,
					placeholder: "Was steht an",
					onChange: (event) => setTitle(event.target.value)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2 flex flex-wrap items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: cn("chip", allDay && "chip-on"),
						onClick: () => {
							setAllDay((prev) => !prev);
							setAt("");
						},
						children: "Ganztägig"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: "field flex-1",
						type: allDay ? "date" : "datetime-local",
						value: at,
						onChange: (event) => setAt(event.target.value)
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "btn mt-3",
					onClick: () => {
						if (!title.trim() || !at) return;
						const startsAt = allDay ? at.slice(0, 10) : new Date(at).toISOString();
						herd.addEvent(title.trim(), startsAt, "");
						setTitle("");
						setAt("");
					},
					children: "Eintragen"
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "card p-4",
			children: [orderedEvents.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted",
				children: "Noch keine eigenen Termine. Der iCloud-Kalender kommt über Verbindung."
			}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "flex flex-col gap-3",
				children: orderedEvents.map((event) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "flex items-start justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-medium",
						children: event.title
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted",
						children: when(event.startsAt, snap.board.tz)
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "btn-quiet",
						"aria-label": "Termin entfernen",
						onClick: () => void herd.removeEvent(event.id),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-4" })
					})]
				}, event.id))
			})]
		})]
	});
}
function LookPane({ herd }) {
	const look = herd.snap.board.prefs.look;
	const tools = herd.snap.board.prefs.tools;
	const [photo, setPhoto] = (0, import_react.useState)(look?.photoUrl ?? "");
	const [anchor] = (0, import_react.useState)(() => (/* @__PURE__ */ new Date()).toISOString());
	const place = look?.photoPlace ?? "off";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "preview-frame h-72 overflow-hidden",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "preview-label",
					children: "Monitor"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MonitorView, {
					herd,
					embedded: true,
					quiet: true,
					anchor
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "card p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "kicker",
						children: "Design"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-muted",
						children: "Zwölf Anordnungen. Die Vorschau und der Stick wechseln sofort."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3 flex flex-wrap gap-2",
						children: MONITOR_LAYOUTS.filter((item) => item.id !== "frei").map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: cn("chip", normalizeMonitor(look?.monitor) === item.id && "chip-on"),
							onClick: () => void herd.saveBoard({ look: { monitor: item.id } }),
							children: item.name
						}, item.id))
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SizeEditor, { herd }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SolixDesign, { herd }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "card p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "kicker",
						children: "Hintergrund"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 flex flex-wrap gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: cn("chip", place === "off" && "chip-on"),
							onClick: () => void herd.saveBoard({ look: { photoPlace: "off" } }),
							children: "Aus"
						}), STOCK_THEMES.map((theme) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: cn("chip", place !== "off" && look?.slideTheme === theme.id && "chip-on"),
							onClick: () => void herd.saveBoard({ look: {
								slideTheme: theme.id,
								photoPlace: "background"
							} }),
							children: theme.name
						}, theme.id))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3 flex flex-wrap gap-2",
						children: [
							30,
							60,
							300
						].map((seconds) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: cn("chip", (look?.slideSeconds ?? 30) === seconds && "chip-on"),
							onClick: () => void herd.saveBoard({ look: { slideSeconds: seconds } }),
							children: seconds < 60 ? `${seconds} Sek.` : `${seconds / 60} Min.`
						}, seconds))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: "field mt-3",
						value: photo,
						placeholder: "Adresse eines eigenen Bildes",
						onChange: (event) => setPhoto(event.target.value)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "btn mt-3",
						onClick: () => void herd.saveBoard({ look: {
							slideTheme: "eigen",
							photoUrl: photo.trim(),
							photoPlace: "background"
						} }),
						children: "Eigenes Bild"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "card p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "kicker",
					children: "Kalender"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-3 flex flex-wrap gap-2",
					children: [[
						1,
						2,
						7,
						14
					].map((days) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: cn("chip", (look?.days ?? 2) === days && "chip-on"),
						onClick: () => void herd.saveBoard({ look: { days } }),
						children: days === 1 ? "Heute" : days === 2 ? "2 Tage" : `${days} Tage`
					}, days)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: cn("chip", look?.allDay !== false && "chip-on"),
						onClick: () => void herd.saveBoard({ look: { allDay: look?.allDay === false } }),
						children: "Ganztags"
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "card p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "kicker",
					children: "Sichtbar"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-3 flex flex-wrap gap-2",
					children: TOOLS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: cn("chip", tools?.[item.key] !== false && "chip-on"),
						onClick: () => void herd.saveBoard({ tools: { [item.key]: tools?.[item.key] === false } }),
						children: item.label
					}, item.key))
				})]
			})
		]
	});
}
function SizeEditor({ herd }) {
	const look = herd.snap.board.prefs.look;
	const slots = normalizeSlots(look?.slots);
	const shown = BLOCKS.filter((item) => [
		"clock",
		"date",
		"weather",
		"calendar",
		"solix"
	].includes(item.id));
	const patch = (id, size) => {
		const next = {
			...slots,
			[id]: {
				...slots[id],
				size
			}
		};
		herd.saveBoard({ look: { slots: next } });
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "card p-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "kicker",
			children: "Größe"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-3 flex flex-col gap-2",
			children: shown.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm",
					children: item.name
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex gap-1",
					children: [
						"xs",
						"s",
						"m",
						"l"
					].map((size) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: cn("chip", slots[item.id].size === size && "chip-on"),
						onClick: () => patch(item.id, size),
						children: size === "xs" ? "Mini" : size === "s" ? "Klein" : size === "l" ? "Groß" : "Mittel"
					}, size))
				})]
			}, item.id))
		})]
	});
}
function SolixDesign({ herd }) {
	const look = herd.snap.board.prefs.look;
	const current = normalizeSolixChart(look?.solixChart);
	const hint = SOLIX_CHARTS.find((item) => item.id === current)?.hint;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "card p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "kicker",
				children: "Solix"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-muted",
				children: hint
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-3 flex flex-wrap gap-2",
				children: SOLIX_CHARTS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: cn("chip", current === item.id && "chip-on"),
					onClick: () => void herd.saveBoard({ look: { solixChart: item.id } }),
					children: item.name
				}, item.id))
			}),
			herd.solix?.ok ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-3",
				children: current === "fluss" ? null : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SolixViz, {
					now: herd.solix,
					chart: current
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-sm text-muted",
				children: herd.solix?.error ?? "Solix-Daten werden jede Sekunde geladen."
			})
		]
	});
}
function MorePane({ herd }) {
	const board = herd.snap.board;
	const [city, setCity] = (0, import_react.useState)("");
	const [hits, setHits] = (0, import_react.useState)([]);
	const [ics, setIcs] = (0, import_react.useState)(board.icsUrl);
	const [solixUrl, setSolixUrl] = (0, import_react.useState)(board.prefs.solix?.jsonUrl ?? "");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FireTvLink, {
				feedUrl: herd.feedLink,
				boardId: herd.snap?.board.id ?? "",
				code: herd.snap?.board.code ?? "",
				onPush: herd.pushFeed
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "card p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "kicker",
						children: "Ort"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-muted",
						children: board.city || "Noch kein Ort"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: "field mt-3",
						value: city,
						placeholder: "Stadt suchen",
						onChange: (event) => {
							const value = event.target.value;
							setCity(value);
							if (value.trim().length < 2) {
								setHits([]);
								return;
							}
							fetchCities({ data: { query: value.trim() } }).then(setHits).catch(() => setHits([]));
						}
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "mt-2",
						children: hits.map((hit) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "btn-quiet w-full py-2 text-left",
							onClick: () => {
								setCity("");
								setHits([]);
								herd.saveBoard({
									city: hit.city,
									lat: hit.lat,
									lon: hit.lon,
									tz: hit.tz
								});
							},
							children: hit.city
						}) }, `${hit.city}-${hit.lat}`))
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "card p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "kicker",
						children: "Kalender"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: "field mt-3",
						value: ics,
						placeholder: "Öffentlicher iCloud-Link",
						onChange: (event) => setIcs(event.target.value)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "btn mt-3",
						onClick: () => void herd.saveBoard({ icsUrl: ics }).then(() => herd.refreshLive()),
						children: "Kalender speichern"
					}),
					herd.feed?.error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-alert",
						children: herd.feed.error
					}) : null,
					board.icsUrl && !herd.feed?.error && herd.feed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-muted",
						children: herd.feed.events.length === 0 ? "Keine Termine im Link." : `${herd.feed.events.length} Termine synchronisiert.`
					}) : null
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "card p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "kicker",
						children: "Solix"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: "field mt-3",
						value: solixUrl,
						placeholder: "https://solix-live.onrender.com/",
						onChange: (event) => setSolixUrl(event.target.value)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "btn mt-3",
						onClick: () => void herd.saveBoard({ solix: { jsonUrl: solixUrl.trim() } }),
						children: "Solix speichern"
					}),
					herd.solix?.error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-alert",
						children: herd.solix.error
					}) : null,
					herd.solix?.ok ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-2 text-sm text-muted",
						children: [
							"Akku ",
							herd.solix.soc == null ? "ohne Prozent" : `${Math.round(herd.solix.soc)} %`,
							"."
						]
					}) : null
				]
			})
		]
	});
}
function Home() {
	const herd = useHerd();
	const [mode, setMode] = (0, import_react.useState)("monitor");
	const [anchor] = (0, import_react.useState)(() => (/* @__PURE__ */ new Date()).toISOString());
	const snap = herd.snap;
	const night = useNight(snap?.board.prefs.theme ?? "auto", snap?.board.tz ?? "Europe/Berlin");
	if (mode === "remote") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative min-h-dvh",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RemoteView, { herd }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			className: "btn btn-ghost fixed top-4 right-28 z-30 min-h-9 px-3 text-sm",
			onClick: () => setMode("monitor"),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, { className: "size-4" }), "Monitor"]
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("shell flex min-h-dvh flex-col", night && "night"),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "flex items-center justify-between gap-4 px-5 pt-4 pb-1",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "kicker",
					children: "Küchenmonitor"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-3xl italic leading-tight",
					children: snap?.board.name || "Herd"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-3",
				children: [snap ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-right",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-medium",
						children: snap.board.city || "Küche"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-mono text-xs tracking-wider text-muted",
						children: snap.board.code
					})]
				}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					className: "btn btn-ghost min-h-9 px-3 text-sm",
					onClick: () => setMode("remote"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Smartphone, { className: "size-4" }), "iPhone"]
				})]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex-1",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MonitorView, {
				herd,
				anchor,
				onRemote: () => setMode("remote")
			})
		})]
	});
}
export { Home as component };
