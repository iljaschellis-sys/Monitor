import { CalendarDays, CloudSun, SunMedium } from "lucide-react";
import { format } from "date-fns";
import { de } from "date-fns/locale";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { mergeAgenda, manualToLive } from "@/lib/agenda";
import { DEFAULT_TOOLS, type LiveEvent, type SolixNow, type Tools } from "@/lib/board-types";
import { cn } from "@/lib/cn";
import { eventSortKey, eventYmd, isUpcoming, pad2, sourceLabel, weatherLabel, whenLabel, zonedParts, addDaysYmd } from "@/lib/format";
import { normalizeMonitor, normalizeSlots, normalizeSolixChart, shellLook } from "@/lib/look";
import type { BlockId } from "@/lib/board-types";
import type { Herd } from "@/lib/use-herd";
import { useNight } from "@/lib/use-herd";
import { WeatherMark } from "@/components/weather-mark";
import { SilkAwake } from "@/components/silk-awake";
import { MonitorStage } from "@/components/monitor-stage";
import { SolixViz } from "@/components/solix-viz";
import { stockTheme } from "@/lib/stock";

function useNow(anchor: string, ms = 1000) {
  const [now, setNow] = useState(() => new Date(anchor));
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), ms);
    return () => window.clearInterval(id);
  }, [ms]);
  return now;
}

export function MonitorView({
  herd,
  embedded,
  onRemote,
  anchor,
  locked,
}: {
  herd: Herd;
  embedded?: boolean;
  onRemote?: () => void;
  anchor: string;
  locked?: boolean;
  quiet?: boolean;
}) {
  const snap = herd.snap;
  const now = useNow(anchor, 30_000);
  const night = useNight(snap?.board.prefs.theme ?? "auto", snap?.board.tz ?? "Europe/Berlin");
  const place = snap?.board.prefs.look?.photoPlace ?? "off";
  const ownPhoto = safePhoto(snap?.board.prefs.look?.photoUrl ?? "");
  const themeId = snap?.board.prefs.look?.slideTheme === "eigen" ? "eigen" : stockTheme(snap?.board.prefs.look?.slideTheme).id;
  const slides = useMemo(() => {
    if (place === "off") return [] as string[];
    if (themeId === "eigen") return ownPhoto ? [ownPhoto] : [];
    return stockTheme(themeId).shots;
  }, [place, themeId, ownPhoto]);
  const slide = useSlide(slides, snap?.board.prefs.look?.slideSeconds ?? 30);

  if (!snap) {
    return <div className={cn("shell min-h-full", night && "night")} />;
  }

  const zone = zonedParts(snap.board.tz, now);
  const prefs = snap.board.prefs;
  const look = prefs.look;
  const tools: Tools = { ...DEFAULT_TOOLS, ...prefs.tools };
  const agenda = mergeAgenda(
    [manualToLive(snap.events), herd.feed?.events ?? [], prefs.google ? (herd.google?.events ?? []) : []],
    snap.board.tz,
    now,
    { days: look?.days ?? 2, allDay: look?.allDay !== false },
  );
  const dateLabel = format(new Date(zone.year, zone.month - 1, zone.day), "EEEE, d. MMMM yyyy", { locale: de });
  const hour12 = look?.hour12 === true;
  const photo = place !== "off" && slide ? slide : look?.background === "photo" ? ownPhoto : "";
  const layout = normalizeMonitor(look?.monitor);
  const stageLayout = layout === "frei" ? "spalte" : layout;
  const slots = normalizeSlots(look?.slots);
  const chart = normalizeSolixChart(look?.solixChart);
  const sizeOf = (id: BlockId) => `slot-${slots[id].size}`;

  return (
    <div
      className={cn("stage", locked ? "fixed inset-0 z-10" : "relative min-h-dvh", embedded ? "h-full" : "lg:h-dvh", shellLook(look, night))}
      data-layout={stageLayout}
      style={photo ? { backgroundImage: `linear-gradient(rgba(12,10,8,.42), rgba(12,10,8,.55)), url("${photo}")` } : undefined}
    >
      {locked ? <SilkAwake /> : null}
      {tools.clock ? (
        <section className={cn("zone zone-clock", sizeOf("clock"))}>
          <LiveClock tz={snap.board.tz} anchor={anchor} hour12={hour12} seconds={look?.seconds === true} />
        </section>
      ) : null}
      {tools.date ? (
        <section className={cn("zone zone-date", sizeOf("date"))}>
          <p className="zone-tag"><CalendarDays className="size-4" /> Datum</p>
          <p className="dak-date" suppressHydrationWarning>{dateLabel}</p>
        </section>
      ) : null}
      {tools.weather ? (
        <section className={cn("zone zone-weather", sizeOf("weather"))}>
          <p className="zone-tag"><CloudSun className="size-4" /> Wetter</p>
          {herd.weather ? (
            <>
              <p className="dak-meta">{herd.weather.wind} km/h · {herd.weather.low}°–{herd.weather.high}°</p>
              <p className="dak-temp">
                {herd.weather.temp}°
                <WeatherMark code={herd.weather.code} className="dak-mark" />
              </p>
              <p className="dak-meta">{weatherLabel(herd.weather.code)}</p>
            </>
          ) : (
            <p className="dak-meta">{snap.board.city}</p>
          )}
        </section>
      ) : null}
      {tools.solix ? (
        <section className={cn("zone zone-solix", sizeOf("solix"))}>
          <p className="zone-tag"><SunMedium className="size-4" /> Solix</p>
          {!herd.solix?.ok ? (
            <p className="flow-wait">{herd.solix?.error ?? "Solix wird geladen"}</p>
          ) : chart === "fluss" ? (
            <SolixFlow now={herd.solix} />
          ) : (
            <SolixViz now={herd.solix} chart={chart} />
          )}
        </section>
      ) : null}
      {tools.calendar ? (
        <section className={cn("zone zone-cal", sizeOf("calendar"))}>
          <p className="zone-tag"><CalendarDays className="size-4" /> Kalender</p>
          {agenda.length === 0 ? (
            <p className="dak-empty">{herd.feed?.error ?? "Keine Termine"}</p>
          ) : (
            <DakAgenda events={agenda} timeZone={snap.board.tz} now={now} hour12={hour12} />
          )}
        </section>
      ) : null}
    </div>
  );
}


function LiveClock({ tz, anchor, hour12, seconds }: { tz: string; anchor: string; hour12: boolean; seconds: boolean }) {
  const now = useNow(anchor, seconds ? 1000 : 30_000);
  const zone = zonedParts(tz, now);
  let hour = zone.hour;
  let meridian = "";
  if (hour12) {
    meridian = hour >= 12 ? " nachm." : " vorm.";
    hour = hour % 12;
    if (hour === 0) hour = 12;
  }
  return (
    <p className="clock-face dak-time" suppressHydrationWarning>
      {pad2(hour)}
      <span>:</span>
      {pad2(zone.minute)}
      {seconds ? <span className="dak-sec">{pad2(zone.second)}</span> : null}
      {meridian ? <span className="dak-sec">{meridian}</span> : null}
    </p>
  );
}

function powerText(value: number | null) {
  if (value == null) return "–";
  const abs = Math.abs(value);
  if (abs >= 1000) return `${(abs / 1000).toFixed(1).replace(".", ",")} kW`;
  return `${Math.round(abs)} W`;
}

function SolixFlow({ now }: { now: SolixNow | null }) {
  if (!now?.ok) return <p className="flow-wait">{now?.error ?? "Solix wird geladen"}</p>;
  const gridOut = (now.gridW ?? 0) < -40;
  const strings = [now.pv1W, now.pv2W, now.pv3W, now.pv4W].flatMap((value, index) =>
    value == null ? [] : [`PV${index + 1} ${powerText(value)}`],
  );
  const extra = [
    now.totalKwh == null ? "" : `${Math.round(now.totalKwh)} kWh`,
    now.savedEur == null ? "" : `${Math.round(now.savedEur)} €`,
  ].filter(Boolean);
  return (
    <div className="flow">
      <div className="flow-top">
        <div>
          <p>Solarbetrieb</p>
          <b>{powerText(now.solarW)}</b>
        </div>
        <div className="flow-end">
          <p>Hauslast</p>
          <b>{powerText(now.homeW)}</b>
        </div>
      </div>
      <FlowHouse battery={now.batteryW ?? 0} solar={now.solarW ?? 0} home={now.homeW ?? 0} grid={now.gridW ?? 0} />
      <div className="flow-top">
        <div>
          <p>Solarbank</p>
          <b>
            {now.soc == null ? "–" : `${Math.round(now.soc)} %`} · {powerText(now.batteryW)}
          </b>
        </div>
        <div className="flow-end">
          <p>{gridOut ? "Einspeisung" : "Aus Netz"}</p>
          <b>{powerText(now.gridW)}</b>
        </div>
      </div>
      {strings.length || extra.length ? <p className="flow-extra">{[...strings, ...extra].join(" · ")}</p> : null}
    </div>
  );
}

function FlowHouse({ solar, home, battery, grid }: { solar: number; home: number; battery: number; grid: number }) {
  const on = (value: number) => Math.abs(value) > 30;
  return (
    <svg className="flow-house" viewBox="0 0 640 250" role="img" aria-label="Energiefluss">
      <ellipse cx="320" cy="228" rx="250" ry="16" fill="rgba(255,255,255,.28)" />
      <path d="M468 132 H600 V214 H468 Z" fill="#dfe7f0" />
      <path d="M478 148 H590 V206 H478 Z" fill="#c9d4e2" />
      <path d="M78 132 H468 V220 H78 Z" fill="#f7fafc" />
      <path d="M78 156 H468 M78 180 H468 M78 204 H468" stroke="#e4ebf2" strokeWidth="2" />
      <path d="M58 134 L268 58 L468 134 Z" fill="#2a3340" />
      <path d="M468 134 L548 96 L610 134 Z" fill="#2a3340" />
      <g fill="#141a22">
        <rect x="118" y="86" width="34" height="18" transform="rotate(-16 135 95)" />
        <rect x="162" y="74" width="34" height="18" transform="rotate(-16 179 83)" />
        <rect x="206" y="62" width="34" height="18" transform="rotate(-16 223 71)" />
        <rect x="500" y="104" width="28" height="14" transform="rotate(16 514 111)" />
      </g>
      <path d="M300 108 L352 84 L404 108 V134 H300 Z" fill="#f7fafc" />
      <rect x="338" y="104" width="22" height="22" rx="2" fill="#ffe3a8" />
      <rect x="108" y="158" width="42" height="48" rx="2" fill="#ffe3a8" />
      <rect x="164" y="158" width="28" height="48" rx="2" fill="#ffe7c2" />
      <rect x="390" y="156" width="34" height="52" rx="2" fill="#d7e4f4" />
      <rect x="286" y="196" width="40" height="20" rx="3" fill="#1c2430" />
      <rect x="288" y="212" width="36" height="4" fill="#d7a15a" />
      <line className={on(solar) ? "flow-live" : ""} x1="210" y1="92" x2="210" y2="168" stroke="#f2c14e" strokeWidth="3" />
      <line className={on(home) ? "flow-live" : ""} x1="470" y1="110" x2="470" y2="168" stroke="#7eb6ff" strokeWidth="3" />
      <line className={on(battery) ? "flow-live" : ""} x1="306" y1="168" x2="306" y2="196" stroke="#7ddec8" strokeWidth="3" />
      <line className={on(grid) ? "flow-live" : ""} x1="520" y1="190" x2="580" y2="214" stroke="#9db7d8" strokeWidth="3" />
      <rect x="262" y="146" width="72" height="26" rx="13" fill="#243041" />
      <text x="298" y="164" textAnchor="middle" fill="#fff" fontSize="14" fontFamily="sans-serif">
        {powerText(battery)}
      </text>
    </svg>
  );
}

function DakAgenda({
  events,
  timeZone,
  now,
  hour12,
}: {
  events: LiveEvent[];
  timeZone: string;
  now: Date;
  hour12: boolean;
}) {
  const today = zonedParts(timeZone, now).ymd;
  const tomorrow = addDaysYmd(today, 1);
  const groups = new Map<string, LiveEvent[]>();
  for (const event of events) {
    if (!isUpcoming(event, timeZone, now)) continue;
    const key = eventYmd(event, timeZone) || today;
    if (key < today) continue;
    const list = groups.get(key) ?? [];
    list.push(event);
    groups.set(key, list);
  }
  const upcoming = [...groups.values()]
    .flat()
    .sort((a, b) => eventSortKey(a, timeZone) - eventSortKey(b, timeZone) || a.title.localeCompare(b.title));
  const nextKey =
    upcoming.find((event) => {
      const allDay = event.allDay || /^\d{4}-\d{2}-\d{2}$/.test(event.start);
      if (allDay) return false;
      const start = new Date(event.start);
      return !Number.isNaN(start.getTime()) && start.getTime() >= now.getTime();
    }) ?? upcoming[0];
  if (groups.size === 0) return <p className="dak-empty">Keine kommenden Termine</p>;
  let lastMonth = "";
  return (
    <div>
      {[...groups.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([ymd, items]) => {
        const date = new Date(Number(ymd.slice(0, 4)), Number(ymd.slice(5, 7)) - 1, Number(ymd.slice(8, 10)));
        const month = format(date, "LLLL yyyy", { locale: de });
        const showMonth = month !== lastMonth;
        lastMonth = month;
        const day = Number(ymd.slice(8, 10));
        const name = ymd === today ? "Heute" : ymd === tomorrow ? "Morgen" : format(date, "EEEE", { locale: de });
        const monthShort = format(date, "MMM", { locale: de });
        const ordered = [...items].sort(
          (a, b) => eventSortKey(a, timeZone) - eventSortKey(b, timeZone) || a.title.localeCompare(b.title),
        );
        return (
          <section key={ymd}>
            {showMonth ? <p className="dak-month">{month}</p> : null}
            <h3 className="dak-day">
              <b>{day}</b>
              <span>
                {name}
                <i>{monthShort}</i>
              </span>
            </h3>
            {ordered.map((event) => {
              const allDay = event.allDay || /^\d{4}-\d{2}-\d{2}$/.test(event.start);
              const next = nextKey && event.id === nextKey.id && event.source === nextKey.source;
              return (
                <div key={`${event.source}-${event.id}`} className={cn("dak-row", next && "dak-next")}>
                  <span className="dak-pill">{allDay ? "Ganztägig" : clockOf(event, timeZone, hour12)}</span>
                  <span className="min-w-0 flex-1 truncate">{event.title}</span>
                  {next ? <span className="dak-next-badge">Nächster</span> : null}
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

function useSlide(urls: string[], seconds: number) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    setIndex(0);
  }, [urls]);
  useEffect(() => {
    if (urls.length < 2) return;
    const id = window.setInterval(() => setIndex((value) => (value + 1) % urls.length), Math.max(10, seconds) * 1000);
    return () => window.clearInterval(id);
  }, [urls, seconds]);
  return urls[index] ?? "";
}

function untilLabel(event: LiveEvent, now: Date): string {
  const start = new Date(event.start);
  const mins = Math.round((start.getTime() - now.getTime()) / 60_000);
  if (Number.isNaN(mins)) return "";
  if (mins <= 1 && mins >= -20) return "jetzt";
  if (mins < 0) return "vorbei";
  if (mins < 60) return `in ${mins} Min`;
  const hours = Math.floor(mins / 60);
  const rest = mins % 60;
  if (hours < 24) return rest ? `in ${hours} Std ${rest}` : `in ${hours} Std`;
  const days = Math.round(hours / 24);
  return days === 1 ? "morgen" : `in ${days} Tagen`;
}

function safePhoto(raw: string): string {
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

const BLOCKS: { key: keyof Tools; label: string }[] = [
  { key: "clock", label: "Uhr" },
  { key: "date", label: "Datum" },
  { key: "week", label: "Woche" },
  { key: "weather", label: "Wetter" },
  { key: "rain", label: "Regen" },
  { key: "calendar", label: "Kalender" },
  { key: "allday", label: "Ganztägig" },
  { key: "nextUp", label: "Nächstes" },
  { key: "countdown", label: "Countdown" },
  { key: "note", label: "Hinweis" },
  { key: "solix", label: "Solix" },
];

function ToolSwitch({ tools, onToggle }: { tools: Tools; onToggle: (key: keyof Tools) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="absolute top-3 right-3 z-20 flex flex-col items-end gap-2">
      <button type="button" className="btn btn-ghost" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        Anzeige
      </button>
      {open ? (
        <div className="card flex max-w-xs flex-wrap justify-end gap-2 p-3">
          {BLOCKS.map((tool) => (
            <button
              key={tool.key}
              type="button"
              aria-pressed={tools[tool.key]}
              className={cn("chip", tools[tool.key] && "chip-on")}
              onClick={() => onToggle(tool.key)}
            >
              {tool.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function clockOf(event: LiveEvent, timeZone: string, hour12: boolean): string {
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

function dayTitle(ymd: string, today: string): string {
  const [year, month, day] = ymd.split("-").map(Number);
  const date = new Date(year, (month || 1) - 1, day || 1);
  const short = format(date, "d. MMM", { locale: de });
  if (ymd === today) return `Heute, ${short}`;
  if (ymd === addDaysYmd(today, 1)) return `Morgen, ${short}`;
  return format(date, "EEEE, d. MMM", { locale: de });
}

function CalendarBoard({
  events,
  timeZone,
  now,
  layout,
  hour12,
  showMeta,
}: {
  events: LiveEvent[];
  timeZone: string;
  now: Date;
  layout: "day" | "list" | "blocks";
  hour12: boolean;
  showMeta: boolean;
}) {
  const today = zonedParts(timeZone, now).ymd;
  if (layout === "list") {
    return (
      <ul className="flex flex-col">
        {events.map((event) => (
          <li key={`${event.source}-${event.id}`} className="cal-row">
            <span className="cal-time">{clockOf(event, timeZone, hour12)}</span>
            <span className="min-w-0">
              <span className="block truncate font-medium">{event.title}</span>
              <span className="block text-sm text-muted">{whenLabel(event, timeZone, now)}</span>
            </span>
          </li>
        ))}
      </ul>
    );
  }

  const groups = new Map<string, LiveEvent[]>();
  for (const event of events) {
    if (!isUpcoming(event, timeZone, now)) continue;
    const key = eventYmd(event, timeZone) || today;
    if (key < today) continue;
    const list = groups.get(key) ?? [];
    list.push(event);
    groups.set(key, list);
  }

  const sortedGroups = [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));

  return (
    <div className="flex flex-col gap-4">
      {sortedGroups.map(([ymd, items]) => {
        const ordered = [...items].sort(
          (a, b) => eventSortKey(a, timeZone) - eventSortKey(b, timeZone) || a.title.localeCompare(b.title),
        );
        return (
          <section key={ymd}>
            <h3 className="cal-day">{dayTitle(ymd, today)}</h3>
            <ul className="mt-1 flex flex-col">
              {ordered.map((event) => {
                const allDay = event.allDay || /^\d{4}-\d{2}-\d{2}$/.test(event.start);
                return (
                  <li key={`${event.source}-${event.id}`} className={layout === "blocks" ? "cal-block" : "cal-row"}>
                    <span className="cal-time">{allDay ? "Ganztägig" : clockOf(event, timeZone, hour12)}</span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{event.title}</span>
                      {showMeta && (event.place || event.source !== "tafel") ? (
                        <span className="block truncate text-sm text-muted">
                          {sourceLabel(event.source)}
                          {event.place ? ` · ${event.place}` : ""}
                        </span>
                      ) : null}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
