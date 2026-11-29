import type { LiveEvent } from "./board-types";

export function pad2(n: number): string {
  return String(Math.floor(Math.abs(n))).padStart(2, "0");
}

export function zonedParts(
  timeZone: string,
  date = new Date(),
): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  ymd: string;
} {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).formatToParts(date);
  } catch {
    parts = new Intl.DateTimeFormat("en-GB", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).formatToParts(date);
  }
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") map[part.type] = part.value;
  }
  const year = Number(map.year ?? date.getFullYear());
  const month = Number(map.month ?? date.getMonth() + 1);
  const day = Number(map.day ?? date.getDate());
  let hour = Number(map.hour ?? date.getHours());
  if (hour === 24) hour = 0;
  const minute = Number(map.minute ?? date.getMinutes());
  const second = Number(map.second ?? date.getSeconds());
  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    ymd: `${year}-${pad2(month)}-${pad2(day)}`,
  };
}

export function addDaysYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + days));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

export function eventYmd(event: LiveEvent, timeZone: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(event.start)) {
    return event.start;
  }
  const date = new Date(event.start);
  if (Number.isNaN(date.getTime())) return "";
  return zonedParts(timeZone, date).ymd;
}

function zonedMidnightMs(ymd: string, timeZone: string): number {
  const approx = Date.parse(`${ymd}T00:00:00Z`);
  if (Number.isNaN(approx)) return 0;
  const p = zonedParts(timeZone, new Date(approx));
  const localAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return approx - (localAsUtc - approx);
}

export function eventSortKey(event: LiveEvent, timeZone = "Europe/Berlin"): number {
  if (event.allDay || /^\d{4}-\d{2}-\d{2}$/.test(event.start)) {
    return zonedMidnightMs(event.start.slice(0, 10), timeZone);
  }
  const ms = Date.parse(event.start);
  return Number.isNaN(ms) ? 0 : ms;
}

export function isUpcoming(
  event: LiveEvent,
  timeZone: string,
  now = new Date(),
): boolean {
  const today = zonedParts(timeZone, now).ymd;
  if (event.allDay || /^\d{4}-\d{2}-\d{2}$/.test(event.start)) {
    const endYmd = event.end ? event.end.slice(0, 10) : event.start.slice(0, 10);
    return endYmd >= today;
  }
  const endMs = event.end ? Date.parse(event.end) : NaN;
  if (!Number.isNaN(endMs)) {
    return endMs >= now.getTime() - 10 * 60_000;
  }
  const startMs = Date.parse(event.start);
  if (Number.isNaN(startMs)) return false;
  return startMs >= now.getTime() - 30 * 60_000;
}

export function withinDays(
  event: LiveEvent,
  timeZone: string,
  now = new Date(),
  days = 2,
): boolean {
  const today = zonedParts(timeZone, now).ymd;
  const maxYmd = addDaysYmd(today, Math.max(0, days - 1));
  const ymd = eventYmd(event, timeZone);
  if (!ymd) return false;
  return ymd >= today && ymd <= maxYmd;
}

export function sourceLabel(source: LiveEvent["source"]): string {
  if (source === "icloud") return "iCloud";
  if (source === "google") return "Google";
  return "Tafel";
}

export function weatherLabel(code: number): string {
  if (code === 0) return "Klar";
  if (code <= 2) return "Heiter";
  if (code === 3) return "Bewölkt";
  if (code <= 48) return "Nebel";
  if (code <= 57) return "Nieselregen";
  if (code <= 67) return "Regen";
  if (code <= 77) return "Schnee";
  if (code <= 82) return "Schauer";
  if (code <= 86) return "Schneeschauer";
  return "Gewitter";
}

export function whenLabel(
  event: LiveEvent,
  timeZone: string,
  now = new Date(),
): string {
  const today = zonedParts(timeZone, now).ymd;
  const tomorrow = addDaysYmd(today, 1);
  const ymd = eventYmd(event, timeZone);
  const dayWord =
    ymd === today ? "Heute" : ymd === tomorrow ? "Morgen" : ymd;
  if (event.allDay || /^\d{4}-\d{2}-\d{2}$/.test(event.start)) {
    return `${dayWord} · Ganztägig`;
  }
  const date = new Date(event.start);
  if (Number.isNaN(date.getTime())) return dayWord;
  const parts = zonedParts(timeZone, date);
  return `${dayWord} · ${pad2(parts.hour)}:${pad2(parts.minute)}`;
}
