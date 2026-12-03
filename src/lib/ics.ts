import type { LiveEvent } from "./board-types";
import { addDaysYmd, pad2, zonedParts } from "./format";

export function normalizeIcsUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  return trimmed.replace(/^webcals?:\/\//i, "https://");
}

function unescapeIcsText(val: string): string {
  return val
    .replace(/\\n|\\N/g, " ")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\")
    .trim();
}

function isValidTz(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function extractTzid(params: string, fallbackTz: string): string {
  const match = params.match(/TZID=([^;:]+)/i);
  if (!match) return fallbackTz;
  const cleaned = match[1].trim().replace(/^["']|["']$/g, "").replace(/^\/+/, "");
  if (cleaned && isValidTz(cleaned)) return cleaned;
  return fallbackTz;
}

function zonedWallToUtcIso(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeZone: string,
): string {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second);
  const p1 = zonedParts(timeZone, new Date(utcGuess));
  const asUtc1 = Date.UTC(p1.year, p1.month - 1, p1.day, p1.hour, p1.minute, p1.second);
  const step1 = utcGuess - (asUtc1 - utcGuess);
  const p2 = zonedParts(timeZone, new Date(step1));
  const asUtc2 = Date.UTC(p2.year, p2.month - 1, p2.day, p2.hour, p2.minute, p2.second);
  const step2 = utcGuess - (asUtc2 - step1);
  return new Date(step2).toISOString();
}

type ParsedDt = {
  allDay: boolean;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  isUtc: boolean;
  tzid: string;
  iso: string;
};

function parseIcsDateTime(raw: string, params: string, fallbackTz: string): ParsedDt | null {
  const val = raw.trim();
  if (/^\d{8}$/.test(val) || /VALUE=DATE\b/i.test(params)) {
    const m = val.match(/^(\d{4})(\d{2})(\d{2})/);
    if (!m) return null;
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    const iso = `${pad2(year)}-${pad2(month)}-${pad2(day)}`;
    return {
      allDay: true,
      year,
      month,
      day,
      hour: 0,
      minute: 0,
      second: 0,
      isUtc: false,
      tzid: fallbackTz,
      iso,
    };
  }
  const m = val.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z?)$/i);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4]);
  const minute = Number(m[5]);
  const second = Number(m[6] ?? "0");
  const isUtc = Boolean(m[7]);
  const tzid = isUtc ? "UTC" : extractTzid(params, fallbackTz);
  const iso = isUtc
    ? new Date(Date.UTC(year, month - 1, day, hour, minute, second)).toISOString()
    : zonedWallToUtcIso(year, month, day, hour, minute, second, tzid);
  return {
    allDay: false,
    year,
    month,
    day,
    hour,
    minute,
    second,
    isUtc,
    tzid,
    iso,
  };
}

const WEEKDAY_CODES = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

function ymdOf(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, "0")}-${pad2(m)}-${pad2(d)}`;
}

function dayIndexUtc(y: number, m: number, d: number): number {
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

type RawVEvent = {
  uid: string;
  summary: string;
  location: string;
  status: string;
  dtstart?: { value: string; params: string };
  dtend?: { value: string; params: string };
  rrule?: string;
  exdates: Array<{ value: string; params: string }>;
  recurrenceId?: { value: string; params: string };
};

export function parseIcsEvents(
  icsText: string,
  timeZone = "Europe/Berlin",
  now = new Date(),
  horizonDays = 21,
): LiveEvent[] {
  const safeTz = isValidTz(timeZone) ? timeZone : "Europe/Berlin";
  const unfolded = icsText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\n[ \t]/g, "");
  const lines = unfolded.split("\n");

  const rawEvents: RawVEvent[] = [];
  let current: RawVEvent | null = null;
  let inAlarm = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const upper = trimmed.toUpperCase();
    if (upper === "BEGIN:VALARM") {
      inAlarm = true;
      continue;
    }
    if (upper === "END:VALARM") {
      inAlarm = false;
      continue;
    }
    if (upper === "BEGIN:VEVENT") {
      current = { uid: "", summary: "", location: "", status: "", exdates: [] };
      inAlarm = false;
      continue;
    }
    if (upper === "END:VEVENT") {
      if (current && current.dtstart && current.summary && current.status.toUpperCase() !== "CANCELLED") {
        rawEvents.push(current);
      }
      current = null;
      inAlarm = false;
      continue;
    }
    if (!current || inAlarm) continue;

    const colon = trimmed.indexOf(":");
    if (colon <= 0) continue;
    const head = trimmed.slice(0, colon);
    const value = trimmed.slice(colon + 1);
    const semi = head.indexOf(";");
    const name = (semi < 0 ? head : head.slice(0, semi)).toUpperCase();
    const params = semi < 0 ? "" : head.slice(semi + 1);

    if (name === "UID" && !current.uid) current.uid = value.trim();
    else if (name === "SUMMARY" && !current.summary) current.summary = unescapeIcsText(value);
    else if (name === "LOCATION" && !current.location) current.location = unescapeIcsText(value);
    else if (name === "STATUS") current.status = value.trim();
    else if (name === "DTSTART" && !current.dtstart) current.dtstart = { value, params };
    else if (name === "DTEND" && !current.dtend) current.dtend = { value, params };
    else if (name === "RRULE" && !current.rrule) current.rrule = value.trim().toUpperCase();
    else if (name === "EXDATE") current.exdates.push({ value, params });
    else if (name === "RECURRENCE-ID" && !current.recurrenceId) current.recurrenceId = { value, params };
  }

  // Track modified/cancelled RECURRENCE-ID overrides per UID
  const recurrenceOverrides = new Map<string, Set<string>>();
  for (const ev of rawEvents) {
    if (!ev.uid || !ev.recurrenceId) continue;
    const dt = parseIcsDateTime(ev.recurrenceId.value, ev.recurrenceId.params, safeTz);
    if (!dt) continue;
    const set = recurrenceOverrides.get(ev.uid) ?? new Set<string>();
    set.add(dt.allDay ? dt.iso : dt.iso.slice(0, 16));
    set.add(ymdOf(dt.year, dt.month, dt.day));
    recurrenceOverrides.set(ev.uid, set);
  }

  const todayYmd = zonedParts(safeTz, now).ymd;
  const windowStartYmd = addDaysYmd(todayYmd, -1);
  const windowEndYmd = addDaysYmd(todayYmd, Math.max(1, horizonDays));
  const windowStartDayIdx = dayIndexUtc(
    Number(windowStartYmd.slice(0, 4)),
    Number(windowStartYmd.slice(5, 7)),
    Number(windowStartYmd.slice(8, 10)),
  );
  const windowEndDayIdx = dayIndexUtc(
    Number(windowEndYmd.slice(0, 4)),
    Number(windowEndYmd.slice(5, 7)),
    Number(windowEndYmd.slice(8, 10)),
  );

  const out: LiveEvent[] = [];

  for (const ev of rawEvents) {
    if (!ev.dtstart) continue;
    const startDt = parseIcsDateTime(ev.dtstart.value, ev.dtstart.params, safeTz);
    if (!startDt) continue;
    const endDt = ev.dtend ? parseIcsDateTime(ev.dtend.value, ev.dtend.params, safeTz) : null;

    const exSet = new Set<string>();
    for (const ex of ev.exdates) {
      for (const part of ex.value.split(",")) {
        const parsed = parseIcsDateTime(part, ex.params, startDt.tzid);
        if (!parsed) continue;
        exSet.add(parsed.allDay ? parsed.iso : parsed.iso.slice(0, 16));
        exSet.add(ymdOf(parsed.year, parsed.month, parsed.day));
      }
    }
    const uidOverrides = ev.uid ? recurrenceOverrides.get(ev.uid) : undefined;

    const makeOccurrence = (y: number, m: number, d: number, isBaseSingle = false): LiveEvent | null => {
      let startIso: string;
      let endIso: string | null = null;
      if (startDt.allDay) {
        startIso = ymdOf(y, m, d);
        if (endDt && isBaseSingle) {
          endIso = addDaysYmd(endDt.iso.slice(0, 10), -1);
          if (endIso < startIso) endIso = startIso;
        }
      } else if (isBaseSingle) {
        startIso = startDt.iso;
        endIso = endDt?.iso ?? null;
      } else if (startDt.isUtc) {
        startIso = new Date(
          Date.UTC(y, m - 1, d, startDt.hour, startDt.minute, startDt.second),
        ).toISOString();
      } else {
        startIso = zonedWallToUtcIso(
          y,
          m,
          d,
          startDt.hour,
          startDt.minute,
          startDt.second,
          startDt.tzid,
        );
      }

      if (!ev.recurrenceId) {
        const keyTime = startDt.allDay ? startIso : startIso.slice(0, 16);
        const keyYmd = startDt.allDay
          ? startIso
          : zonedParts(safeTz, new Date(startIso)).ymd;
        if (exSet.has(keyTime) || exSet.has(ymdOf(y, m, d))) return null;
        if (uidOverrides && (uidOverrides.has(keyTime) || uidOverrides.has(ymdOf(y, m, d)))) {
          return null;
        }
        if (keyYmd < windowStartYmd || keyYmd > windowEndYmd) {
          if (!(startDt.allDay && endIso && endIso >= todayYmd && keyYmd <= windowEndYmd)) {
            return null;
          }
        }
      }

      return {
        id: `${ev.uid || ev.summary}-${startIso}`,
        title: ev.summary.slice(0, 300),
        start: startIso,
        end: endIso,
        allDay: startDt.allDay,
        place: ev.location ? ev.location.slice(0, 200) : undefined,
        source: "icloud",
      };
    };

    if (!ev.rrule) {
      if (startDt.allDay && endDt) {
        const endExclusive = endDt.iso.slice(0, 10);
        const lastDay = addDaysYmd(endExclusive, -1);
        const startYmd = startDt.iso;
        if (lastDay >= todayYmd && startYmd <= windowEndYmd) {
          const clampStart = startYmd < todayYmd ? todayYmd : startYmd;
          const clampEnd = lastDay > windowEndYmd ? windowEndYmd : lastDay;
          let cur = clampStart;
          let guard = 0;
          while (cur <= clampEnd && guard < 31) {
            guard += 1;
            const y = Number(cur.slice(0, 4));
            const m = Number(cur.slice(5, 7));
            const d = Number(cur.slice(8, 10));
            const item = makeOccurrence(y, m, d, false);
            if (item) {
              item.end = lastDay;
              out.push(item);
            }
            cur = addDaysYmd(cur, 1);
          }
          continue;
        }
      }
      const single = makeOccurrence(startDt.year, startDt.month, startDt.day, true);
      if (single) out.push(single);
      continue;
    }

    // Parse RRULE
    const ruleMap: Record<string, string> = {};
    for (const part of ev.rrule.split(";")) {
      const eq = part.indexOf("=");
      if (eq > 0) ruleMap[part.slice(0, eq)] = part.slice(eq + 1);
    }
    const freq = ruleMap.FREQ ?? "";
    if (!freq) continue;
    const interval = Math.max(1, Number(ruleMap.INTERVAL ?? 1) || 1);
    const countLimit = ruleMap.COUNT ? Math.max(1, Number(ruleMap.COUNT) || 1) : null;
    const untilRaw = ruleMap.UNTIL ?? "";
    let untilMs: number | null = null;
    let untilYmd = "";
    if (untilRaw) {
      const uDt = parseIcsDateTime(untilRaw, "", startDt.tzid);
      if (uDt) {
        untilYmd = ymdOf(uDt.year, uDt.month, uDt.day);
        untilMs = uDt.allDay
          ? Date.UTC(uDt.year, uDt.month - 1, uDt.day, 23, 59, 59)
          : Date.parse(uDt.iso);
      }
    }

    const byDayTokens = (ruleMap.BYDAY ?? "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const startDayIdx = dayIndexUtc(startDt.year, startDt.month, startDt.day);
    let emittedCount = 0;

    const pushIfBeforeUntil = (y: number, m: number, d: number): "ok" | "past_until" => {
      const curYmd = ymdOf(y, m, d);
      if (untilYmd && curYmd > untilYmd) return "past_until";
      if (untilMs !== null && !startDt.allDay) {
        const occIso = startDt.isUtc
          ? new Date(Date.UTC(y, m - 1, d, startDt.hour, startDt.minute, startDt.second)).toISOString()
          : zonedWallToUtcIso(y, m, d, startDt.hour, startDt.minute, startDt.second, startDt.tzid);
        if (Date.parse(occIso) > untilMs) return "past_until";
      }
      emittedCount += 1;
      if (countLimit !== null && emittedCount > countLimit) return "past_until";
      const occ = makeOccurrence(y, m, d, false);
      if (occ) out.push(occ);
      return "ok";
    };

    if (freq === "DAILY") {
      let step = 0;
      if (countLimit === null && startDayIdx < windowStartDayIdx) {
        step = Math.max(0, Math.floor((windowStartDayIdx - startDayIdx) / interval));
      }
      let loops = 0;
      while (loops < 10_000) {
        loops += 1;
        const idx = startDayIdx + step * interval;
        if (idx > windowEndDayIdx) break;
        const dt = new Date(idx * 86_400_000);
        if (pushIfBeforeUntil(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()) !== "ok") break;
        step += 1;
      }
    } else if (freq === "WEEKLY") {
      const targetDays =
        byDayTokens.length > 0
          ? byDayTokens
              .map((tok) => WEEKDAY_CODES.indexOf(tok.slice(-2)))
              .filter((w) => w >= 0)
              .sort((a, b) => a - b)
          : [new Date(Date.UTC(startDt.year, startDt.month - 1, startDt.day)).getUTCDay()];
      const startDow = new Date(Date.UTC(startDt.year, startDt.month - 1, startDt.day)).getUTCDay();
      const weekZeroSunIdx = startDayIdx - startDow;
      let weekStep = 0;
      if (countLimit === null && weekZeroSunIdx < windowStartDayIdx) {
        weekStep = Math.max(0, Math.floor((windowStartDayIdx - weekZeroSunIdx) / (7 * interval)));
      }
      let loops = 0;
      let stopped = false;
      while (!stopped && loops < 5_000) {
        loops += 1;
        const baseWeekIdx = weekZeroSunIdx + weekStep * 7 * interval;
        if (baseWeekIdx > windowEndDayIdx) break;
        for (const dow of targetDays) {
          const dayIdx = baseWeekIdx + dow;
          if (dayIdx < startDayIdx) continue;
          if (dayIdx > windowEndDayIdx) {
            stopped = true;
            break;
          }
          const dt = new Date(dayIdx * 86_400_000);
          if (pushIfBeforeUntil(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()) !== "ok") {
            stopped = true;
            break;
          }
        }
        weekStep += 1;
      }
    } else if (freq === "MONTHLY") {
      const startMonthIndex = startDt.year * 12 + (startDt.month - 1);
      const winStartMonthIndex =
        Number(windowStartYmd.slice(0, 4)) * 12 + (Number(windowStartYmd.slice(5, 7)) - 1);
      let mStep = 0;
      if (countLimit === null && startMonthIndex < winStartMonthIndex) {
        mStep = Math.max(0, Math.floor((winStartMonthIndex - startMonthIndex) / interval));
      }
      const byMonthDays = (ruleMap.BYMONTHDAY ?? "")
        .split(",")
        .map((s) => Number(s))
        .filter((n) => Number.isFinite(n) && n !== 0);

      let loops = 0;
      let stopped = false;
      while (!stopped && loops < 2_000) {
        loops += 1;
        const totalM = startMonthIndex + mStep * interval;
        const y = Math.floor(totalM / 12);
        const m = (totalM % 12) + 1;
        const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
        const candidateDays: number[] = [];

        if (byDayTokens.length > 0) {
          for (const tok of byDayTokens) {
            const match = tok.match(/^([+-]?\d+)?([A-Z]{2})$/);
            if (!match) continue;
            const ord = match[1] ? Number(match[1]) : 0;
            const targetDow = WEEKDAY_CODES.indexOf(match[2]);
            if (targetDow < 0) continue;
            const matching: number[] = [];
            for (let d = 1; d <= daysInMonth; d += 1) {
              if (new Date(Date.UTC(y, m - 1, d)).getUTCDay() === targetDow) {
                matching.push(d);
              }
            }
            if (ord === 0) candidateDays.push(...matching);
            else if (ord > 0 && ord <= matching.length) candidateDays.push(matching[ord - 1]);
            else if (ord < 0 && matching.length + ord >= 0) candidateDays.push(matching[matching.length + ord]);
          }
        } else if (byMonthDays.length > 0) {
          for (const md of byMonthDays) {
            const d = md > 0 ? md : daysInMonth + md + 1;
            if (d >= 1 && d <= daysInMonth) candidateDays.push(d);
          }
        } else if (startDt.day <= daysInMonth) {
          candidateDays.push(startDt.day);
        }

        const uniqDays = [...new Set(candidateDays)].sort((a, b) => a - b);
        for (const d of uniqDays) {
          const idx = dayIndexUtc(y, m, d);
          if (idx < startDayIdx) continue;
          if (idx > windowEndDayIdx) {
            stopped = true;
            break;
          }
          if (pushIfBeforeUntil(y, m, d) !== "ok") {
            stopped = true;
            break;
          }
        }
        if (dayIndexUtc(y, m, 1) > windowEndDayIdx) break;
        mStep += 1;
      }
    } else if (freq === "YEARLY") {
      const winStartYear = Number(windowStartYmd.slice(0, 4));
      let yStep = 0;
      if (countLimit === null && startDt.year < winStartYear) {
        yStep = Math.max(0, Math.floor((winStartYear - startDt.year) / interval));
      }
      let loops = 0;
      while (loops < 400) {
        loops += 1;
        const y = startDt.year + yStep * interval;
        const daysInMonth = new Date(Date.UTC(y, startDt.month, 0)).getUTCDate();
        if (startDt.day <= daysInMonth) {
          const idx = dayIndexUtc(y, startDt.month, startDt.day);
          if (idx > windowEndDayIdx) break;
          if (idx >= startDayIdx) {
            if (pushIfBeforeUntil(y, startDt.month, startDt.day) !== "ok") break;
          }
        }
        yStep += 1;
      }
    }
  }

  out.sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
  return out.slice(0, 200);
}
