import {
  BellRing,
  CalendarDays,
  Camera,
  Clock3,
  CloudSun,
  RefreshCw,
  SunMedium,
  Video,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import Hls from "hls.js";
import { format } from "date-fns";
import { de } from "date-fns/locale";
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { mergeAgenda, manualToLive } from "@/lib/agenda";
import {
  DEFAULT_PREFS,
  DEFAULT_TOOLS,
  type BlockId,
  type LiveEvent,
  type SolixNow,
  type Tools,
} from "@/lib/board-types";
import { cn } from "@/lib/cn";
import { computeDisplayFit, type DisplayFit, type DisplayFormat } from "@/lib/display-fit";
import {
  addDaysYmd,
  eventSortKey,
  eventYmd,
  isUpcoming,
  pad2,
  weatherLabel,
  zonedParts,
} from "@/lib/format";
import {
  normalizeMonitor,
  normalizeSlots,
  normalizeSolixChart,
  normalizeVariation,
} from "@/lib/look";
import type { Herd } from "@/lib/use-herd";
import {
  DOORBELL_DEFAULT_DURATION_SEC,
  safeDoorbellEmbedUrl,
  safeDoorbellImageUrl,
  safeDoorbellStreamUrl,
  type DoorbellEvent,
} from "@/lib/doorbell";
import { WeatherMark } from "@/components/weather-mark";
import { SilkAwake } from "@/components/silk-awake";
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

function useStageFit(
  ref: React.RefObject<HTMLDivElement | null>,
  embedded?: boolean,
): DisplayFit {
  const [fit, setFit] = useState<DisplayFit>(() =>
    computeDisplayFit(1280, 720, { embedded }),
  );

  useEffect(() => {
    if (embedded) {
      setFit(computeDisplayFit(1280, 720, { embedded: true }));
      return;
    }

    const update = () => {
      const el = ref.current;
      const w = el && el.clientWidth > 0 ? el.clientWidth : window.innerWidth;
      const h = window.innerHeight > 0 ? window.innerHeight : el?.clientHeight || 720;
      const next = computeDisplayFit(w, h);
      setFit((prev) =>
        prev.format === next.format &&
        prev.basePx === next.basePx &&
        prev.width === next.width &&
        prev.height === next.height
          ? prev
          : next,
      );
    };

    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    window.visualViewport?.addEventListener("resize", update);

    let ro: ResizeObserver | null = null;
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

export function MonitorView({
  herd,
  embedded,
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
  const stageRef = useRef<HTMLDivElement | null>(null);
  const fit = useStageFit(stageRef, embedded);
  const snap = herd.snap;
  const board = snap?.board;
  const prefs = board?.prefs ?? DEFAULT_PREFS;
  const look = prefs?.look ?? DEFAULT_PREFS.look;
  const tz = board?.tz ?? "Europe/Berlin";
  const now = useNow(anchor, 30_000);
  const place = look?.photoPlace ?? "off";
  const ownPhoto = safePhoto(look?.photoUrl ?? "");
  const themeId =
    look?.slideTheme === "eigen" ? "eigen" : stockTheme(look?.slideTheme).id;
  const slides = useMemo(() => {
    if (place === "off") return [] as string[];
    if (themeId === "eigen") return ownPhoto ? [ownPhoto] : [];
    return stockTheme(themeId).shots;
  }, [place, themeId, ownPhoto]);
  const slide = useSlide(slides, look?.slideSeconds ?? 30);

  if (!board) {
    return (
      <div
        ref={stageRef}
        className="ed-stage min-h-full"
        data-format={fit.format}
        style={{
          ["--ed-scale" as string]: String(fit.scale),
          ["--ed-base" as string]: `${fit.basePx}px`,
          fontSize: `${fit.basePx}px`,
        }}
      />
    );
  }

  const zone = zonedParts(tz, now);
  const tools: Tools = { ...DEFAULT_TOOLS, ...prefs?.tools };
  const days = look?.days ?? 2;
  const agenda = mergeAgenda(
    [
      manualToLive(snap?.events ?? []),
      herd.feed?.events ?? [],
      prefs?.google ? (herd.google?.events ?? []) : [],
    ],
    tz,
    now,
    { days, allDay: look?.allDay !== false },
  );
  const dateLabel = format(
    new Date(zone.year, zone.month - 1, zone.day),
    "EEEE, d. MMMM yyyy",
    { locale: de },
  );
  const hour12 = look?.hour12 === true;
  const showSeconds = look?.seconds !== false;
  const photo =
    place !== "off" && slide
      ? slide
      : look?.background === "photo"
        ? ownPhoto
        : "";
  const layout = normalizeMonitor(look?.monitor);
  const stageLayout = layout === "frei" ? "spalte" : layout;
  const trioBlock = look?.trioBlock === true;
  const variation = normalizeVariation(look?.surface);
  const slots = normalizeSlots(look?.slots);
  const chart = normalizeSolixChart(look?.solixChart);
  const sizeOf = (id: BlockId) => `slot-${slots[id].size}`;
  const isDarkOverride = prefs?.theme === "dark" || Boolean(photo);
  const solixEmptyText = prefs?.solix?.jsonUrl?.trim()
    ? "Solix wird geladen..."
    : "Keine Solix-Adresse hinterlegt";

  const stageClass = cn(
    "ed-stage",
    locked
      ? "fixed inset-0 z-10 overflow-hidden ed-tv-safe"
      : embedded
        ? "ed-stage-embedded h-full w-full overflow-hidden"
        : fit.format === "mobile"
          ? "relative min-h-dvh w-full overflow-y-auto"
          : "relative h-dvh w-full overflow-hidden",
    isDarkOverride && "ed-dark",
    Boolean(photo) && "ed-has-photo",
  );

  const stageStyle: CSSProperties = {
    ["--ed-scale" as string]: String(fit.scale),
    ["--ed-base" as string]: `${fit.basePx}px`,
    fontSize: `${fit.basePx}px`,
    ...(photo
      ? {
          backgroundImage: `linear-gradient(180deg, rgba(22,20,18,.52), rgba(22,20,18,.44) 45%, rgba(22,20,18,.68)), url("${photo}")`,
        }
      : {}),
  };

  if (trioBlock) {
    const showTrioHeader = tools.clock || tools.date || tools.weather;
    const singleBody = !(tools.calendar && tools.solix);
    return (
      <div
        ref={stageRef}
        className={stageClass}
        data-variation={variation}
        data-format={fit.format}
        style={stageStyle}
      >
        {locked ? <SilkAwake /> : null}
        <div className="ed-trio-stage">
          {showTrioHeader ? (
            <header className="ed-trio-block">
              {tools.clock ? (
                <div className={cn("ed-trio-item ed-trio-clock", sizeOf("clock"))}>
                  <LiveClock
                    tz={tz}
                    anchor={anchor}
                    hour12={hour12}
                    seconds={showSeconds}
                  />
                </div>
              ) : null}

              {tools.date ? (
                <div className={cn("ed-trio-item ed-trio-date", sizeOf("date"))}>
                  <h1 className="ed-hero-date" suppressHydrationWarning>
                    {dateLabel}
                  </h1>
                  <div className="ed-meta-label">
                    {board.city || "Küche"} · Küchenmonitor
                  </div>
                </div>
              ) : null}

              {tools.weather ? (
                <div className={cn("ed-trio-item ed-trio-weather", sizeOf("weather"))}>
                  <EditorialWeather
                    weather={herd.weather}
                    city={board.city}
                    compact
                  />
                </div>
              ) : null}
            </header>
          ) : (
            <div />
          )}

          <div className={cn("ed-trio-body", singleBody && "ed-trio-single")}>
            {tools.calendar ? (
              <section className={cn("ed-zone ed-zone-cal", sizeOf("calendar"))}>
                <div className="ed-meta-label">
                  <CalendarDays className="h-[1.05em] w-[1.05em] shrink-0" />
                  Kommende Termine
                </div>
                {agenda.length === 0 ? (
                  <div className="ed-loading-state">
                    {herd.feed?.error ?? "Keine kommenden Termine"}
                  </div>
                ) : (
                  <EditorialAgenda
                    events={agenda}
                    timeZone={tz}
                    now={now}
                    hour12={hour12}
                    wide
                    formatName={fit.format}
                    stageWidth={fit.width}
                  />
                )}
              </section>
            ) : null}

            {tools.solix ? (
              <section className={cn("ed-zone ed-zone-solix", sizeOf("solix"))}>
                <div className="ed-meta-label">
                  <SunMedium className="h-[1.05em] w-[1.05em] shrink-0" />
                  Energie · Solix
                </div>
                {!herd.solix?.ok ? (
                  <div className="ed-loading-state">
                    {herd.solix?.error ?? solixEmptyText}
                  </div>
                ) : (
                  <div className="ed-solix-card">
                    {chart === "fluss" ? (
                      <SolixFlow now={herd.solix} />
                    ) : (
                      <SolixViz now={herd.solix} chart={chart} />
                    )}
                  </div>
                )}
              </section>
            ) : null}
          </div>
        </div>
        {tools.doorbell !== false && herd.doorbell ? (
          <DoorbellOverlay
            event={herd.doorbell}
            tz={tz}
            onDismiss={herd.dismissDoorbell}
            embedded={embedded}
          />
        ) : null}
      </div>
    );
  }

  if (stageLayout === "spalte") {
    return (
      <div
        ref={stageRef}
        className={stageClass}
        data-variation={variation}
        data-format={fit.format}
        style={stageStyle}
      >
        {locked ? <SilkAwake /> : null}
        <div className="ed-split">
          <main
            className="ed-hero"
            style={photo ? { background: "transparent" } : undefined}
          >
            <div className="ed-hero-head">
              <div className="ed-meta-label">
                <Clock3 className="h-[1.05em] w-[1.05em] shrink-0" />
                {board.city || "Küche"} · Küchenmonitor
              </div>

              {tools.clock ? (
                <div className={cn("ed-hero-time-wrap", sizeOf("clock"))}>
                  <LiveClock
                    tz={tz}
                    anchor={anchor}
                    hour12={hour12}
                    seconds={showSeconds}
                  />
                </div>
              ) : null}

              {tools.date ? (
                <div className={sizeOf("date")}>
                  <h1 className="ed-hero-date" suppressHydrationWarning>
                    {dateLabel}
                  </h1>
                </div>
              ) : null}
            </div>

            {tools.weather ? (
              <section className={cn("ed-hero-weather", sizeOf("weather"))}>
                <div className="ed-meta-label">
                  <CloudSun className="h-[1.05em] w-[1.05em] shrink-0" />
                  Wetter
                </div>
                <EditorialWeather weather={herd.weather} city={board.city} />
              </section>
            ) : (
              <div />
            )}
          </main>

          <aside
            className="ed-sidebar"
            style={
              photo
                ? { background: "rgba(22, 20, 18, 0.84)", backdropFilter: "blur(14px)" }
                : undefined
            }
          >
            {tools.calendar ? (
              <section className={cn("ed-sidebar-block ed-sidebar-cal", sizeOf("calendar"))}>
                <div className="ed-meta-label">
                  <CalendarDays className="h-[1.05em] w-[1.05em] shrink-0" />
                  Kommende Termine
                </div>
                {agenda.length === 0 ? (
                  <div className="ed-loading-state">
                    {herd.feed?.error ?? "Keine kommenden Termine"}
                  </div>
                ) : (
                  <EditorialAgenda
                    events={agenda}
                    timeZone={tz}
                    now={now}
                    hour12={hour12}
                    wide
                    formatName={fit.format}
                    stageWidth={fit.width}
                  />
                )}
              </section>
            ) : null}

            {tools.solix ? (
              <section className={cn("ed-sidebar-block ed-sidebar-solix", sizeOf("solix"))}>
                <div className="ed-meta-label">
                  <SunMedium className="h-[1.05em] w-[1.05em] shrink-0" />
                  Energie · Solix
                </div>
                {!herd.solix?.ok ? (
                  <div className="ed-loading-state">
                    {herd.solix?.error ?? solixEmptyText}
                  </div>
                ) : (
                  <div className="ed-solix-card">
                    {chart === "fluss" ? (
                      <SolixFlow now={herd.solix} />
                    ) : (
                      <SolixViz now={herd.solix} chart={chart} />
                    )}
                  </div>
                )}
              </section>
            ) : null}
          </aside>
        </div>
        {tools.doorbell !== false && herd.doorbell ? (
          <DoorbellOverlay
            event={herd.doorbell}
            tz={tz}
            onDismiss={herd.dismissDoorbell}
            embedded={embedded}
          />
        ) : null}
      </div>
    );
  }

  const wideCal = ["leiste", "buehne", "woche", "notiz", "rahmen"].includes(stageLayout);

  return (
    <div
      ref={stageRef}
      className={stageClass}
      data-variation={variation}
      data-format={fit.format}
      style={stageStyle}
    >
      {locked ? <SilkAwake /> : null}
      <div className="ed-grid" data-layout={stageLayout}>
        {tools.clock ? (
          <section className={cn("ed-zone ed-zone-clock", sizeOf("clock"))}>
            <div className="ed-meta-label">
              <Clock3 className="h-[1.05em] w-[1.05em] shrink-0" />
              Uhrzeit
            </div>
            <LiveClock
              tz={tz}
              anchor={anchor}
              hour12={hour12}
              seconds={showSeconds}
            />
          </section>
        ) : null}

        {tools.date ? (
          <section className={cn("ed-zone ed-zone-date", sizeOf("date"))}>
            <div className="ed-meta-label">
              <CalendarDays className="h-[1.05em] w-[1.05em] shrink-0" />
              Datum
            </div>
            <p className="ed-hero-date" suppressHydrationWarning>
              {dateLabel}
            </p>
          </section>
        ) : null}

        {tools.weather ? (
          <section className={cn("ed-zone ed-zone-weather", sizeOf("weather"))}>
            <div className="ed-meta-label">
              <CloudSun className="h-[1.05em] w-[1.05em] shrink-0" />
              Wetter
            </div>
            <EditorialWeather weather={herd.weather} city={board.city} />
          </section>
        ) : null}

        {tools.solix ? (
          <section className={cn("ed-zone ed-zone-solix", sizeOf("solix"))}>
            <div className="ed-meta-label">
              <SunMedium className="h-[1.05em] w-[1.05em] shrink-0" />
              Solix
            </div>
            {!herd.solix?.ok ? (
              <div className="ed-loading-state">
                {herd.solix?.error ?? solixEmptyText}
              </div>
            ) : chart === "fluss" ? (
              <SolixFlow now={herd.solix} />
            ) : (
              <SolixViz now={herd.solix} chart={chart} />
            )}
          </section>
        ) : null}

        {tools.calendar ? (
          <section className={cn("ed-zone ed-zone-cal", sizeOf("calendar"))}>
            <div className="ed-meta-label">
              <CalendarDays className="h-[1.05em] w-[1.05em] shrink-0" />
              Kalender
            </div>
            {agenda.length === 0 ? (
              <div className="ed-loading-state">
                {herd.feed?.error ?? "Keine kommenden Termine"}
              </div>
            ) : (
              <EditorialAgenda
                events={agenda}
                timeZone={tz}
                now={now}
                hour12={hour12}
                wide={wideCal || fit.format === "portrait"}
                formatName={fit.format}
                stageWidth={fit.width}
              />
            )}
          </section>
        ) : null}
      </div>
      {tools.doorbell !== false && herd.doorbell ? (
        <DoorbellOverlay
          event={herd.doorbell}
          tz={tz}
          onDismiss={herd.dismissDoorbell}
          embedded={embedded}
        />
      ) : null}
    </div>
  );
}

function EditorialWeather({
  weather,
  city,
  compact,
}: {
  weather: Herd["weather"];
  city: string;
  compact?: boolean;
}) {
  if (!weather) {
    return (
      <div className="ed-weather-details">
        <span className="ed-weather-city">{city || "Berlin"}</span> · Wetter wird geladen …
      </div>
    );
  }
  return (
    <div className="ed-weather-widget">
      <div className="ed-temp-val">
        {weather.temp}°
        <WeatherMark code={weather.code} className="ed-wmark" />
      </div>
      <div className="ed-weather-details tabular-nums">
        {compact ? (
          <>
            <span className="ed-weather-city">{weatherLabel(weather.code)}</span> · {weather.low}°–{weather.high}°
            <br />
            {weather.wind} km/h Wind
            {weather.rainChance != null ? ` · ${weather.rainChance}% Regen` : ""}
          </>
        ) : (
          <>
            <span className="ed-weather-city">{city || "Berlin"}</span> · {weatherLabel(weather.code)}
            <br />
            {weather.low}°–{weather.high}° · {weather.wind} km/h
            {weather.rainChance != null ? ` · ${weather.rainChance}% Regen` : ""}
          </>
        )}
      </div>
    </div>
  );
}

function LiveClock({
  tz,
  anchor,
  hour12,
  seconds,
}: {
  tz: string;
  anchor: string;
  hour12: boolean;
  seconds: boolean;
}) {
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
    <p className="ed-hero-time" suppressHydrationWarning>
      <span>
        {pad2(hour)}:{pad2(zone.minute)}
      </span>
      {seconds ? <span className="ed-hero-sec">{pad2(zone.second)}</span> : null}
      {meridian ? <span className="ed-hero-sec">{meridian}</span> : null}
    </p>
  );
}

function EditorialAgenda({
  events,
  timeZone,
  now,
  hour12,
  wide,
  formatName,
  stageWidth,
}: {
  events: LiveEvent[];
  timeZone: string;
  now: Date;
  hour12: boolean;
  wide?: boolean;
  formatName?: DisplayFormat;
  stageWidth?: number;
}) {
  const today = zonedParts(timeZone, now).ymd;
  const tomorrow = addDaysYmd(today, 1);

  const groups = useMemo(() => {
    const map = new Map<string, LiveEvent[]>();
    for (const event of events) {
      if (!isUpcoming(event, timeZone, now)) continue;
      const key = eventYmd(event, timeZone) || today;
      if (key < today) continue;
      const list = map.get(key) ?? [];
      list.push(event);
      map.set(key, list);
    }
    return map;
  }, [events, timeZone, now, today]);

  const upcoming = useMemo(
    () =>
      [...groups.values()]
        .flat()
        .sort(
          (a, b) =>
            eventSortKey(a, timeZone) - eventSortKey(b, timeZone) ||
            a.title.localeCompare(b.title),
        ),
    [groups, timeZone],
  );

  if (groups.size === 0) {
    return <div className="ed-loading-state">Keine kommenden Termine</div>;
  }

  const nextKey =
    upcoming.find((event) => {
      const allDay = event.allDay || /^\d{4}-\d{2}-\d{2}$/.test(event.start);
      if (allDay) return false;
      const start = new Date(event.start);
      return !Number.isNaN(start.getTime()) && start.getTime() >= now.getTime();
    }) ?? upcoming[0];

  const orderedDays = [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const canMultiCol =
    Boolean(wide) &&
    formatName !== "mobile" &&
    (formatName !== "portrait" || (stageWidth ?? 0) >= 680);
  const useMultiDayCols = canMultiCol && orderedDays.length >= 2;
  const useThreeCols =
    useMultiDayCols && formatName === "ultrawide" && orderedDays.length >= 3;
  const useSingleDayCols =
    canMultiCol && orderedDays.length === 1 && orderedDays[0][1].length >= 4;

  return (
    <div
      className={cn(
        "ed-agenda-list",
        useMultiDayCols && "ed-agenda-multi",
        useThreeCols && "ed-agenda-3col",
      )}
    >
      {orderedDays.map(([ymd, items]) => {
        const date = new Date(
          Number(ymd.slice(0, 4)),
          Number(ymd.slice(5, 7)) - 1,
          Number(ymd.slice(8, 10)),
        );
        const name =
          ymd === today
            ? "Heute"
            : ymd === tomorrow
              ? "Morgen"
              : format(date, "EEEE", { locale: de });
        const fullDate = format(date, "dd. MMM", { locale: de });
        const ordered = [...items].sort(
          (a, b) =>
            eventSortKey(a, timeZone) - eventSortKey(b, timeZone) ||
            a.title.localeCompare(b.title),
        );
        return (
          <div key={ymd} className="ed-agenda-day">
            <div className="ed-day-title">
              <h3>{name}</h3>
              <span className="ed-meta-label tabular-nums">{fullDate}</span>
            </div>
            <div className={cn("ed-day-events", useSingleDayCols && "ed-day-events-2col")}>
              {ordered.map((event) => {
                const allDay =
                  event.allDay || /^\d{4}-\d{2}-\d{2}$/.test(event.start);
                const next =
                  Boolean(nextKey) &&
                  event.id === nextKey.id &&
                  event.source === nextKey.source &&
                  event.start === nextKey.start;
                return (
                  <div
                    key={`${event.source}-${event.id}-${event.start}`}
                    className={cn(
                      "ed-event-row",
                      next && "ed-event-row-next",
                    )}
                  >
                    <span className="ed-event-time">
                      {allDay ? "Tag" : clockOf(event, timeZone, hour12)}
                    </span>
                    <span className="ed-event-name">{event.title}</span>
                    {next ? <span className="ed-next-tag">Nächster</span> : null}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function powerText(value: number | null) {
  if (value == null) return "–";
  const abs = Math.abs(value);
  if (abs >= 1000) return `${(abs / 1000).toFixed(1).replace(".", ",")} kW`;
  return `${Math.round(abs)} W`;
}

function SolixFlow({ now }: { now: SolixNow | null }) {
  if (!now?.ok) {
    return (
      <div className="ed-loading-state">
        {now?.error ?? "Solix wird geladen..."}
      </div>
    );
  }
  const gridOut = (now.gridW ?? 0) < -40;
  const strings = [now.pv1W, now.pv2W, now.pv3W, now.pv4W].flatMap(
    (value, index) => (value == null ? [] : [`PV${index + 1} ${powerText(value)}`]),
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
      <FlowHouse
        battery={now.batteryW ?? 0}
        solar={now.solarW ?? 0}
        home={now.homeW ?? 0}
        grid={now.gridW ?? 0}
      />
      <div className="flow-top">
        <div>
          <p>Solarbank</p>
          <b>
            {now.soc == null ? "–" : `${Math.round(now.soc)} %`} ·{" "}
            {powerText(now.batteryW)}
          </b>
        </div>
        <div className="flow-end">
          <p>{gridOut ? "Einspeisung" : "Aus Netz"}</p>
          <b>{powerText(now.gridW)}</b>
        </div>
      </div>
      {strings.length || extra.length ? (
        <p className="flow-extra">{[...strings, ...extra].join(" · ")}</p>
      ) : null}
    </div>
  );
}

function FlowHouse({
  solar,
  home,
  battery,
  grid,
}: {
  solar: number;
  home: number;
  battery: number;
  grid: number;
}) {
  const on = (value: number) => Math.abs(value) > 30;
  return (
    <svg
      className="flow-house"
      viewBox="0 0 640 250"
      role="img"
      aria-label="Energiefluss"
    >
      <ellipse cx="320" cy="228" rx="250" ry="16" fill="rgba(28,25,23,.08)" />
      <path d="M468 132 H600 V214 H468 Z" fill="#dfe7f0" />
      <path d="M478 148 H590 V206 H478 Z" fill="#c9d4e2" />
      <path d="M78 132 H468 V220 H78 Z" fill="#f7fafc" />
      <path
        d="M78 156 H468 M78 180 H468 M78 204 H468"
        stroke="#e4ebf2"
        strokeWidth="2"
      />
      <path d="M58 134 L268 58 L468 134 Z" fill="#2a3340" />
      <path d="M468 134 L548 96 L610 134 Z" fill="#2a3340" />
      <g fill="#141a22">
        <rect
          x="118"
          y="86"
          width="34"
          height="18"
          transform="rotate(-16 135 95)"
        />
        <rect
          x="162"
          y="74"
          width="34"
          height="18"
          transform="rotate(-16 179 83)"
        />
        <rect
          x="206"
          y="62"
          width="34"
          height="18"
          transform="rotate(-16 223 71)"
        />
        <rect
          x="500"
          y="104"
          width="28"
          height="14"
          transform="rotate(16 514 111)"
        />
      </g>
      <path d="M300 108 L352 84 L404 108 V134 H300 Z" fill="#f7fafc" />
      <rect x="338" y="104" width="22" height="22" rx="2" fill="#ffe3a8" />
      <rect x="108" y="158" width="42" height="48" rx="2" fill="#ffe3a8" />
      <rect x="164" y="158" width="28" height="48" rx="2" fill="#ffe7c2" />
      <rect x="390" y="156" width="34" height="52" rx="2" fill="#d7e4f4" />
      <rect x="286" y="196" width="40" height="20" rx="3" fill="#1c2430" />
      <rect x="288" y="212" width="36" height="4" fill="#d7a15a" />
      <line
        className={on(solar) ? "flow-live" : ""}
        x1="210"
        y1="92"
        x2="210"
        y2="168"
        stroke="#f2c14e"
        strokeWidth="3"
      />
      <line
        className={on(home) ? "flow-live" : ""}
        x1="470"
        y1="110"
        x2="470"
        y2="168"
        stroke="#7eb6ff"
        strokeWidth="3"
      />
      <line
        className={on(battery) ? "flow-live" : ""}
        x1="306"
        y1="168"
        x2="306"
        y2="196"
        stroke="#7ddec8"
        strokeWidth="3"
      />
      <line
        className={on(grid) ? "flow-live" : ""}
        x1="520"
        y1="190"
        x2="580"
        y2="214"
        stroke="#9db7d8"
        strokeWidth="3"
      />
      <rect x="262" y="146" width="72" height="26" rx="13" fill="#243041" />
      <text
        x="298"
        y="164"
        textAnchor="middle"
        fill="#fff"
        fontSize="14"
        fontFamily="sans-serif"
      >
        {powerText(battery)}
      </text>
    </svg>
  );
}

function useSlide(urls: string[], seconds: number) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    setIndex(0);
  }, [urls]);
  useEffect(() => {
    if (urls.length < 2) return;
    const id = window.setInterval(
      () => setIndex((value) => (value + 1) % urls.length),
      Math.max(10, seconds) * 1000,
    );
    return () => window.clearInterval(id);
  }, [urls, seconds]);
  return urls[index] ?? "";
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

type DoorbellPlayerMode = "embed" | "hls" | "mp4" | "image";

function playDoorbellChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.58);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1500);
  } catch {
    // ignore autoplay restriction errors
  }
}

function DoorbellOverlay({
  event,
  tz,
  onDismiss,
  embedded,
}: {
  event: DoorbellEvent;
  tz: string;
  onDismiss: () => void;
  embedded?: boolean;
}) {
  const [muted, setMuted] = useState(Boolean(event.silent));

  useEffect(() => {
    setMuted(Boolean(event.silent));
    if (!event.silent && !embedded) {
      playDoorbellChime();
    }
  }, [event.id, event.silent, embedded]);

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        onDismiss();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onDismiss]);

  const eventDate = new Date(event.at);
  const parts = Number.isNaN(eventDate.getTime())
    ? zonedParts(tz, new Date())
    : zonedParts(tz, eventDate);
  const timeLabel = `${pad2(parts.hour)}:${pad2(parts.minute)} Uhr`;
  const durationSec = event.durationSec ?? DOORBELL_DEFAULT_DURATION_SEC;

  return (
    <div className="ed-doorbell-overlay" role="dialog" aria-modal="true" aria-label={event.title}>
      <div className="ed-doorbell-card">
        <header className="ed-doorbell-head">
          <div className="ed-doorbell-badge">
            <span className={cn("ed-doorbell-icon-wrap", !event.silent && "ed-doorbell-ringing")}>
              <BellRing className="h-[1.15em] w-[1.15em]" />
            </span>
            <div className="min-w-0">
              <h2 className="ed-doorbell-title truncate">{event.title}</h2>
              <p className="ed-doorbell-sub">
                {timeLabel} · {event.source === "test" ? "Test" : event.source === "webhook" ? "Live-Ansicht" : "Tuya Klingel"}
              </p>
            </div>
          </div>

          <div className="ed-doorbell-actions">
            <button
              type="button"
              className="ed-doorbell-mode-btn"
              aria-label={muted ? "Ton an" : "Ton aus"}
              onClick={() => setMuted((prev) => !prev)}
            >
              {muted ? <VolumeX className="h-[1.1em] w-[1.1em]" /> : <Volume2 className="h-[1.1em] w-[1.1em]" />}
            </button>
            <button
              type="button"
              className="ed-doorbell-dismiss"
              onClick={onDismiss}
            >
              <X className="h-[1.05em] w-[1.05em]" />
              Schließen
            </button>
          </div>
        </header>

        <DoorbellMediaPlayer event={event} />

        <div className="ed-doorbell-progress" aria-hidden="true">
          <div
            key={event.id}
            className="ed-doorbell-progress-bar"
            style={{ animationDuration: `${durationSec}s` }}
          />
        </div>
      </div>
    </div>
  );
}

function DoorbellMediaPlayer({ event }: { event: DoorbellEvent }) {
  const embedUrl = safeDoorbellEmbedUrl(event.embedUrl);
  const hlsUrl = safeDoorbellStreamUrl(event.streamUrl);
  const mp4Url = safeDoorbellStreamUrl(event.mp4Url);
  const imageUrl = safeDoorbellImageUrl(event.image);

  const initialMode: DoorbellPlayerMode = embedUrl
    ? "embed"
    : hlsUrl
      ? "hls"
      : mp4Url
        ? "mp4"
        : "image";

  const [mode, setMode] = useState<DoorbellPlayerMode>(initialMode);
  const [imgBust, setImgBust] = useState(() => Date.now());
  const [imgError, setImgError] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    setMode(embedUrl ? "embed" : hlsUrl ? "hls" : mp4Url ? "mp4" : "image");
    setImgError(false);
    setStreamError(null);
    setImgBust(Date.now());
  }, [event.id, embedUrl, hlsUrl, mp4Url]);

  useEffect(() => {
    if (mode !== "hls" || !hlsUrl) return;
    const video = videoRef.current;
    if (!video) return;

    setStreamError(null);
    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = hlsUrl;
      void video.play().catch(() => {});
      return () => {
        video.removeAttribute("src");
        video.load();
      };
    }

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
      });
      hls.loadSource(hlsUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        void video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_ev, data) => {
        if (data.fatal) {
          setStreamError("HLS-Stream wartet auf Kamera-Verbindung.");
        }
      });
      return () => {
        hls.destroy();
      };
    }

    setStreamError("HLS wird von diesem Browser nicht direkt unterstützt.");
    return undefined;
  }, [mode, hlsUrl]);

  const refreshedImageUrl = useMemo(() => {
    if (!imageUrl) return "";
    try {
      const parsed = new URL(imageUrl);
      parsed.searchParams.set("t", String(imgBust));
      return parsed.toString();
    } catch {
      return imageUrl;
    }
  }, [imageUrl, imgBust]);

  const hasAnyMedia = Boolean(embedUrl || hlsUrl || mp4Url || imageUrl);
  const isSignalOnly = event.videoSupported === false && !imageUrl;

  const modeButtons: { id: DoorbellPlayerMode; label: string; available: boolean }[] = [
    { id: "embed", label: "Live (go2rtc)", available: Boolean(embedUrl) },
    { id: "hls", label: "HLS", available: Boolean(hlsUrl) },
    { id: "mp4", label: "MP4", available: Boolean(mp4Url) },
    { id: "image", label: "Foto", available: Boolean(imageUrl) },
  ];

  return (
    <>
      <div className="ed-doorbell-media">
        {!isSignalOnly && hasAnyMedia ? (
          <div className="ed-doorbell-status-pill">
            <span className="ed-doorbell-live-dot" />
            {mode === "embed"
              ? "go2rtc Live"
              : mode === "hls"
                ? "HLS Stream"
                : mode === "mp4"
                  ? "fMP4 Stream"
                  : "Klingel-Foto"}
          </div>
        ) : null}

        {isSignalOnly || !hasAnyMedia ? (
          <div className="ed-doorbell-standby">
            <BellRing className="h-[2.4em] w-[2.4em]" />
            <span>Klingel-Signal empfangen</span>
            <small>
              {event.note ??
                "Dieses Klingelmodell überträgt Live-Video nur in der Tuya/SmartLife-App."}
            </small>
          </div>
        ) : null}

        {!isSignalOnly && mode === "embed" && embedUrl ? (
          <iframe
            key={`${event.id}-embed`}
            src={embedUrl}
            title="Haustür Livestream"
            className="ed-doorbell-iframe"
            allow="autoplay; fullscreen"
          />
        ) : null}

        {!isSignalOnly && mode === "hls" && hlsUrl ? (
          streamError ? (
            <div className="ed-doorbell-standby">
              <Video className="h-[2em] w-[2em]" />
              <span>{streamError}</span>
              <small>Wechsle auf „Live (go2rtc)“ oder „Foto“, falls die Kamera gerade aufwacht.</small>
            </div>
          ) : (
            <video
              ref={videoRef}
              className="ed-doorbell-video"
              autoPlay
              muted
              playsInline
            />
          )
        ) : null}

        {!isSignalOnly && mode === "mp4" && mp4Url ? (
          <video
            key={`${event.id}-mp4`}
            src={mp4Url}
            className="ed-doorbell-video"
            autoPlay
            muted
            playsInline
            onError={() => setStreamError("MP4-Stream nicht verfügbar.")}
          />
        ) : null}

        {!isSignalOnly && mode === "image" && refreshedImageUrl && !imgError ? (
          <img
            src={refreshedImageUrl}
            alt={event.title}
            className="ed-doorbell-img"
            onError={() => setImgError(true)}
          />
        ) : null}

        {!isSignalOnly && mode === "image" && imageUrl && imgError ? (
          <div className="ed-doorbell-standby">
            <Camera className="h-[2em] w-[2em]" />
            <span>Kamerabild noch nicht bereit</span>
            <small>{event.note ?? "Prüfe in Verbindung → Haustür, ob die Render-Bridge läuft."}</small>
          </div>
        ) : null}
      </div>

      {modeButtons.some((item) => item.available) || (mode === "image" && imageUrl) ? (
        <footer className="ed-doorbell-foot">
          <div className="flex flex-wrap items-center gap-1.5">
            {modeButtons
              .filter((item) => item.available)
              .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="ed-doorbell-mode-btn"
                  data-active={mode === item.id ? "true" : "false"}
                  onClick={() => {
                    setStreamError(null);
                    setImgError(false);
                    setMode(item.id);
                  }}
                >
                  {item.label}
                </button>
              ))}
          </div>
          {mode === "image" && imageUrl ? (
            <button
              type="button"
              className="ed-doorbell-mode-btn"
              onClick={() => {
                setImgError(false);
                setImgBust(Date.now());
              }}
            >
              <RefreshCw className="h-[1em] w-[1em]" />
              Neu laden
            </button>
          ) : null}
        </footer>
      ) : null}
    </>
  );
}

