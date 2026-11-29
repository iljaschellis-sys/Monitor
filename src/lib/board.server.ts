import { randomBytes, randomInt, randomUUID } from "node:crypto";
import { query } from "./db";
import {
  DEFAULT_TOOLS,
  type Board,
  type BoardEvent,
  type BoardPrefs,
  type LiveEvent,
} from "./board-types";
import { assertSafeSmeeUrl } from "./url-safety.server";

export type BoardRow = {
  id: string;
  code: string;
  name: string;
  city: string;
  lat: number | null;
  lon: number | null;
  tz: string;
  ics_url: string;
  prefs_json: string;
  created_at: string;
};

export type EventRow = {
  id: string;
  board_id: string;
  title: string;
  starts_at: string;
  ends_at: string | null;
  place: string;
  created_at: string;
};

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateCode(): string {
  let out = "";
  for (let i = 0; i < 8; i++) {
    out += CODE_CHARS[randomInt(0, CODE_CHARS.length)];
  }
  return out;
}

export function createDefaultSmeeUrl(): string {
  return `https://smee.io/herd-${randomBytes(12).toString("hex")}`;
}

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function hasControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

export function validateSafePhotoUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.length > 2048 || hasControlChar(trimmed) || /["'()\\<>\s]/.test(trimmed)) {
    throw new Error("Ungültige Bild-URL.");
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("Ungültige Bild-URL.");
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
    throw new Error("Nur sichere HTTPS-Bild-URLs ohne Zugangsdaten sind erlaubt.");
  }
  return parsed.toString();
}

export function parsePrefs(raw: string): BoardPrefs {
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as BoardPrefs) : {};
  } catch {
    return {};
  }
}

export function rowToBoard(row: BoardRow): Board {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    city: row.city,
    lat: row.lat,
    lon: row.lon,
    tz: row.tz,
    icsUrl: row.ics_url,
    prefs: parsePrefs(row.prefs_json),
    createdAt: row.created_at,
  };
}

export function rowToEvent(row: EventRow): BoardEvent {
  return {
    id: row.id,
    boardId: row.board_id,
    title: row.title,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    place: row.place,
    createdAt: row.created_at,
  };
}

export async function ensureBoardSmeeUrl(row: BoardRow): Promise<BoardRow> {
  const rawPrefs = parsePrefs(row.prefs_json);
  if (rawPrefs.smeeUrl) {
    try {
      assertSafeSmeeUrl(rawPrefs.smeeUrl);
      return row;
    } catch {
      // replace malformed smeeUrl
    }
  }
  rawPrefs.smeeUrl = createDefaultSmeeUrl();
  const json = JSON.stringify(rawPrefs);
  await query("UPDATE boards SET prefs_json = $1 WHERE id = $2", [json, row.id]);
  return { ...row, prefs_json: json };
}

export async function ensureDefaultBoard(): Promise<BoardRow> {
  const existing = await query<BoardRow>(
    "SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards ORDER BY created_at ASC LIMIT 1",
  );
  if (existing.rows[0]) {
    return ensureBoardSmeeUrl(existing.rows[0]);
  }
  const id = randomUUID();
  const code = generateCode();
  const now = new Date().toISOString();
  const defaultPrefs: BoardPrefs = {
    theme: "auto",
    smeeUrl: createDefaultSmeeUrl(),
    tools: {
      ...DEFAULT_TOOLS,
      solix: false,
    },
    look: {
      monitor: "spalte",
      days: 2,
      allDay: true,
      photoPlace: "off",
      solixChart: "ring",
    },
  };
  await query(
    "INSERT INTO boards (id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)",
    [
      id,
      code,
      "Herd",
      "Berlin",
      52.52,
      13.405,
      "Europe/Berlin",
      "",
      JSON.stringify(defaultPrefs),
      now,
    ],
  );

  const todayEvening = new Date();
  todayEvening.setHours(19, 30, 0, 0);
  if (todayEvening.getTime() < Date.now()) {
    todayEvening.setDate(todayEvening.getDate() + 1);
  }
  const tomorrowMorning = new Date(todayEvening);
  tomorrowMorning.setDate(tomorrowMorning.getDate() + 1);
  tomorrowMorning.setHours(8, 0, 0, 0);

  await query(
    "INSERT INTO events (id, board_id, title, starts_at, ends_at, place, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)",
    [
      randomUUID(),
      id,
      "Abendessen",
      todayEvening.toISOString(),
      null,
      "Küche",
      now,
    ],
  );
  await query(
    "INSERT INTO events (id, board_id, title, starts_at, ends_at, place, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)",
    [
      randomUUID(),
      id,
      "Müll rausstellen",
      tomorrowMorning.toISOString(),
      null,
      "",
      now,
    ],
  );

  const created = await query<BoardRow>(
    "SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards WHERE id = $1",
    [id],
  );
  return created.rows[0];
}

export async function readStoredApk(
  boardId: string,
  code: string,
): Promise<{ url: string; version: string } | null> {
  const res = await query<BoardRow>(
    "SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards WHERE id = $1 AND upper(code) = upper($2)",
    [boardId, code],
  );
  const row = res.rows[0];
  if (!row) return null;
  const prefs = parsePrefs(row.prefs_json);
  return prefs.apk ?? null;
}

export async function writeStoredApk(
  boardId: string,
  code: string,
  url: string,
  version: string,
): Promise<void> {
  const res = await query<BoardRow>(
    "SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards WHERE id = $1 AND upper(code) = upper($2)",
    [boardId, code],
  );
  const row = res.rows[0];
  if (!row) return;
  const prefs = parsePrefs(row.prefs_json);
  prefs.apk = { url, version };
  await query("UPDATE boards SET prefs_json = $1 WHERE id = $2", [
    JSON.stringify(prefs),
    boardId,
  ]);
}

export function parseIcsEvents(icsText: string): LiveEvent[] {
  const unfolded = icsText.replace(/\r?\n[ \t]/g, "");
  const lines = unfolded.split(/\r?\n/);
  const events: LiveEvent[] = [];
  let inEvent = false;
  let uid = "";
  let summary = "";
  let dtstart = "";
  let dtend = "";
  let location = "";

  const parseIcsDate = (raw: string): { iso: string; allDay: boolean } => {
    const val = raw.trim();
    if (/^\d{8}$/.test(val)) {
      return {
        iso: `${val.slice(0, 4)}-${val.slice(4, 6)}-${val.slice(6, 8)}`,
        allDay: true,
      };
    }
    const m = val.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/);
    if (m) {
      return {
        iso: `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}${m[7] || ""}`,
        allDay: false,
      };
    }
    return { iso: val, allDay: false };
  };

  for (const line of lines) {
    if (events.length >= 2000) break;
    if (line === "BEGIN:VEVENT") {
      inEvent = true;
      uid = "";
      summary = "";
      dtstart = "";
      dtend = "";
      location = "";
    } else if (line === "END:VEVENT") {
      inEvent = false;
      if (summary && dtstart) {
        const start = parseIcsDate(dtstart);
        const end = dtend ? parseIcsDate(dtend) : undefined;
        events.push({
          id: uid || `${summary}-${dtstart}`,
          title: summary.slice(0, 300),
          start: start.iso,
          end: end?.iso ?? null,
          allDay: start.allDay,
          place: location ? location.slice(0, 200) : undefined,
          source: "icloud",
        });
      }
    } else if (inEvent) {
      const idx = line.indexOf(":");
      if (idx === -1) continue;
      const key = line.slice(0, idx).split(";")[0]?.toUpperCase();
      const val = line.slice(idx + 1);
      if (key === "UID") uid = val;
      else if (key === "SUMMARY")
        summary = val.replace(/\\,/g, ",").replace(/\\n/g, " ");
      else if (key === "DTSTART") dtstart = val;
      else if (key === "DTEND") dtend = val;
      else if (key === "LOCATION") location = val.replace(/\\,/g, ",");
    }
  }
  return events;
}
