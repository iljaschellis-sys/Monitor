import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { mergeAgenda, manualToLive } from "./agenda";
import {
  DEFAULT_DOORBELL_BRIDGE_URL,
  DEFAULT_PREFS,
  DEFAULT_TOOLS,
  type BoardEvent,
  type BoardLook,
  type BoardSnap,
  type CityHit,
  type LiveEvent,
  type SolixNow,
  type Tools,
  type WeatherNow,
} from "./board-types";
import {
  DOORBELL_DEFAULT_DURATION_SEC,
  buildDoorbellBridgeMedia,
  normalizeDoorbellBridgeUrl,
  normalizeDoorbellStreamName,
  type DoorbellBridgeHealth,
  type DoorbellEvent,
} from "./doorbell";
import { normalizeSolixUrl, parseSolixPayload } from "./solix";

const BLOCK_SIZE_SCHEMA = z.enum(["xs", "s", "m", "l"]);
const SLOT_SCHEMA = z.object({ size: BLOCK_SIZE_SCHEMA });

const TOOLS_SCHEMA = z
  .object({
    clock: z.boolean().optional(),
    date: z.boolean().optional(),
    week: z.boolean().optional(),
    weather: z.boolean().optional(),
    rain: z.boolean().optional(),
    calendar: z.boolean().optional(),
    allday: z.boolean().optional(),
    nextUp: z.boolean().optional(),
    countdown: z.boolean().optional(),
    note: z.boolean().optional(),
    solix: z.boolean().optional(),
    doorbell: z.boolean().optional(),
  })
  .strict();

const LOOK_SCHEMA = z
  .object({
    monitor: z
      .enum([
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
        "frei",
      ])
      .optional(),
    trioBlock: z.boolean().optional(),
    slots: z
      .object({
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
        solix: SLOT_SCHEMA.optional(),
      })
      .strict()
      .optional(),
    solixChart: z
      .enum(["ring", "dashboard", "fluss", "bilanz", "kacheln", "saeulen", "zeile"])
      .optional(),
    photoPlace: z.enum(["off", "background"]).optional(),
    photoUrl: z.string().max(2048).optional(),
    slideTheme: z.string().max(64).optional(),
    slideSeconds: z.union([z.literal(10), z.literal(20), z.literal(30), z.literal(60), z.literal(300)]).optional(),
    background: z.string().max(64).optional(),
    surface: z.string().max(64).optional(),
    days: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(7), z.literal(14)]).optional(),
    allDay: z.boolean().optional(),
    hour12: z.boolean().optional(),
    seconds: z.boolean().optional(),
  })
  .strict();

const STARTS_AT_RE =
  /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;

export const getBoardSnapshot = createServerFn({ method: "GET" })
  .validator(z.object({ code: z.string().max(32).optional() }))
  .handler(async ({ data }): Promise<BoardSnap> => {
    const { query } = await import("./db");
    const {
      ensureBoardSmeeUrl,
      ensureDefaultBoard,
      rowToBoard,
      rowToEvent,
    } = await import("./board.server");
    type BoardRow = import("./board.server").BoardRow;
    type EventRow = import("./board.server").EventRow;

    let row: BoardRow | undefined;
    if (data.code) {
      const res = await query<BoardRow>(
        "SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards WHERE upper(code) = upper($1) LIMIT 1",
        [data.code],
      );
      if (res.rows[0]) {
        row = await ensureBoardSmeeUrl(res.rows[0]);
      }
    }
    if (!row) {
      row = await ensureDefaultBoard();
    }
    const eventsRes = await query<EventRow>(
      "SELECT id, board_id, title, starts_at, ends_at, place, created_at FROM events WHERE board_id = $1 ORDER BY starts_at ASC",
      [row.id],
    );
    return {
      board: rowToBoard(row),
      events: eventsRes.rows.map(rowToEvent),
    };
  });

export const saveBoardPatch = createServerFn({ method: "POST" })
  .validator(
    z.object({
      boardId: z.string().min(8).max(80),
      city: z.string().max(120).optional(),
      lat: z.number().min(-90).max(90).nullable().optional(),
      lon: z.number().min(-180).max(180).nullable().optional(),
      tz: z.string().min(1).max(80).optional(),
      icsUrl: z.string().max(2048).optional(),
      name: z.string().min(1).max(80).optional(),
      theme: z.enum(["auto", "light", "dark"]).optional(),
      tools: TOOLS_SCHEMA.optional(),
      look: LOOK_SCHEMA.optional(),
      solix: z.object({ jsonUrl: z.string().max(2048).optional() }).strict().optional(),
      doorbell: z
        .object({
          bridgeUrl: z.string().max(2048).optional(),
          streamName: z.string().max(64).optional(),
        })
        .strict()
        .optional(),
    }),
  )
  .handler(async ({ data }): Promise<BoardSnap> => {
    const { assertSameSiteRequest } = await import("./auth/isolation.server");
    assertSameSiteRequest();

    const { query } = await import("./db");
    const {
      isValidTimeZone,
      parsePrefs,
      rowToBoard,
      rowToEvent,
      validateSafePhotoUrl,
    } = await import("./board.server");
    const { assertSafePublicUrl } = await import("./url-safety.server");
    type BoardRow = import("./board.server").BoardRow;
    type EventRow = import("./board.server").EventRow;

    const res = await query<BoardRow>(
      "SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards WHERE id = $1 LIMIT 1",
      [data.boardId],
    );
    const row = res.rows[0];
    if (!row) {
      throw new Error("Board nicht gefunden.");
    }

    if (data.tz !== undefined && !isValidTimeZone(data.tz)) {
      throw new Error("Ungültige Zeitzone.");
    }

    let nextIcsUrl = row.ics_url;
    if (data.icsUrl !== undefined) {
      const trimmed = data.icsUrl.trim();
      nextIcsUrl = trimmed
        ? await assertSafePublicUrl(trimmed, { allowWebcal: true })
        : "";
    }

    const prefs = parsePrefs(row.prefs_json);
    if (data.theme) prefs.theme = data.theme;
    if (data.tools) {
      prefs.tools = { ...prefs.tools, ...(data.tools as Partial<Tools>) };
    }
    if (data.look) {
      const nextLook: Partial<BoardLook> = {
        ...prefs.look,
        ...(data.look as Partial<BoardLook>),
      };
      if (data.look.photoUrl !== undefined) {
        nextLook.photoUrl = validateSafePhotoUrl(data.look.photoUrl);
      }
      prefs.look = nextLook;
    }
    if (data.solix) {
      let jsonUrl = prefs.solix?.jsonUrl;
      if (data.solix.jsonUrl !== undefined) {
        const trimmed = normalizeSolixUrl(data.solix.jsonUrl);
        jsonUrl = trimmed ? await assertSafePublicUrl(trimmed) : "";
      }
      prefs.solix = { ...prefs.solix, jsonUrl };
    }
    if (data.doorbell) {
      let bridgeUrl = prefs.doorbell?.bridgeUrl ?? DEFAULT_DOORBELL_BRIDGE_URL;
      if (data.doorbell.bridgeUrl !== undefined) {
        const trimmed = normalizeDoorbellBridgeUrl(data.doorbell.bridgeUrl);
        bridgeUrl = trimmed
          ? (await assertSafePublicUrl(trimmed, { httpsOnly: true })).replace(/\/+$/, "")
          : "";
      }
      const streamName =
        data.doorbell.streamName !== undefined
          ? normalizeDoorbellStreamName(data.doorbell.streamName)
          : normalizeDoorbellStreamName(prefs.doorbell?.streamName);
      prefs.doorbell = { bridgeUrl, streamName };
    }

    await query(
      "UPDATE boards SET name = $1, city = $2, lat = $3, lon = $4, tz = $5, ics_url = $6, prefs_json = $7 WHERE id = $8",
      [
        data.name !== undefined ? data.name.trim() : row.name,
        data.city !== undefined ? data.city.trim() : row.city,
        data.lat !== undefined ? data.lat : row.lat,
        data.lon !== undefined ? data.lon : row.lon,
        data.tz ?? row.tz,
        nextIcsUrl,
        JSON.stringify(prefs),
        row.id,
      ],
    );
    const eventsRes = await query<EventRow>(
      "SELECT id, board_id, title, starts_at, ends_at, place, created_at FROM events WHERE board_id = $1 ORDER BY starts_at ASC",
      [row.id],
    );
    const updatedRes = await query<BoardRow>(
      "SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards WHERE id = $1",
      [row.id],
    );
    return {
      board: rowToBoard(updatedRes.rows[0] ?? row),
      events: eventsRes.rows.map(rowToEvent),
    };
  });

export const createBoardEvent = createServerFn({ method: "POST" })
  .validator(
    z.object({
      boardId: z.string().min(8).max(80),
      title: z.string().trim().min(1).max(200),
      startsAt: z.string().regex(STARTS_AT_RE),
      place: z.string().max(200).optional(),
    }),
  )
  .handler(async ({ data }): Promise<BoardEvent> => {
    const { assertSameSiteRequest } = await import("./auth/isolation.server");
    assertSameSiteRequest();

    const { query } = await import("./db");
    const { randomUUID } = await import("node:crypto");
    const boardCheck = await query<{ id: string }>(
      "SELECT id FROM boards WHERE id = $1 LIMIT 1",
      [data.boardId],
    );
    if (!boardCheck.rows[0]) {
      throw new Error("Board nicht gefunden.");
    }
    const id = randomUUID();
    const now = new Date().toISOString();
    const place = (data.place ?? "").trim();
    await query(
      "INSERT INTO events (id, board_id, title, starts_at, ends_at, place, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)",
      [id, data.boardId, data.title, data.startsAt, null, place, now],
    );
    return {
      id,
      boardId: data.boardId,
      title: data.title,
      startsAt: data.startsAt,
      endsAt: null,
      place,
      createdAt: now,
    };
  });

export const deleteBoardEvent = createServerFn({ method: "POST" })
  .validator(
    z.object({
      boardId: z.string().min(8).max(80),
      eventId: z.string().min(8).max(80),
    }),
  )
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    const { assertSameSiteRequest } = await import("./auth/isolation.server");
    assertSameSiteRequest();

    const { query } = await import("./db");
    await query("DELETE FROM events WHERE id = $1 AND board_id = $2", [
      data.eventId,
      data.boardId,
    ]);
    return { ok: true };
  });

export const fetchCities = createServerFn({ method: "GET" })
  .validator(z.object({ query: z.string().trim().min(2).max(100) }))
  .handler(async ({ data }): Promise<CityHit[]> => {
    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(data.query)}&count=6&language=de&format=json`;
      const res = await fetch(url, {
        redirect: "error",
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) return [];
      const json = (await res.json()) as {
        results?: Array<{
          name?: string;
          admin1?: string;
          country?: string;
          latitude?: number;
          longitude?: number;
          timezone?: string;
        }>;
      };
      return (json.results ?? []).flatMap((item) => {
        if (
          typeof item.name !== "string" ||
          typeof item.latitude !== "number" ||
          typeof item.longitude !== "number"
        ) {
          return [];
        }
        const label = [item.name, item.admin1, item.country]
          .filter(Boolean)
          .join(", ");
        return [
          {
            city: label || item.name,
            lat: item.latitude,
            lon: item.longitude,
            tz: item.timezone || "Europe/Berlin",
          },
        ];
      });
    } catch {
      return [];
    }
  });

export const fetchLiveStatus = createServerFn({ method: "GET" })
  .validator(
    z.object({
      lat: z.number().min(-90).max(90).nullable(),
      lon: z.number().min(-180).max(180).nullable(),
      tz: z.string().min(1).max(80),
      icsUrl: z.string().max(2048),
      solixUrl: z.string().max(2048),
    }),
  )
  .handler(
    async ({
      data,
    }): Promise<{
      weather: WeatherNow | null;
      feed: { events: LiveEvent[]; error?: string } | null;
      solix: SolixNow | null;
    }> => {
      const { isValidTimeZone, parseIcsEvents } = await import("./board.server");
      const { safeFetchPublicText } = await import("./url-safety.server");

      const safeTz = isValidTimeZone(data.tz) ? data.tz : "Europe/Berlin";

      let weather: WeatherNow | null = null;
      if (data.lat != null && data.lon != null) {
        try {
          const wUrl = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(String(data.lat))}&longitude=${encodeURIComponent(String(data.lon))}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=${encodeURIComponent(safeTz)}&forecast_days=1`;
          const res = await fetch(wUrl, {
            redirect: "error",
            signal: AbortSignal.timeout(4500),
          });
          if (res.ok) {
            const w = (await res.json()) as {
              current?: {
                temperature_2m?: number;
                weather_code?: number;
                wind_speed_10m?: number;
              };
              daily?: {
                temperature_2m_max?: number[];
                temperature_2m_min?: number[];
                precipitation_probability_max?: number[];
              };
            };
            if (typeof w.current?.temperature_2m === "number") {
              weather = {
                temp: Math.round(w.current.temperature_2m),
                code: w.current.weather_code ?? 0,
                wind: Math.round(w.current.wind_speed_10m ?? 0),
                high: Math.round(
                  w.daily?.temperature_2m_max?.[0] ?? w.current.temperature_2m,
                ),
                low: Math.round(
                  w.daily?.temperature_2m_min?.[0] ?? w.current.temperature_2m,
                ),
                rainChance: w.daily?.precipitation_probability_max?.[0],
              };
            }
          }
        } catch {
          // ignore transient network errors
        }
      }

      let feed: { events: LiveEvent[]; error?: string } | null = null;
      if (data.icsUrl.trim()) {
        try {
          const fetched = await safeFetchPublicText(data.icsUrl, {
            allowWebcal: true,
            timeoutMs: 6000,
            maxBytes: 2 * 1024 * 1024,
          });
          if (!fetched.ok) {
            feed = {
              events: [],
              error: `Kalender nicht erreichbar (${fetched.status}).`,
            };
          } else {
            feed = { events: parseIcsEvents(fetched.text, safeTz) };
          }
        } catch (err) {
          feed = {
            events: [],
            error:
              err instanceof Error && err.message
                ? err.message
                : "Kalender-Link konnte nicht geladen werden.",
          };
        }
      }

      let solix: SolixNow | null = null;
      const cleanSolixUrl = normalizeSolixUrl(data.solixUrl);
      if (cleanSolixUrl) {
        try {
          const fetched = await safeFetchPublicText(cleanSolixUrl, {
            timeoutMs: 10000,
            maxBytes: 512 * 1024,
          });
          if (!fetched.ok) {
            solix = {
              ok: false,
              error: `Solix-Endpunkt antwortet mit ${fetched.status}.`,
              solarW: null,
              homeW: null,
              gridW: null,
              batteryW: null,
              soc: null,
              totalKwh: null,
              savedEur: null,
            };
          } else {
            solix = parseSolixPayload(JSON.parse(fetched.text));
          }
        } catch (err) {
          solix = {
            ok: false,
            error:
              err instanceof Error && err.message
                ? err.message
                : "Solix-Endpunkt nicht erreichbar.",
            solarW: null,
            homeW: null,
            gridW: null,
            batteryW: null,
            soc: null,
            totalKwh: null,
            savedEur: null,
          };
        }
      }

      return { weather, feed, solix };
    },
  );

export const pushMonitorFeed = createServerFn({ method: "POST" })
  .validator(
    z.object({
      boardId: z.string().min(8).max(80),
      weather: z
        .object({
          temp: z.number(),
          low: z.number(),
          high: z.number(),
          wind: z.number(),
          code: z.number(),
        })
        .nullable()
        .optional(),
      feedEvents: z
        .array(
          z.object({
            id: z.string().max(200),
            title: z.string().max(300),
            start: z.string().max(64),
            end: z.string().max(64).nullable().optional(),
            allDay: z.boolean().optional(),
            place: z.string().max(200).optional(),
            source: z.enum(["tafel", "icloud", "google"]),
          }),
        )
        .max(2000)
        .optional(),
      solix: z
        .object({
          ok: z.boolean(),
          solarW: z.number().nullable(),
          homeW: z.number().nullable(),
          gridW: z.number().nullable(),
          batteryW: z.number().nullable(),
          batteryStatus: z.string().max(64).nullable().optional(),
          soc: z.number().nullable(),
          pv1W: z.number().nullable().optional(),
          pv2W: z.number().nullable().optional(),
          pv3W: z.number().nullable().optional(),
          pv4W: z.number().nullable().optional(),
          totalKwh: z.number().nullable(),
          savedEur: z.number().nullable(),
        })
        .nullable()
        .optional(),
    }),
  )
  .handler(async ({ data }): Promise<{ ok: boolean; apkUrl: string }> => {
    const { assertSameSiteRequest } = await import("./auth/isolation.server");
    assertSameSiteRequest();

    const { query } = await import("./db");
    const { ensureBoardSmeeUrl, rowToBoard, rowToEvent } = await import("./board.server");
    const { buildPermanentApkUrl } = await import("./apk-link.functions");
    const { resolveRequestOrigin } = await import("./apk-origin.server");
    const { assertSafeSmeeUrl } = await import("./url-safety.server");
    type BoardRow = import("./board.server").BoardRow;
    type EventRow = import("./board.server").EventRow;

    const res = await query<BoardRow>(
      "SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards WHERE id = $1 LIMIT 1",
      [data.boardId],
    );
    const row = res.rows[0];
    if (!row) return { ok: false, apkUrl: "" };
    const ensured = await ensureBoardSmeeUrl(row);
    const board = rowToBoard(ensured);
    const apkUrl = buildPermanentApkUrl(board.code, resolveRequestOrigin());
    const eventsRes = await query<EventRow>(
      "SELECT id, board_id, title, starts_at, ends_at, place, created_at FROM events WHERE board_id = $1 ORDER BY starts_at ASC",
      [board.id],
    );
    const manual = manualToLive(eventsRes.rows.map(rowToEvent));
    const prefs = board?.prefs ?? DEFAULT_PREFS;
    const look: BoardLook = prefs?.look ?? DEFAULT_PREFS.look ?? {};
    const merged = mergeAgenda(
      [manual, data.feedEvents ?? []],
      board.tz,
      new Date(),
      { days: look.days ?? 2, allDay: look.allDay !== false },
    );

    let smeeUrl: string;
    try {
      smeeUrl = assertSafeSmeeUrl(prefs?.smeeUrl ?? "");
    } catch {
      return { ok: false, apkUrl };
    }

    const { stockTheme } = await import("./stock");
    const {
      normalizeMonitor,
      normalizeSlots,
      normalizeSolixChart,
      normalizeVariation,
    } = await import("./look");

    const place = look.photoPlace ?? "off";
    const photos =
      place === "off"
        ? []
        : look.slideTheme === "eigen"
          ? look.photoUrl
            ? [look.photoUrl]
            : []
          : stockTheme(look.slideTheme).shots;

    const payload = {
      tz: board.tz,
      name: board.name,
      city: board.city,
      lat: board.lat,
      lon: board.lon,
      ics: board.icsUrl,
      solixUrl: prefs?.solix?.jsonUrl ?? "",
      doorbellBridgeUrl: prefs?.doorbell?.bridgeUrl ?? DEFAULT_DOORBELL_BRIDGE_URL,
      doorbellStream: normalizeDoorbellStreamName(prefs?.doorbell?.streamName),
      apkUrl,
      theme: prefs?.theme ?? "auto",
      tools: { ...DEFAULT_TOOLS, ...prefs?.tools },
      look: {
        ...look,
        surface: normalizeVariation(look.surface),
        layout: normalizeMonitor(look.monitor),
        chart: normalizeSolixChart(look.solixChart),
        slots: normalizeSlots(look.slots),
        photos,
      },
      weather: data.weather ?? null,
      solix: data.solix ?? null,
      manualEvents: manual.map((event) => ({
        id: event.id,
        title: event.title,
        starts: event.start,
        place: event.place ?? "",
        allDay: event.allDay ?? false,
      })),
      events: merged.map((event) => ({
        id: event.id,
        title: event.title,
        starts: event.start,
        place: event.place ?? "",
        allDay: event.allDay ?? false,
      })),
    };

    try {
      const posted = await fetch(smeeUrl, {
        method: "POST",
        redirect: "error",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000),
      });
      return { ok: posted.ok, apkUrl };
    } catch {
      return { ok: false, apkUrl };
    }
  });

export const checkDoorbellBridge = createServerFn({ method: "GET" })
  .validator(z.object({ bridgeUrl: z.string().max(2048) }))
  .handler(async ({ data }): Promise<DoorbellBridgeHealth> => {
    const clean = normalizeDoorbellBridgeUrl(data.bridgeUrl);
    if (!clean) {
      return { ok: false, error: "Bitte eine gültige HTTPS-Bridge-URL eingeben." };
    }
    try {
      const { safeFetchPublicText } = await import("./url-safety.server");
      const fetched = await safeFetchPublicText(`${clean}/health`, {
        httpsOnly: true,
        timeoutMs: 9000,
        maxBytes: 64 * 1024,
      });
      if (!fetched.ok) {
        return {
          ok: false,
          error: `Bridge antwortet mit Status ${fetched.status}.`,
        };
      }
      const trimmed = fetched.text.trim();
      if (trimmed.toLowerCase() === "ok") {
        return {
          ok: false,
          error:
            "Diese URL liefert nur „ok“ (alte Bridge ohne go2rtc). Bitte die neue Render-URL (z. B. https://herd-tuya-bridge-1.onrender.com) eintragen.",
        };
      }
      let parsed: Record<string, unknown>;
      try {
        const json = JSON.parse(trimmed) as unknown;
        if (!json || typeof json !== "object" || Array.isArray(json)) {
          return { ok: false, error: "Bridge-/health liefert kein gültiges JSON-Objekt." };
        }
        parsed = json as Record<string, unknown>;
      } catch {
        return { ok: false, error: "Bridge-/health liefert kein gültiges JSON." };
      }
      return {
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
        lastDoorbellAt:
          typeof parsed.lastDoorbellAt === "string" ? parsed.lastDoorbellAt : null,
        lastTriggerReason:
          typeof parsed.lastTriggerReason === "string" ? parsed.lastTriggerReason : null,
      };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error && err.message
            ? err.message
            : "Render-Bridge nicht erreichbar (evtl. im Standby).",
      };
    }
  });

export const triggerDoorbellTest = createServerFn({ method: "POST" })
  .validator(
    z.object({
      boardId: z.string().min(8).max(80),
      live: z.boolean().optional(),
      silent: z.boolean().optional(),
    }),
  )
  .handler(async ({ data }): Promise<{ ok: boolean; event: DoorbellEvent | null }> => {
    const { assertSameSiteRequest } = await import("./auth/isolation.server");
    assertSameSiteRequest();

    const { query } = await import("./db");
    const { ensureBoardSmeeUrl, rowToBoard } = await import("./board.server");
    const { assertSafeSmeeUrl } = await import("./url-safety.server");
    type BoardRow = import("./board.server").BoardRow;

    const res = await query<BoardRow>(
      "SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards WHERE id = $1 LIMIT 1",
      [data.boardId],
    );
    const row = res.rows[0];
    if (!row) return { ok: false, event: null };

    const ensured = await ensureBoardSmeeUrl(row);
    const board = rowToBoard(ensured);
    const prefs = board.prefs ?? DEFAULT_PREFS;
    const bridgeUrl = prefs.doorbell?.bridgeUrl ?? DEFAULT_DOORBELL_BRIDGE_URL;
    const streamName = normalizeDoorbellStreamName(prefs.doorbell?.streamName);
    const cleanBridge = normalizeDoorbellBridgeUrl(bridgeUrl);
    let videoSupported = true;
    let note: string | undefined;
    let snapshotImage: string | undefined;

    if (cleanBridge) {
      try {
        const { safeFetchPublicText } = await import("./url-safety.server");
        const healthRes = await safeFetchPublicText(`${cleanBridge}/health`, {
          httpsOnly: true,
          timeoutMs: 2200,
          maxBytes: 32 * 1024,
        });
        if (healthRes.ok) {
          const parsed = JSON.parse(healthRes.text) as Record<string, unknown>;
          if (
            parsed &&
            parsed.webrtcSupported === false &&
            !parsed.allocatedStreamType &&
            parsed.go2rtcSourceMode !== "custom"
          ) {
            videoSupported = false;
            const model =
              typeof parsed.deviceProductName === "string" && parsed.deviceProductName
                ? `Modell ${parsed.deviceProductName}`
                : "Dieses Klingelmodell";
            if (parsed.snapshotReady === true) {
              snapshotImage = `${cleanBridge}/api/doorbell-pic.jpg?t=${Date.now()}`;
              note = `Klingel-Foto aktiv (${model} liefert kein Live-Video über Cloud-API).`;
            } else {
              note = `Klingel-Signal aktiv (${model} überträgt Live-Video nur in der Tuya/SmartLife-App).`;
            }
          }
        }
      } catch {
        // default to videoSupported=true when health probe times out
      }
    }

    const media = videoSupported
      ? buildDoorbellBridgeMedia(bridgeUrl, streamName)
      : snapshotImage
        ? { image: snapshotImage }
        : {};

    const event: DoorbellEvent = {
      id: `${data.live ? "live" : "test"}-${Date.now()}`,
      at: new Date().toISOString(),
      title: data.live ? "Haustür · Live-Kamera (go2rtc)" : "Klingel-Test · Haustür",
      source: data.live ? "webhook" : "test",
      ...media,
      durationSec: DOORBELL_DEFAULT_DURATION_SEC,
      silent: data.silent === true || data.live === true,
      videoSupported,
      ...(note ? { note } : {}),
    };

    try {
      const smeeUrl = assertSafeSmeeUrl(prefs.smeeUrl ?? "");
      const posted = await fetch(smeeUrl, {
        method: "POST",
        redirect: "error",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ doorbell: event }),
        signal: AbortSignal.timeout(5000),
      });
      return { ok: posted.ok, event };
    } catch {
      return { ok: false, event };
    }
  });
