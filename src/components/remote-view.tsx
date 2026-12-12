import { BellRing, CalendarDays, CheckCircle2, RefreshCw, Settings2, SlidersHorizontal, Trash2, Tv, Video } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MonitorView } from "@/components/monitor-view";
import { SolixViz } from "@/components/solix-viz";
import { checkDoorbellBridge, fetchCities } from "@/lib/board.functions";
import { APK_RELEASE_URL, DEFAULT_PREFS, DEFAULT_SOLIX_URL, type BlockId, type BlockSize, type CityHit, type Slots } from "@/lib/board-types";
import { cn } from "@/lib/cn";
import { manualToLive } from "@/lib/agenda";
import {
  DEFAULT_DOORBELL_BRIDGE_URL,
  DEFAULT_DOORBELL_STREAM_NAME,
  normalizeDoorbellBridgeUrl,
  normalizeDoorbellStreamName,
  type DoorbellBridgeHealth,
} from "@/lib/doorbell";
import { eventSortKey } from "@/lib/format";
import { HERD_APK_BASE64 } from "@/lib/herd-apk";
import { normalizeIcsUrl } from "@/lib/ics";
import { BLOCKS, DESIGN_VARIATIONS, MONITOR_LAYOUTS, SOLIX_CHARTS, normalizeMonitor, normalizeSlots, normalizeSolixChart, normalizeVariation, shellLook } from "@/lib/look";
import { normalizeSolixUrl } from "@/lib/solix";
import { STOCK_THEMES } from "@/lib/stock";
import { createRandomSmeeUrl, isSafeSmeeUrl, searchBrowserCities, type Herd } from "@/lib/use-herd";

type Tab = "cal" | "look" | "more";

const TABS: { id: Tab; label: string; icon: typeof CalendarDays }[] = [
  { id: "cal", label: "Kalender", icon: CalendarDays },
  { id: "look", label: "Anzeige", icon: SlidersHorizontal },
  { id: "more", label: "Verbindung", icon: Settings2 },
];

const TOOLS: { key: "clock" | "date" | "weather" | "calendar" | "solix" | "doorbell"; label: string }[] = [
  { key: "clock", label: "Uhr" },
  { key: "date", label: "Datum" },
  { key: "weather", label: "Wetter" },
  { key: "calendar", label: "Kalender" },
  { key: "solix", label: "Solix" },
  { key: "doorbell", label: "Klingel" },
];

export function RemoteView({ herd, onMonitor }: { herd: Herd; onMonitor?: () => void }) {
  const snap = herd.snap;
  const board = snap?.board;
  const prefs = board?.prefs ?? DEFAULT_PREFS;
  const night = prefs?.theme === "dark";
  const [tab, setTab] = useState<Tab>("cal");
  const [preview, setPreview] = useState(false);
  const [anchor] = useState(() => new Date().toISOString());

  if (!board) return <div className={cn("shell min-h-dvh", night && "night")} />;

  if (preview) {
    return (
      <div className={cn("relative min-h-dvh w-full lg:h-dvh lg:overflow-hidden", shellLook(prefs?.look, night))}>
        <MonitorView herd={herd} anchor={anchor} />
        <button
          type="button"
          className="btn fixed bottom-4 left-1/2 z-30 -translate-x-1/2 shadow-lg"
          onClick={() => setPreview(false)}
        >
          Vorschau schließen
        </button>
      </div>
    );
  }

  const title = /herd/i.test(board.name || "") ? "Monitor" : board.name || "Monitor";

  return (
    <div className={cn("shell flex h-dvh min-h-0 flex-col", shellLook(prefs?.look, night))}>
      <header className="flex items-end justify-between gap-3 border-b border-line px-4 pt-4 pb-3">
        <div className="min-w-0">
          <p className="kicker">{board.city || "Küche"}</p>
          <h1 className="truncate font-display text-3xl font-semibold leading-none">{title}</h1>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            {onMonitor ? (
              <button type="button" className="btn btn-ghost min-h-9 px-3 text-xs" onClick={onMonitor}>
                <Tv className="size-3.5" />
                Monitor
              </button>
            ) : null}
            <button type="button" className="btn btn-ghost min-h-9 px-3 text-xs" onClick={() => setPreview(true)}>
              Vorschau
            </button>
          </div>
          {herd.weather ? <p className="text-sm tabular-nums text-muted">{herd.weather.temp}°</p> : null}
          {herd.solix?.ok && herd.solix.soc != null ? <p className="text-sm tabular-nums text-muted">Akku {Math.round(herd.solix.soc)} %</p> : null}
        </div>
      </header>

      {herd.error ? (
        <p className="mx-4 mb-3 rounded-2xl bg-surface px-4 py-3 text-sm text-alert" role="alert">
          {herd.error}
        </p>
      ) : null}

      <div className="min-h-0 flex-1 overflow-auto px-4 pb-4">
        {tab === "cal" ? <CalendarPane herd={herd} /> : null}
        {tab === "look" ? <LookPane herd={herd} /> : null}
        {tab === "more" ? <MorePane herd={herd} onOpenPreview={() => setPreview(true)} /> : null}
      </div>

      <nav aria-label="Fernbedienung" className="safe-bottom grid grid-cols-3 gap-1 border-t border-line px-2 pt-2">
        {TABS.map((item) => {
          const Icon = item.icon;
          const on = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={on}
              className={cn("flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-xs font-medium", on ? "text-accent" : "text-muted")}
              onClick={() => setTab(item.id)}
            >
              <Icon className="size-5" strokeWidth={1.75} />
              {item.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function useApkBlobUrl() {
  const [blobUrl, setBlobUrl] = useState<string>("");

  useEffect(() => {
    try {
      const bin = window.atob(HERD_APK_BASE64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) {
        bytes[i] = bin.charCodeAt(i);
      }
      const url = URL.createObjectURL(
        new Blob([bytes], { type: "application/vnd.android.package-archive" }),
      );
      setBlobUrl(url);
      return () => URL.revokeObjectURL(url);
    } catch {
      return undefined;
    }
  }, []);

  return blobUrl;
}

function FireTvLink({
  feedUrl,
  onPush,
  onSaveFeedUrl,
}: {
  feedUrl: string;
  onPush: () => Promise<boolean>;
  onSaveFeedUrl: (nextUrl: string) => Promise<void>;
}) {
  const apk = APK_RELEASE_URL;
  const localApkUrl = useApkBlobUrl();
  const [copied, setCopied] = useState<"link" | "apk" | null>(null);
  const [pushState, setPushState] = useState<"idle" | "sending" | "sent" | "err">("idle");
  const [editingLink, setEditingLink] = useState(false);
  const [draftLink, setDraftLink] = useState(feedUrl);
  const [linkError, setLinkError] = useState<string | null>(null);

  useEffect(() => {
    setDraftLink(feedUrl);
  }, [feedUrl]);

  const copy = (text: string, which: "link" | "apk") => {
    void navigator.clipboard.writeText(text).then(() => {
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

  return (
    <section className="card p-4">
      <p className="kicker">Fire-TV-App</p>
      <p className="mt-2 text-pretty text-sm text-muted">
        Den Monitor-Link einmal eintragen. Er bleibt nach einem Update erhalten. Eine neue Version startest du auf dem Stick über „App aktualisieren“.
      </p>
      <div className="mb-2 mt-4 flex items-center justify-between gap-2">
        <p className="kicker">Monitor-Link</p>
        <button
          type="button"
          className="btn-quiet text-xs"
          onClick={() => {
            setEditingLink((prev) => !prev);
            setLinkError(null);
            setDraftLink(feedUrl);
          }}
        >
          {editingLink ? "Abbrechen" : "Link ändern"}
        </button>
      </div>
      {editingLink ? (
        <div className="flex flex-col gap-2">
          <input
            className="field"
            value={draftLink}
            placeholder="https://smee.io/herd-..."
            onChange={(event) => {
              setDraftLink(event.target.value);
              setLinkError(null);
            }}
          />
          {linkError ? <p className="text-xs text-alert">{linkError}</p> : null}
          <button
            type="button"
            className="btn self-start"
            onClick={() => {
              const trimmed = draftLink.trim();
              if (!isSafeSmeeUrl(trimmed)) {
                setLinkError("Bitte einen gültigen https://smee.io/... Link eingeben.");
                return;
              }
              setEditingLink(false);
              void onSaveFeedUrl(trimmed).then(() => onPush());
            }}
          >
            Monitor-Link speichern
          </button>
        </div>
      ) : feedUrl ? (
        <p className="break-all text-sm font-medium">{feedUrl}</p>
      ) : (
        <p className="text-sm text-muted">Link wird erzeugt …</p>
      )}
      {/^https:\/\/smee\.io\/herd-[a-z0-9_-]{1,10}$/i.test(feedUrl.trim()) ? (
        <div className="mt-3 rounded-[var(--herd-radius)] border border-line bg-surface p-3 text-xs text-muted">
          <p className="font-medium text-ink">Hinweis zur Sicherheit: Standard-Link aktiv</p>
          <p className="mt-1">
            Dieser kurze Link ist erratbar. Erzeuge einen langen privaten Monitor-Link und trage ihn einmalig am Fire TV Stick ein.
          </p>
          <button
            type="button"
            className="btn mt-2"
            onClick={() => {
              const next = createRandomSmeeUrl();
              setDraftLink(next);
              void onSaveFeedUrl(next).then(() => onPush());
            }}
          >
            Neuen privaten Link erzeugen
          </button>
        </div>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn" disabled={!feedUrl} onClick={() => copy(feedUrl, "link")}>
          {copied === "link" ? "Kopiert" : "Monitor-Link kopieren"}
        </button>
        <button type="button" className="btn btn-ghost" disabled={!feedUrl || pushState === "sending"} onClick={() => void sendUpdate()}>
          {pushState === "sending" ? "Wird gesendet …" : pushState === "sent" ? "An Stick gesendet ✓" : pushState === "err" ? "Erneut senden" : "Update an Stick senden"}
        </button>
      </div>
      <p className="kicker mb-2 mt-5">Dein APK-Link</p>
      <p className="text-pretty text-sm text-muted">
        Dieser Link gehört zu deiner Küche und bleibt nach jedem Update gleich. Auf dem Stick: Zurück-Taste (wo der Link eingetragen wird), dann „App aktualisieren“.
      </p>
      <p className="mt-2 break-all text-sm font-medium">{apk}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a
          href={localApkUrl || apk}
          className="btn"
          rel="noopener noreferrer"
          download="herd-monitor.apk"
        >
          APK herunterladen
        </a>
        <button type="button" className="btn btn-ghost" onClick={() => copy(apk, "apk")}>
          {copied === "apk" ? "Kopiert" : "APK-Link kopieren"}
        </button>
      </div>
    </section>
  );
}

function when(iso: string, tz: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split("-").map(Number);
    const date = new Date(y, (m || 1) - 1, d || 1);
    return `${date.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" })} · Ganztägig`;
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("de-DE", { timeZone: tz, weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function CalendarPane({ herd }: { herd: Herd }) {
  const snap = herd.snap;
  const tz = snap?.board?.tz ?? "Europe/Berlin";
  const [title, setTitle] = useState("");
  const [at, setAt] = useState("");
  const [allDay, setAllDay] = useState(false);
  const [eventError, setEventError] = useState<string | null>(null);

  const orderedEvents = [...(snap?.events ?? [])].sort((a, b) => {
    const [la, lb] = manualToLive([a, b]);
    return eventSortKey(la, tz) - eventSortKey(lb, tz) || a.title.localeCompare(b.title);
  });

  return (
    <div className="flex flex-col gap-3">
      <section className="card p-4">
        <p className="kicker">Eigener Termin</p>
        <input className="field mt-3" value={title} placeholder="Was steht an" onChange={(event) => { setTitle(event.target.value); setEventError(null); }} />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={cn("chip", allDay && "chip-on")}
            onClick={() => {
              setAllDay((prev) => !prev);
              setAt("");
              setEventError(null);
            }}
          >
            Ganztägig
          </button>
          <input
            className="field flex-1"
            type={allDay ? "date" : "datetime-local"}
            value={at}
            onChange={(event) => { setAt(event.target.value); setEventError(null); }}
          />
        </div>
        {eventError ? <p className="mt-2 text-sm text-alert">{eventError}</p> : null}
        <button
          type="button"
          className="btn mt-3"
          onClick={() => {
            if (!title.trim() || !at) {
              setEventError("Bitte Titel und Datum angeben.");
              return;
            }
            let startsAt = "";
            if (allDay) {
              if (!/^\d{4}-\d{2}-\d{2}/.test(at)) {
                setEventError("Ungültiges Datum.");
                return;
              }
              startsAt = at.slice(0, 10);
            } else {
              const parsed = new Date(at);
              if (Number.isNaN(parsed.getTime())) {
                setEventError("Ungültige Uhrzeit.");
                return;
              }
              startsAt = parsed.toISOString();
            }
            setEventError(null);
            void herd.addEvent(title.trim(), startsAt, "");
            setTitle("");
            setAt("");
          }}
        >
          Eintragen
        </button>
      </section>
      <section className="card p-4">
        {orderedEvents.length === 0 ? <p className="text-sm text-muted">Noch keine eigenen Termine. Der iCloud-Kalender kommt über Verbindung.</p> : null}
        <ul className="flex flex-col gap-3">
          {orderedEvents.map((event) => (
            <li key={event.id} className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium">{event.title}</p>
                <p className="text-sm text-muted">{when(event.startsAt, tz)}</p>
              </div>
              <button type="button" className="btn-quiet" aria-label="Termin entfernen" onClick={() => void herd.removeEvent(event.id)}>
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function LookPane({ herd }: { herd: Herd }) {
  const prefs = herd.snap?.board?.prefs ?? DEFAULT_PREFS;
  const look = prefs?.look ?? DEFAULT_PREFS.look;
  const tools = prefs?.tools ?? DEFAULT_PREFS.tools;
  const [photo, setPhoto] = useState(look?.photoUrl ?? "");
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [anchor] = useState(() => new Date().toISOString());
  const place = look?.photoPlace ?? "off";

  useEffect(() => {
    setPhoto(look?.photoUrl ?? "");
  }, [look?.photoUrl]);

  const variationId = normalizeVariation(look?.surface);
  const variationName =
    DESIGN_VARIATIONS.find((item) => item.id === variationId)?.name ?? "Editorial";
  const trioBlock = look?.trioBlock === true;
  const layoutId = normalizeMonitor(look?.monitor);
  const layoutName = trioBlock
    ? "Ein Block"
    : (MONITOR_LAYOUTS.find((item) => item.id === layoutId)?.name ?? "Spalte");

  return (
    <div className="flex flex-col gap-3">
      <FireTvPreview herd={herd} anchor={anchor} layoutName={layoutName} variationName={variationName} />
      <section className="card p-4">
        <p className="kicker">Design-Variation</p>
        <p className="mt-2 text-sm text-muted">Fünf unterschiedliche Stilrichtungen. Vorschau und Monitor wechseln sofort.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {DESIGN_VARIATIONS.map((item) => {
            const active = variationId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                className={cn(
                  "flex items-center gap-3 rounded-[var(--herd-radius)] border px-3 py-2.5 text-left transition-colors",
                  active
                    ? "border-accent bg-ink/5"
                    : "border-line bg-transparent hover:border-ink/30",
                )}
                onClick={() => void herd.saveBoard({ look: { surface: item.id } })}
              >
                <span className="flex shrink-0 -space-x-1" aria-hidden="true">
                  {item.swatches.map((hex) => (
                    <span
                      key={hex}
                      className="size-4 rounded-full border border-black/15"
                      style={{ background: hex }}
                    />
                  ))}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{item.name}</span>
                  <span className="block truncate text-xs text-muted">{item.tagline}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>
      <section className="card p-4">
        <p className="kicker">Uhr · Datum · Wetter</p>
        <p className="mt-2 text-sm text-muted">
          Kompakt getrennt im Raster oder gemeinsam in einer schlanken Kopfzeile für maximalen Platz bei Kalender &amp; Solix.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className={cn("chip", !trioBlock && "chip-on")}
            onClick={() => void herd.saveBoard({ look: { trioBlock: false } })}
          >
            Einzeln (kompakt)
          </button>
          <button
            type="button"
            className={cn("chip", trioBlock && "chip-on")}
            onClick={() => void herd.saveBoard({ look: { trioBlock: true } })}
          >
            Als ein Block
          </button>
        </div>
      </section>
      <section className="card p-4">
        <p className="kicker">Anordnung</p>
        <p className="mt-2 text-sm text-muted">Zwölf Anordnungen. Die Vorschau und der Stick wechseln sofort.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {MONITOR_LAYOUTS.filter((item) => item.id !== "frei").map((item) => (
            <button
              key={item.id}
              type="button"
              className={cn("chip", !trioBlock && normalizeMonitor(look?.monitor) === item.id && "chip-on")}
              onClick={() => void herd.saveBoard({ look: { monitor: item.id, trioBlock: false } })}
            >
              {item.name}
            </button>
          ))}
        </div>
      </section>
      <SizeEditor herd={herd} />
      <SolixDesign herd={herd} />
      <section className="card p-4">
        <p className="kicker">Hintergrund</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={cn("chip", place === "off" && "chip-on")} onClick={() => void herd.saveBoard({ look: { photoPlace: "off" } })}>
            Aus
          </button>
          {STOCK_THEMES.map((theme) => (
            <button key={theme.id} type="button" className={cn("chip", place !== "off" && look?.slideTheme === theme.id && "chip-on")} onClick={() => void herd.saveBoard({ look: { slideTheme: theme.id, photoPlace: "background" } })}>
              {theme.name}
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {[30, 60, 300].map((seconds) => (
            <button key={seconds} type="button" className={cn("chip", (look?.slideSeconds ?? 30) === seconds && "chip-on")} onClick={() => void herd.saveBoard({ look: { slideSeconds: seconds as 10 | 20 | 30 | 60 | 300 } })}>
              {seconds < 60 ? `${seconds} Sek.` : `${seconds / 60} Min.`}
            </button>
          ))}
        </div>
        <input
          className="field mt-3"
          value={photo}
          placeholder="HTTPS-Adresse eines eigenen Bildes"
          onChange={(event) => { setPhoto(event.target.value); setPhotoError(null); }}
        />
        {photoError ? <p className="mt-2 text-sm text-alert">{photoError}</p> : null}
        <button
          type="button"
          className="btn mt-3"
          onClick={() => {
            const trimmed = photo.trim();
            if (!trimmed) {
              setPhotoError(null);
              void herd.saveBoard({ look: { photoUrl: "", photoPlace: "off" } });
              return;
            }
            try {
              const parsed = new URL(trimmed);
              if (parsed.protocol !== "https:") {
                setPhotoError("Bitte eine sichere HTTPS-Bild-URL eingeben.");
                return;
              }
            } catch {
              setPhotoError("Ungültige Bild-URL.");
              return;
            }
            setPhotoError(null);
            void herd.saveBoard({ look: { slideTheme: "eigen", photoUrl: trimmed, photoPlace: "background" } });
          }}
        >
          Eigenes Bild
        </button>
      </section>
      <section className="card p-4">
        <p className="kicker">Kalender</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {[1, 2, 7, 14].map((days) => (
            <button key={days} type="button" className={cn("chip", (look?.days ?? 2) === days && "chip-on")} onClick={() => void herd.saveBoard({ look: { days: days as 1 | 2 | 3 | 7 | 14 } })}>
              {days === 1 ? "Heute" : days === 2 ? "2 Tage" : `${days} Tage`}
            </button>
          ))}
          <button type="button" className={cn("chip", look?.allDay !== false && "chip-on")} onClick={() => void herd.saveBoard({ look: { allDay: look?.allDay === false } })}>
            Ganztags
          </button>
        </div>
      </section>
      <section className="card p-4">
        <p className="kicker">Sichtbar</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {TOOLS.map((item) => (
            <button key={item.key} type="button" className={cn("chip", tools?.[item.key] !== false && "chip-on")} onClick={() => void herd.saveBoard({ tools: { [item.key]: tools?.[item.key] === false } })}>
              {item.label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function SizeEditor({ herd }: { herd: Herd }) {
  const look = herd.snap?.board?.prefs?.look ?? DEFAULT_PREFS.look;
  const slots = normalizeSlots(look?.slots);
  const shown = BLOCKS.filter((item) => ["clock", "date", "weather", "calendar", "solix"].includes(item.id));
  const patch = (id: BlockId, size: BlockSize) => {
    const next: Slots = { ...slots, [id]: { ...slots[id], size } };
    void herd.saveBoard({ look: { slots: next } });
  };
  return (
    <section className="card p-4">
      <p className="kicker">Größe</p>
      <div className="mt-3 flex flex-col gap-2">
        {shown.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm">{item.name}</p>
            <div className="flex gap-1">
              {(["xs", "s", "m", "l"] as const).map((size) => (
                <button key={size} type="button" className={cn("chip", slots[item.id].size === size && "chip-on")} onClick={() => patch(item.id, size)}>
                  {size === "xs" ? "Mini" : size === "s" ? "Klein" : size === "l" ? "Groß" : "Mittel"}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function SolixDesign({ herd }: { herd: Herd }) {
  const look = herd.snap?.board?.prefs?.look ?? DEFAULT_PREFS.look;
  const current = normalizeSolixChart(look?.solixChart);
  const hint = SOLIX_CHARTS.find((item) => item.id === current)?.hint;
  return (
    <section className="card p-4">
      <p className="kicker">Solix</p>
      <p className="mt-2 text-sm text-muted">{hint}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {SOLIX_CHARTS.map((item) => (
          <button key={item.id} type="button" className={cn("chip", current === item.id && "chip-on")} onClick={() => void herd.saveBoard({ look: { solixChart: item.id } })}>
            {item.name}
          </button>
        ))}
      </div>
      {herd.solix?.ok ? (
        <div className="mt-3">
          {current === "fluss" ? null : <SolixViz now={herd.solix} chart={current} />}
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted">{herd.solix?.error ?? "Solix-Daten werden jede Sekunde geladen."}</p>
      )}
    </section>
  );
}

function DoorbellCard({
  herd,
  onOpenPreview,
}: {
  herd: Herd;
  onOpenPreview: () => void;
}) {
  const savedBridgeUrl =
    herd.snap?.board?.prefs?.doorbell?.bridgeUrl ?? DEFAULT_DOORBELL_BRIDGE_URL;
  const savedStreamName =
    herd.snap?.board?.prefs?.doorbell?.streamName ?? DEFAULT_DOORBELL_STREAM_NAME;

  const [bridgeUrl, setBridgeUrl] = useState(savedBridgeUrl);
  const [streamName, setStreamName] = useState(savedStreamName);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [health, setHealth] = useState<DoorbellBridgeHealth | null>(null);
  const [triggerNote, setTriggerNote] = useState<string | null>(null);

  useEffect(() => {
    setBridgeUrl(savedBridgeUrl);
  }, [savedBridgeUrl]);

  useEffect(() => {
    setStreamName(savedStreamName);
  }, [savedStreamName]);

  const runHealthCheck = async (targetUrl: string) => {
    const clean = normalizeDoorbellBridgeUrl(targetUrl);
    if (!clean) {
      setHealth({ ok: false, error: "Bitte eine gültige HTTPS-Bridge-URL eingeben." });
      return;
    }
    setChecking(true);
    try {
      const serverRes = await checkDoorbellBridge({ data: { bridgeUrl: clean } });
      if (serverRes && !(serverRes instanceof Response) && typeof serverRes === "object") {
        setHealth(serverRes);
        return;
      }
    } catch {
      // Fallback to direct CORS browser health check on static/offline mode
    } finally {
      setChecking(false);
    }

    setChecking(true);
    try {
      const directRes = await fetch(`${clean}/health`, {
        signal: AbortSignal.timeout(9000),
      });
      if (!directRes.ok) {
        setHealth({ ok: false, error: `Bridge antwortet mit Status ${directRes.status}.` });
        return;
      }
      const text = (await directRes.text()).trim();
      if (text.toLowerCase() === "ok") {
        setHealth({
          ok: false,
          error:
            "Diese URL liefert nur „ok“ (alte Bridge ohne go2rtc). Bitte https://herd-tuya-bridge-1.onrender.com eintragen.",
        });
        return;
      }
      let parsed: Record<string, unknown>;
      try {
        const json = JSON.parse(text) as unknown;
        if (!json || typeof json !== "object" || Array.isArray(json)) {
          setHealth({ ok: false, error: "Bridge-/health liefert kein gültiges JSON." });
          return;
        }
        parsed = json as Record<string, unknown>;
      } catch {
        setHealth({ ok: false, error: "Bridge-/health liefert kein gültiges JSON." });
        return;
      }
      setHealth({
        ok: parsed.ok !== false,
        mqttConnected: parsed.mqttConnected === true,
        go2rtcRunning: parsed.go2rtcRunning === true,
        go2rtcConfigured: parsed.go2rtcConfigured === true,
        go2rtcSourceMode:
          typeof parsed.go2rtcSourceMode === "string" ? parsed.go2rtcSourceMode : null,
        webrtcSupported:
          typeof parsed.webrtcSupported === "boolean" ? parsed.webrtcSupported : null,
        deviceProductName:
          typeof parsed.deviceProductName === "string" ? parsed.deviceProductName : null,
        allocatedStreamType:
          typeof parsed.allocatedStreamType === "string" ? parsed.allocatedStreamType : null,
        snapshotReady: parsed.snapshotReady === true,
        tuyaConfigured: parsed.tuyaConfigured === true,
        smeeConfigured: parsed.smeeConfigured === true,
        streamName: typeof parsed.streamName === "string" ? parsed.streamName : undefined,
        lastDoorbellAt: typeof parsed.lastDoorbellAt === "string" ? parsed.lastDoorbellAt : null,
        lastTriggerReason:
          typeof parsed.lastTriggerReason === "string" ? parsed.lastTriggerReason : null,
      });
    } catch {
      setHealth({
        ok: false,
        error: "Render-Bridge derzeit nicht erreichbar (evtl. Standby oder noch im Build).",
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <section className="card p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="kicker">Haustür · Klingel &amp; go2rtc</p>
        {health?.ok ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-ink">
            <CheckCircle2 className="size-3.5 text-accent" />
            Erreichbar
          </span>
        ) : null}
      </div>
      <p className="mt-2 text-pretty text-sm text-muted">
        Die Render-Bridge verbindet TuyaOpenMQ (Klingelsignal) mit go2rtc (WebRTC/HLS-Livestream) und weckt den Monitor automatisch auf.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_9rem]">
        <input
          className="field"
          value={bridgeUrl}
          placeholder={DEFAULT_DOORBELL_BRIDGE_URL}
          aria-label="Render-Bridge-URL"
          onChange={(event) => {
            setBridgeUrl(event.target.value);
            setUrlError(null);
          }}
        />
        <input
          className="field"
          value={streamName}
          placeholder={DEFAULT_DOORBELL_STREAM_NAME}
          aria-label="go2rtc Stream-Name"
          onChange={(event) => setStreamName(event.target.value)}
        />
      </div>
      {urlError ? <p className="mt-2 text-xs text-alert">{urlError}</p> : null}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className="btn"
          disabled={checking}
          onClick={() => {
            const cleanUrl = bridgeUrl.trim() ? normalizeDoorbellBridgeUrl(bridgeUrl) : "";
            if (bridgeUrl.trim() && !cleanUrl) {
              setUrlError("Bitte eine gültige HTTPS-Adresse (z. B. https://herd-tuya-bridge-1.onrender.com) eingeben.");
              return;
            }
            const cleanStream = normalizeDoorbellStreamName(streamName);
            setBridgeUrl(cleanUrl);
            setStreamName(cleanStream);
            setUrlError(null);
            void herd
              .saveBoard({
                doorbell: { bridgeUrl: cleanUrl, streamName: cleanStream },
              })
              .then(() => (cleanUrl ? runHealthCheck(cleanUrl) : undefined));
          }}
        >
          <RefreshCw className={cn("size-3.5", checking && "animate-spin")} />
          {checking ? "Prüfe Brücke …" : "Speichern & prüfen"}
        </button>

        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setTriggerNote("Klingel-Test an Monitor & Fire TV gesendet …");
            void herd.testDoorbell().then(() => {
              onOpenPreview();
            });
          }}
        >
          <BellRing className="size-3.5" />
          Klingel testen
        </button>

        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setTriggerNote("Live-Stream in Monitor-Vorschau geöffnet.");
            void herd.testDoorbell({ live: true, silent: true }).then(() => {
              onOpenPreview();
            });
          }}
        >
          <Video className="size-3.5" />
          Kamera live öffnen
        </button>
      </div>

      {triggerNote ? <p className="mt-2 text-xs text-muted">{triggerNote}</p> : null}

      {health ? (
        <div className="mt-3 rounded-[var(--herd-radius)] border border-line bg-bg p-3 text-xs">
          {health.ok ? (
            <div className="flex flex-col gap-1 text-muted">
              <p className="text-ink">
                TuyaOpenMQ: <strong>{health.mqttConnected ? "Verbunden" : "Wartet auf Verbindung"}</strong> · go2rtc:{" "}
                <strong>{health.go2rtcRunning ? "Läuft" : "Standby / Aus"}</strong>
              </p>
              {health.go2rtcConfigured === false ? (
                <p className="text-alert">
                  Auf Render fehlen noch TUYA_APP_EMAIL / TUYA_APP_PASSWORD / TUYA_DEVICE_ID für go2rtc.
                </p>
              ) : null}
              {health.webrtcSupported === false && !health.allocatedStreamType ? (
                <p className="text-ink">
                  Kamera ({health.deviceProductName || "Tuya"}) unterstützt kein Cloud-WebRTC/RTSP –{" "}
                  <strong>Klingelsignal &amp; Popup funktionieren</strong>, Live-Video bleibt in der Tuya/SmartLife-App.
                </p>
              ) : null}
              {health.smeeConfigured === false ? (
                <p className="text-alert">Auf Render ist keine SMEE_URL eingetragen.</p>
              ) : null}
              {health.lastDoorbellAt ? (
                <p>Letztes Signal: {new Date(health.lastDoorbellAt).toLocaleString("de-DE")}</p>
              ) : null}
            </div>
          ) : (
            <p className="text-alert">{health.error ?? "Brücke nicht erreichbar."}</p>
          )}
        </div>
      ) : null}
    </section>
  );
}

function MorePane({
  herd,
  onOpenPreview,
}: {
  herd: Herd;
  onOpenPreview: () => void;
}) {
  const board = herd.snap?.board;
  const [city, setCity] = useState("");
  const [hits, setHits] = useState<CityHit[]>([]);
  const [ics, setIcs] = useState(board?.icsUrl ?? "");
  const [solixUrl, setSolixUrl] = useState(board?.prefs?.solix?.jsonUrl ?? "");

  useEffect(() => {
    setIcs(board?.icsUrl ?? "");
  }, [board?.icsUrl]);

  useEffect(() => {
    setSolixUrl(board?.prefs?.solix?.jsonUrl ?? "");
  }, [board?.prefs?.solix?.jsonUrl]);

  return (
    <div className="flex flex-col gap-3">
      <FireTvLink
        feedUrl={herd.feedLink}
        onPush={herd.pushFeed}
        onSaveFeedUrl={(nextUrl) => herd.saveBoard({ smeeUrl: nextUrl })}
      />
      <DoorbellCard herd={herd} onOpenPreview={onOpenPreview} />
      <section className="card p-4">
        <p className="kicker">Ort</p>
        <p className="mt-2 text-sm text-muted">{board?.city || "Noch kein Ort"}</p>
        <input
          className="field mt-3"
          value={city}
          placeholder="Stadt suchen"
          onChange={(event) => {
            const value = event.target.value;
            setCity(value);
            const q = value.trim();
            if (q.length < 2) {
              setHits([]);
              return;
            }
            void fetchCities({ data: { query: q } })
              .then((res) =>
                !(res instanceof Response) && Array.isArray(res) && res.length
                  ? res
                  : searchBrowserCities(q),
              )
              .catch(() => searchBrowserCities(q))
              .then(setHits);
          }}
        />
        <ul className="mt-2">
          {hits.map((hit) => (
            <li key={`${hit.city}-${hit.lat}`}>
              <button type="button" className="btn-quiet w-full py-2 text-left" onClick={() => { setCity(""); setHits([]); void herd.saveBoard({ city: hit.city, lat: hit.lat, lon: hit.lon, tz: hit.tz }); }}>
                {hit.city}
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section className="card p-4">
        <p className="kicker">Kalender</p>
        <p className="mt-2 text-pretty text-sm text-muted">
          Öffentlichen iCloud-Link (<code>webcal://</code> oder <code>https://</code>) einfügen. <code>webcal://</code> wird automatisch zu <code>https://</code> umgewandelt.
        </p>
        <input className="field mt-3" value={ics} placeholder="webcal://p...-caldav.icloud.com/published/2/..." onChange={(event) => setIcs(event.target.value)} />
        <button
          type="button"
          className="btn mt-3"
          onClick={() => {
            const clean = normalizeIcsUrl(ics);
            setIcs(clean);
            void herd.saveBoard({ icsUrl: clean }).then(() => herd.refreshLive());
          }}
        >
          Kalender speichern
        </button>
        {herd.feed?.error ? (
          <p className={cn("mt-2 text-sm", herd.feed.error.includes("Apple-CORS") ? "text-muted" : "text-alert")}>
            {herd.feed.error}
          </p>
        ) : null}
        {board?.icsUrl && !herd.feed?.error && herd.feed ? (
          <p className="mt-2 text-sm text-muted">{herd.feed.events.length === 0 ? "Keine Termine im Link." : `${herd.feed.events.length} Termine synchronisiert.`}</p>
        ) : null}
      </section>
      <section className="card p-4">
        <p className="kicker">Solix</p>
        <input
          className="field mt-3"
          value={solixUrl}
          placeholder={DEFAULT_SOLIX_URL}
          onChange={(event) => setSolixUrl(event.target.value)}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn"
            onClick={() => {
              const clean = normalizeSolixUrl(solixUrl);
              setSolixUrl(clean);
              void herd.saveBoard({ solix: { jsonUrl: clean } }).then(() => herd.refreshLive());
            }}
          >
            Solix speichern
          </button>
          {!solixUrl.trim() ? (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setSolixUrl(DEFAULT_SOLIX_URL);
                void herd
                  .saveBoard({ solix: { jsonUrl: DEFAULT_SOLIX_URL } })
                  .then(() => herd.refreshLive());
              }}
            >
              Standard-Solix nutzen
            </button>
          ) : null}
        </div>
        {herd.solix?.error ? (
          <p className={cn("mt-2 text-sm", herd.solix.error.includes("Fire TV Stick") ? "text-muted" : "text-alert")}>
            {herd.solix.error}
          </p>
        ) : null}
        {herd.solix?.ok ? (
          <p className="mt-2 text-sm text-muted">
            Akku {herd.solix.soc == null ? "ohne Prozent" : `${Math.round(herd.solix.soc)} %`} · Solar {herd.solix.solarW == null ? "–" : `${Math.round(herd.solix.solarW)} W`} · Haus {herd.solix.homeW == null ? "–" : `${Math.round(herd.solix.homeW)} W`}.
          </p>
        ) : null}
      </section>
    </div>
  );
}

function FireTvPreview({
  herd,
  anchor,
  layoutName,
  variationName,
}: {
  herd: Herd;
  anchor: string;
  layoutName: string;
  variationName: string;
}) {
  const screenRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.28);

  useEffect(() => {
    const el = screenRef.current;
    if (!el) return;
    const update = () => {
      const width = el.clientWidth;
      if (width > 0) setScale(width / 1280);
    };
    update();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="tv-bezel" aria-label="Fire TV Vorschau Monitor">
      <div className="tv-bezel-bar">
        <span className="inline-flex items-center gap-1.5">
          <Tv className="size-3.5" />
          Fire TV · Vorschau Monitor
        </span>
        <span>{variationName} · {layoutName}</span>
      </div>
      <div ref={screenRef} className="tv-bezel-screen">
        <div
          style={{
            width: 1280,
            height: 720,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
          <MonitorView herd={herd} embedded anchor={anchor} />
        </div>
      </div>
    </section>
  );
}
