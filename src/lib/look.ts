import type {
  BlockId,
  BlockSize,
  BoardLook,
  MonitorLayout,
  Slots,
  SolixChart,
} from "./board-types";

export const BLOCKS: { id: BlockId; name: string }[] = [
  { id: "clock", name: "Uhr" },
  { id: "date", name: "Datum" },
  { id: "weather", name: "Wetter" },
  { id: "calendar", name: "Kalender" },
  { id: "solix", name: "Solix" },
  { id: "week", name: "Woche" },
  { id: "rain", name: "Regen" },
  { id: "allday", name: "Ganztägig" },
  { id: "nextUp", name: "Nächstes" },
  { id: "countdown", name: "Countdown" },
  { id: "note", name: "Hinweis" },
];

export const MONITOR_LAYOUTS: { id: MonitorLayout; name: string }[] = [
  { id: "spalte", name: "Spalte" },
  { id: "buehne", name: "Bühne" },
  { id: "leiste", name: "Leiste" },
  { id: "kacheln", name: "Kacheln" },
  { id: "poster", name: "Poster" },
  { id: "fokus", name: "Fokus" },
  { id: "streifen", name: "Streifen" },
  { id: "rahmen", name: "Rahmen" },
  { id: "stapel", name: "Stapel" },
  { id: "wetter", name: "Wetter" },
  { id: "woche", name: "Woche" },
  { id: "notiz", name: "Notiz" },
  { id: "frei", name: "Frei" },
];

export const SOLIX_CHARTS: { id: SolixChart; name: string; hint: string }[] = [
  { id: "ring", name: "Ring", hint: "Akkustand im Ring und Live-Balken." },
  { id: "dashboard", name: "Kacheln", hint: "Vier gleichgewichtige Kennzahlen." },
  { id: "fluss", name: "Hausfluss", hint: "Animierter Energiefluss am Haus." },
  { id: "bilanz", name: "Bilanz", hint: "Wie viel Hausverbrauch die Sonne deckt." },
  { id: "kacheln", name: "Kompakt", hint: "Vier kompakte Karten im Raster." },
  { id: "saeulen", name: "Säulen", hint: "Leistungssäulen neben dem Akku-Ring." },
  { id: "zeile", name: "Zeile", hint: "Alle Werte in einer ruhigen Zeile." },
];

const DEFAULT_SLOTS: Slots = {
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
  note: { size: "m" },
};

const VALID_LAYOUTS = new Set<MonitorLayout>(MONITOR_LAYOUTS.map((l) => l.id));
const VALID_CHARTS = new Set<SolixChart>(SOLIX_CHARTS.map((c) => c.id));
const VALID_SIZES = new Set<BlockSize>(["xs", "s", "m", "l"]);

export function normalizeMonitor(value?: string): MonitorLayout {
  if (value && VALID_LAYOUTS.has(value as MonitorLayout)) {
    return value as MonitorLayout;
  }
  return "spalte";
}

export function normalizeSolixChart(value?: string): SolixChart {
  if (value && VALID_CHARTS.has(value as SolixChart)) {
    return value as SolixChart;
  }
  return "ring";
}

export function normalizeSlots(slots?: Partial<Slots>): Slots {
  const result: Slots = { ...DEFAULT_SLOTS };
  if (!slots) return result;
  for (const block of BLOCKS) {
    const incoming = slots[block.id];
    if (incoming && VALID_SIZES.has(incoming.size)) {
      result[block.id] = { size: incoming.size };
    }
  }
  return result;
}

export function shellLook(look: BoardLook | undefined, night: boolean): string {
  const themeClass = night ? "night" : "";
  const surfaceClass = look?.surface ? `surface-${look.surface}` : "";
  return [themeClass, surfaceClass].filter(Boolean).join(" ");
}
