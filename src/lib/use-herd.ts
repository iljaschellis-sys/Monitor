import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { manualToLive, mergeAgenda } from "./agenda";
import {
  createBoardEvent,
  deleteBoardEvent,
  fetchLiveStatus,
  getBoardSnapshot,
  pushMonitorFeed,
  saveBoardPatch,
  triggerDoorbellTest,
} from "./board.functions";
import {
  APK_RELEASE_URL,
  DEFAULT_DOORBELL_BRIDGE_URL,
  DEFAULT_PREFS,
  DEFAULT_SOLIX_URL,
  DEFAULT_TOOLS,
  type Board,
  type BoardLook,
  type BoardPrefs,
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
  normalizeIncomingDoorbell,
  type DoorbellEvent,
} from "./doorbell";
import { zonedParts } from "./format";
import { normalizeIcsUrl, parseIcsEvents } from "./ics";
import {
  normalizeMonitor,
  normalizeSlots,
  normalizeSolixChart,
  normalizeVariation,
} from "./look";
import { normalizeSolixUrl, parseSolixPayload } from "./solix";
import { stockTheme } from "./stock";

export type BoardPatch = Partial<Board> & {
  theme?: "auto" | "light" | "dark";
  look?: Partial<BoardLook>;
  tools?: Partial<Tools>;
  solix?: { jsonUrl?: string };
  doorbell?: { bridgeUrl?: string; streamName?: string };
  smeeUrl?: string;
};

export type Herd = {
  snap: BoardSnap | null;
  weather: WeatherNow | null;
  solix: SolixNow | null;
  feed: { events: LiveEvent[]; error?: string } | null;
  google: { events: LiveEvent[]; error?: string } | null;
  doorbell: DoorbellEvent | null;
  feedLink: string;
  error: string | null;
  saveBoard: (patch: BoardPatch) => Promise<void>;
  addEvent: (title: string, startsAt: string, place: string) => Promise<void>;
  removeEvent: (id: string) => Promise<void>;
  refreshLive: () => Promise<void>;
  pushFeed: () => Promise<boolean>;
  testDoorbell: (options?: { live?: boolean; silent?: boolean }) => Promise<boolean>;
  dismissDoorbell: () => void;
};

const LOCAL_SNAP_KEY = "herd.board-snap.v1";

const CLIENT_SENDER_ID =
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `tab-${Math.random().toString(36).slice(2)}-${Date.now()}`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function isSafeSmeeUrl(raw: string): boolean {
  return /^https:\/\/smee\.io\/[A-Za-z0-9_-]{4,100}$/.test(raw.trim());
}

export function createRandomSmeeUrl(): string {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    return `https://smee.io/herd-${hex}`;
  }
  const fallback = `${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`.slice(0, 24);
  return `https://smee.io/herd-${fallback.padEnd(24, "0")}`;
}

function makeDefaultSnap(code?: string): BoardSnap {
  const cleanCode =
    code?.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "") || "HERD0001";
  const now = new Date().toISOString();
  const todayEvening = new Date();
  todayEvening.setHours(19, 30, 0, 0);
  if (todayEvening.getTime() < Date.now()) {
    todayEvening.setDate(todayEvening.getDate() + 1);
  }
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
          bridgeUrl: DEFAULT_DOORBELL_BRIDGE_URL,
          streamName: "doorbell",
        },
        smeeUrl: createRandomSmeeUrl(),
      },
      createdAt: now,
    },
    events: [
      {
        id: "local-event-1",
        boardId: `local-${cleanCode.toLowerCase()}`,
        title: "Abendessen",
        startsAt: todayEvening.toISOString(),
        endsAt: null,
        place: "Küche",
        createdAt: now,
      },
    ],
  };
}

function normalizePrefs(raw: unknown): BoardPrefs {
  const prefs = isRecord(raw) ? (raw as BoardPrefs) : {};
  const rawSolix = isRecord(prefs?.solix) ? prefs.solix : null;
  const solixUrl =
    rawSolix && typeof rawSolix.jsonUrl === "string"
      ? normalizeSolixUrl(rawSolix.jsonUrl)
      : DEFAULT_SOLIX_URL;
  const rawDoorbell = isRecord(prefs?.doorbell) ? prefs.doorbell : null;
  const bridgeUrl =
    rawDoorbell && typeof rawDoorbell.bridgeUrl === "string"
      ? normalizeDoorbellBridgeUrl(rawDoorbell.bridgeUrl)
      : DEFAULT_DOORBELL_BRIDGE_URL;
  const streamName =
    rawDoorbell && typeof rawDoorbell.streamName === "string"
      ? normalizeDoorbellStreamName(rawDoorbell.streamName)
      : "doorbell";
  return {
    ...DEFAULT_PREFS,
    ...prefs,
    tools: {
      ...DEFAULT_TOOLS,
      ...(isRecord(prefs?.tools) ? prefs.tools : {}),
    },
    look: {
      ...DEFAULT_PREFS.look,
      ...(isRecord(prefs?.look) ? prefs.look : {}),
    },
    solix: {
      jsonUrl: solixUrl,
    },
    doorbell: {
      bridgeUrl,
      streamName,
    },
  };
}

function normalizeSnap(raw: unknown, code?: string): BoardSnap | null {
  if (!isRecord(raw) || !isRecord(raw.board)) return null;
  const rawBoard = raw.board as Partial<Board>;
  if (typeof rawBoard.id !== "string" || typeof rawBoard.code !== "string") {
    return null;
  }
  const fallback = makeDefaultSnap(code ?? rawBoard.code);
  const prefs = normalizePrefs(rawBoard.prefs);
  if (!prefs.smeeUrl || !isSafeSmeeUrl(prefs.smeeUrl)) {
    prefs.smeeUrl = fallback.board.prefs.smeeUrl;
  }
  return {
    board: {
      ...fallback.board,
      ...rawBoard,
      icsUrl:
        typeof rawBoard.icsUrl === "string"
          ? normalizeIcsUrl(rawBoard.icsUrl)
          : fallback.board.icsUrl,
      prefs,
    },
    events: Array.isArray(raw.events) ? raw.events : [],
  };
}

function readLocalSnap(code?: string): BoardSnap {
  if (typeof window !== "undefined") {
    try {
      const saved = window.localStorage.getItem(LOCAL_SNAP_KEY);
      if (saved) {
        const parsed = normalizeSnap(JSON.parse(saved), code);
        if (parsed) return parsed;
      }
    } catch {
      // ignore storage errors
    }
  }
  const fresh = makeDefaultSnap(code);
  writeLocalSnap(fresh);
  return fresh;
}

function writeLocalSnap(snap: BoardSnap): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_SNAP_KEY, JSON.stringify(snap));
  } catch {
    // ignore storage errors
  }
}

async function fetchBrowserWeather(
  lat: number | null,
  lon: number | null,
  tz: string,
): Promise<WeatherNow | null> {
  if (lat == null || lon == null) return null;
  try {
    const wUrl = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(String(lat))}&longitude=${encodeURIComponent(String(lon))}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=${encodeURIComponent(tz)}&forecast_days=1`;
    const res = await fetch(wUrl, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return null;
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
    if (typeof w.current?.temperature_2m !== "number") return null;
    return {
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
  } catch {
    return null;
  }
}

async function fetchBrowserSolix(rawUrl: string): Promise<SolixNow | null> {
  const trimmed = normalizeSolixUrl(rawUrl);
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") {
      return {
        ok: false,
        error: "Im Browser-Modus ist nur eine HTTPS-Solix-URL erlaubt.",
        solarW: null,
        homeW: null,
        gridW: null,
        batteryW: null,
        soc: null,
        totalKwh: null,
        savedEur: null,
      };
    }
    const res = await fetch(parsed.toString(), { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) {
      return {
        ok: false,
        error: `Solix-Endpunkt antwortet mit ${res.status}.`,
        solarW: null,
        homeW: null,
        gridW: null,
        batteryW: null,
        soc: null,
        totalKwh: null,
        savedEur: null,
      };
    }
    const raw: unknown = await res.json();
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
      savedEur: null,
    };
  }
}

async function fetchBrowserIcs(
  rawUrl: string,
  tz: string,
): Promise<{ events: LiveEvent[]; error?: string } | null> {
  const clean = normalizeIcsUrl(rawUrl);
  if (!clean) return null;
  try {
    const parsed = new URL(clean);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return {
        events: [],
        error: "Bitte einen gültigen iCloud- oder HTTPS-Kalenderlink eingeben.",
      };
    }
    const res = await fetch(parsed.toString(), { signal: AbortSignal.timeout(6000) });
    if (!res.ok) {
      return {
        events: [],
        error: `Kalender antwortet mit Status ${res.status}.`,
      };
    }
    const text = await res.text();
    return { events: parseIcsEvents(text, tz) };
  } catch {
    return {
      events: [],
      error:
        "iCloud-Kalender wird direkt auf dem Fire TV Stick geladen (im Browser wegen Apple-CORS blockiert).",
    };
  }
}

export async function searchBrowserCities(queryText: string): Promise<CityHit[]> {
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(queryText)}&count=6&language=de&format=json`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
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
      const label = [item.name, item.admin1, item.country].filter(Boolean).join(", ");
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
}

function buildDirectFeedPayload(
  snap: BoardSnap,
  weather: WeatherNow | null,
  feedEvents: LiveEvent[],
  solix: SolixNow | null,
) {
  const board = snap.board;
  const prefs = board?.prefs ?? DEFAULT_PREFS;
  const look: BoardLook = prefs?.look ?? DEFAULT_PREFS.look ?? {};
  const place = look.photoPlace ?? "off";
  const photos =
    place === "off"
      ? []
      : look.slideTheme === "eigen"
        ? look.photoUrl
          ? [look.photoUrl]
          : []
        : stockTheme(look.slideTheme).shots;
  const manual = manualToLive(snap.events ?? []);
  const merged = mergeAgenda([manual, feedEvents], board.tz, new Date(), {
    days: look.days ?? 2,
    allDay: look.allDay !== false,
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
    tools: { ...DEFAULT_TOOLS, ...prefs?.tools },
    look: {
      ...look,
      surface: normalizeVariation(look.surface),
      layout: normalizeMonitor(look.monitor),
      chart: normalizeSolixChart(look.solixChart),
      slots: normalizeSlots(look.slots),
      photos,
    },
    weather: weather ?? null,
    solix: solix ?? null,
    manualEvents: manual.map((e) => ({
      id: e.id,
      title: e.title,
      starts: e.start,
      place: e.place ?? "",
      allDay: e.allDay ?? false,
    })),
    events: merged.map((e) => ({
      id: e.id,
      title: e.title,
      starts: e.start,
      place: e.place ?? "",
      allDay: e.allDay ?? false,
    })),
  };
}

function makePushStamp(
  snap: BoardSnap,
  weather: WeatherNow | null,
  feedEvents: LiveEvent[],
  solix: SolixNow | null,
): string {
  const board = snap.board;
  return JSON.stringify({
    name: board.name,
    city: board.city,
    lat: board.lat,
    lon: board.lon,
    tz: board.tz,
    icsUrl: board.icsUrl,
    prefs: board.prefs ?? DEFAULT_PREFS,
    events: (snap.events ?? []).map(
      (e) => `${e.id}:${e.startsAt}:${e.title}:${e.place ?? ""}`,
    ),
    weatherTemp: weather?.temp ?? null,
    weatherCode: weather?.code ?? null,
    feedLen: feedEvents.length,
    soc: solix?.soc ?? null,
    solarW: solix?.solarW ?? null,
    homeW: solix?.homeW ?? null,
    gridW: solix?.gridW ?? null,
  });
}

export function useNight(
  theme: "auto" | "light" | "dark",
  tz: string,
): boolean {
  const compute = useCallback(() => {
    if (theme === "dark") return true;
    if (theme === "light") return false;
    const hour = zonedParts(tz, new Date()).hour;
    return hour >= 20 || hour < 7;
  }, [theme, tz]);

  const [night, setNight] = useState<boolean>(compute);

  useEffect(() => {
    setNight(compute());
    const id = window.setInterval(() => setNight(compute()), 60_000);
    return () => window.clearInterval(id);
  }, [compute]);

  return night;
}

export function useHerd(
  code?: string,
  options?: { listenFeed?: boolean },
): Herd {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [doorbell, setDoorbell] = useState<DoorbellEvent | null>(null);
  const doorbellTimerRef = useRef<number | null>(null);
  const localOnlyRef = useRef(false);
  const listenFeed = options?.listenFeed === true;

  const dismissDoorbell = useCallback(() => {
    if (doorbellTimerRef.current !== null) {
      window.clearTimeout(doorbellTimerRef.current);
      doorbellTimerRef.current = null;
    }
    setDoorbell(null);
  }, []);

  const showDoorbell = useCallback((event: DoorbellEvent) => {
    if (doorbellTimerRef.current !== null) {
      window.clearTimeout(doorbellTimerRef.current);
      doorbellTimerRef.current = null;
    }
    setDoorbell(event);
    const sec = event.durationSec ?? DOORBELL_DEFAULT_DURATION_SEC;
    doorbellTimerRef.current = window.setTimeout(() => {
      doorbellTimerRef.current = null;
      setDoorbell(null);
    }, sec * 1000);
  }, []);

  useEffect(() => {
    return () => {
      if (doorbellTimerRef.current !== null) {
        window.clearTimeout(doorbellTimerRef.current);
      }
    };
  }, []);

  const boardQuery = useQuery({
    queryKey: ["board", code ?? "default"],
    queryFn: async (): Promise<BoardSnap> => {
      try {
        const res = await getBoardSnapshot({ data: { code } });
        const normalized = normalizeSnap(res, code);
        if (normalized) {
          localOnlyRef.current = false;
          writeLocalSnap(normalized);
          return normalized;
        }
      } catch {
        // Fallback to local board snapshot on static hosting / offline mode
      }
      localOnlyRef.current = true;
      return readLocalSnap(code);
    },
    refetchInterval: () => (localOnlyRef.current ? false : 10_000),
  });

  const snap = normalizeSnap(boardQuery.data, code);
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
      normalizedSolixUrl,
    ],
    enabled: Boolean(board),
    queryFn: async () => {
      const lat = board?.lat ?? null;
      const lon = board?.lon ?? null;
      const tz = board?.tz ?? "Europe/Berlin";
      try {
        const res = await fetchLiveStatus({
          data: {
            lat,
            lon,
            tz,
            icsUrl: board?.icsUrl ?? "",
            solixUrl: normalizedSolixUrl,
          },
        });
        if (
          !(res instanceof Response) &&
          isRecord(res) &&
          ("weather" in res || "feed" in res || "solix" in res)
        ) {
          return res;
        }
      } catch {
        // Fallback to browser Open-Meteo weather when static hosting has no /_serverFn
      }
      const weather = await fetchBrowserWeather(lat, lon, tz);
      const solix = normalizedSolixUrl
        ? await fetchBrowserSolix(normalizedSolixUrl)
        : null;
      const feed = board?.icsUrl?.trim()
        ? await fetchBrowserIcs(board.icsUrl, tz)
        : null;
      return { weather, feed, solix };
    },
    refetchInterval: normalizedSolixUrl ? 5_000 : 120_000,
  });

  const weather = liveQuery.data?.weather ?? null;
  const solix = liveQuery.data?.solix ?? null;
  const feed = liveQuery.data?.feed ?? null;

  const latestWeatherRef = useRef<WeatherNow | null>(weather);
  const latestSolixRef = useRef<SolixNow | null>(solix);
  const latestFeedRef = useRef<{ events: LiveEvent[]; error?: string } | null>(feed);
  const lastPushedRef = useRef("");
  latestWeatherRef.current = weather;
  latestSolixRef.current = solix;
  latestFeedRef.current = feed;

  const pushFeed = useCallback(
    async (snapOverride?: BoardSnap): Promise<boolean> => {
      const freshSnap =
        snapOverride ??
        normalizeSnap(queryClient.getQueryData(["board", code ?? "default"]), code);
      if (!freshSnap?.board) return false;
      const currentBoard = freshSnap.board;
      const curWeather = latestWeatherRef.current;
      const curFeedEvents = latestFeedRef.current?.events ?? [];
      const curSolix = latestSolixRef.current;

      lastPushedRef.current = makePushStamp(
        freshSnap,
        curWeather,
        curFeedEvents,
        curSolix,
      );

      if (!localOnlyRef.current) {
        try {
          const res = await pushMonitorFeed({
            data: {
              boardId: currentBoard.id,
              weather: curWeather,
              feedEvents: curFeedEvents,
              solix: curSolix
                ? {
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
                    savedEur: curSolix.savedEur,
                  }
                : null,
            },
          });
          if (res && !(res instanceof Response) && isRecord(res) && typeof res.ok === "boolean") {
            return res.ok;
          }
          localOnlyRef.current = true;
        } catch {
          localOnlyRef.current = true;
        }
      }

      const smeeUrl = currentBoard.prefs?.smeeUrl?.trim() ?? "";
      if (!isSafeSmeeUrl(smeeUrl)) {
        return false;
      }
      try {
        const payload = buildDirectFeedPayload(
          freshSnap,
          curWeather,
          curFeedEvents,
          curSolix,
        );
        const posted = await fetch(smeeUrl, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(6000),
        });
        return posted.ok;
      } catch {
        return false;
      }
    },
    [queryClient, code],
  );

  useEffect(() => {
    if (listenFeed || !snap?.board) return;
    const stamp = makePushStamp(snap, weather, feed?.events ?? [], solix);
    if (stamp === lastPushedRef.current) return;
    const timer = window.setTimeout(() => {
      void pushFeed(snap);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [listenFeed, snap, weather, feed, solix, pushFeed]);

  // Listen to live Smee updates in Monitor mode (/ and /tv/$code)
  const smeeListenUrl = prefs?.smeeUrl ?? "";
  useEffect(() => {
    if (!listenFeed || !isSafeSmeeUrl(smeeListenUrl)) return;
    let source: EventSource | null = null;
    let wait = 1000;
    let timer: number | undefined;
    let closed = false;

    const connect = () => {
      if (closed) return;
      source?.close();
      source = new EventSource(smeeListenUrl);
      source.onopen = () => {
        wait = 1000;
      };
      source.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data) as { body?: unknown };
          let rawBody = msg?.body;
          if (typeof rawBody === "string") {
            rawBody = JSON.parse(rawBody);
          }
          if (!rawBody || !isRecord(rawBody)) return;
          const body = rawBody;

          if (body.doorbell) {
            const currentSnap =
              normalizeSnap(
                queryClient.getQueryData(["board", code ?? "default"]),
                code,
              ) ?? readLocalSnap(code);
            const incomingDoorbell = normalizeIncomingDoorbell(
              body.doorbell,
              currentSnap.board.prefs?.doorbell?.bridgeUrl,
              currentSnap.board.prefs?.doorbell?.streamName,
            );
            if (incomingDoorbell && currentSnap.board.prefs?.tools?.doorbell !== false) {
              showDoorbell(incomingDoorbell);
            }
          }

          if (body._sender === CLIENT_SENDER_ID) return;
          const hasBoardState =
            "tz" in body ||
            "look" in body ||
            "tools" in body ||
            "events" in body ||
            "manualEvents" in body ||
            "weather" in body ||
            "solix" in body;
          if (!hasBoardState) return;

          const prev =
            normalizeSnap(
              queryClient.getQueryData(["board", code ?? "default"]),
              code,
            ) ?? readLocalSnap(code);
          const rawLook = isRecord(body.look) ? body.look : {};
          const incomingLook = rawLook as Partial<BoardLook>;
          const incomingTools = isRecord(body.tools) ? (body.tools as Partial<Tools>) : {};
          const incomingManual = Array.isArray(body.manualEvents)
            ? body.manualEvents.map((item, idx) => {
                const rec = isRecord(item) ? item : {};
                return {
                  id: typeof rec.id === "string" ? rec.id : `remote-${idx}`,
                  boardId: prev.board.id,
                  title: typeof rec.title === "string" ? rec.title : "Termin",
                  startsAt: typeof rec.starts === "string" ? rec.starts : "",
                  endsAt: null,
                  place: typeof rec.place === "string" ? rec.place : "",
                  createdAt: prev.board.createdAt,
                };
              })
            : prev.events;

          const nextSnap: BoardSnap = {
            board: {
              ...prev.board,
              name: typeof body.name === "string" ? body.name : prev.board.name,
              city: typeof body.city === "string" ? body.city : prev.board.city,
              lat: typeof body.lat === "number" ? body.lat : prev.board.lat,
              lon: typeof body.lon === "number" ? body.lon : prev.board.lon,
              tz: typeof body.tz === "string" ? body.tz : prev.board.tz,
              icsUrl:
                typeof body.ics === "string"
                  ? normalizeIcsUrl(body.ics)
                  : prev.board.icsUrl,
              prefs: normalizePrefs({
                ...prev.board.prefs,
                theme:
                  body.theme === "light" || body.theme === "dark" || body.theme === "auto"
                    ? body.theme
                    : prev.board.prefs?.theme,
                tools: { ...prev.board.prefs?.tools, ...incomingTools },
                look: {
                  ...prev.board.prefs?.look,
                  ...incomingLook,
                  monitor:
                    typeof rawLook.layout === "string"
                      ? normalizeMonitor(rawLook.layout)
                      : normalizeMonitor(incomingLook.monitor ?? prev.board.prefs?.look?.monitor),
                  solixChart:
                    typeof rawLook.chart === "string"
                      ? normalizeSolixChart(rawLook.chart)
                      : normalizeSolixChart(
                          incomingLook.solixChart ?? prev.board.prefs?.look?.solixChart,
                        ),
                },
                solix:
                  typeof body.solixUrl === "string"
                    ? { jsonUrl: normalizeSolixUrl(body.solixUrl) }
                    : prev.board.prefs?.solix,
                doorbell:
                  typeof body.doorbellBridgeUrl === "string"
                    ? {
                        bridgeUrl: normalizeDoorbellBridgeUrl(body.doorbellBridgeUrl),
                        streamName: normalizeDoorbellStreamName(
                          typeof body.doorbellStream === "string"
                            ? body.doorbellStream
                            : prev.board.prefs?.doorbell?.streamName,
                        ),
                      }
                    : prev.board.prefs?.doorbell,
              }),
            },
            events: incomingManual,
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
              nextSnap.board.prefs?.solix?.jsonUrl ?? "",
            ];
            queryClient.setQueryData(liveKey, (oldLive: unknown) => {
              const prevLive = isRecord(oldLive) ? oldLive : {};
              return {
                weather: isRecord(body.weather)
                  ? (body.weather as WeatherNow)
                  : (prevLive.weather ?? null),
                solix: isRecord(body.solix)
                  ? (body.solix as SolixNow)
                  : (prevLive.solix ?? null),
                feed: isRecord(prevLive.feed) ? prevLive.feed : null,
              };
            });
          }
        } catch {
          // ignore malformed SSE messages
        }
      };
      source.onerror = () => {
        source?.close();
        timer = window.setTimeout(connect, wait);
        wait = Math.min(wait * 2, 15_000);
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
  }, [listenFeed, smeeListenUrl, queryClient, code, showDoorbell]);

  const saveBoard = useCallback(
    async (patch: BoardPatch) => {
      if (!board) return;
      setError(null);
      const normalizedSolixPatch =
        patch.solix && typeof patch.solix.jsonUrl === "string"
          ? { ...patch.solix, jsonUrl: normalizeSolixUrl(patch.solix.jsonUrl) }
          : patch.solix;
      const normalizedDoorbellPatch = patch.doorbell
        ? {
            ...(patch.doorbell.bridgeUrl !== undefined
              ? { bridgeUrl: normalizeDoorbellBridgeUrl(patch.doorbell.bridgeUrl) }
              : {}),
            ...(patch.doorbell.streamName !== undefined
              ? { streamName: normalizeDoorbellStreamName(patch.doorbell.streamName) }
              : {}),
          }
        : undefined;
      const applyLocalPatch = (): BoardSnap => {
        const current =
          normalizeSnap(queryClient.getQueryData(["board", code ?? "default"]), code) ??
          normalizeSnap(snap, code) ??
          readLocalSnap(code);
        const curBoard = current.board;
        const curPrefs = curBoard?.prefs ?? DEFAULT_PREFS;
        const nextSnap: BoardSnap = {
          ...current,
          board: {
            ...curBoard,
            name: patch.name ?? curBoard.name,
            city: patch.city ?? curBoard.city,
            lat: patch.lat !== undefined ? patch.lat : curBoard.lat,
            lon: patch.lon !== undefined ? patch.lon : curBoard.lon,
            tz: patch.tz ?? curBoard.tz,
            icsUrl:
              patch.icsUrl !== undefined
                ? normalizeIcsUrl(patch.icsUrl)
                : curBoard.icsUrl,
            prefs: normalizePrefs({
              ...curPrefs,
              ...(patch.smeeUrl ? { smeeUrl: patch.smeeUrl } : {}),
              ...(patch.theme ? { theme: patch.theme } : {}),
              ...(patch.tools ? { tools: { ...curPrefs.tools, ...patch.tools } } : {}),
              ...(patch.look ? { look: { ...curPrefs.look, ...patch.look } } : {}),
              ...(normalizedSolixPatch
                ? { solix: { ...curPrefs.solix, ...normalizedSolixPatch } }
                : {}),
              ...(normalizedDoorbellPatch
                ? { doorbell: { ...curPrefs.doorbell, ...normalizedDoorbellPatch } }
                : {}),
            }),
          },
        };
        writeLocalSnap(nextSnap);
        queryClient.setQueryData(["board", code ?? "default"], nextSnap);
        return nextSnap;
      };

      if (localOnlyRef.current) {
        const nextSnap = applyLocalPatch();
        void pushFeed(nextSnap);
        return;
      }

      try {
        const res = await saveBoardPatch({
          data: {
            boardId: board.id,
            name: patch.name,
            city: patch.city,
            lat: patch.lat,
            lon: patch.lon,
            tz: patch.tz,
            icsUrl: patch.icsUrl,
            theme: patch.theme,
            tools: patch.tools as Record<string, boolean> | undefined,
            look: patch.look as Record<string, unknown> | undefined,
            solix: normalizedSolixPatch,
            doorbell: normalizedDoorbellPatch,
          },
        });
        const updated = res instanceof Response ? null : normalizeSnap(res, code);
        if (updated) {
          writeLocalSnap(updated);
          queryClient.setQueryData(["board", code ?? "default"], updated);
          void pushFeed(updated);
          return;
        }
        localOnlyRef.current = true;
        const nextSnap = applyLocalPatch();
        void pushFeed(nextSnap);
      } catch (err) {
        if (localOnlyRef.current) {
          const nextSnap = applyLocalPatch();
          void pushFeed(nextSnap);
          return;
        }
        setError(
          err instanceof Error
            ? err.message
            : "Änderung konnte nicht gespeichert werden.",
        );
      }
    },
    [board, snap, code, queryClient, pushFeed],
  );

  const addEvent = useCallback(
    async (title: string, startsAt: string, place: string) => {
      if (!board) return;
      setError(null);
      const saveEventLocally = (): BoardSnap => {
        const current =
          normalizeSnap(queryClient.getQueryData(["board", code ?? "default"]), code) ??
          normalizeSnap(snap, code) ??
          readLocalSnap(code);
        const nextSnap: BoardSnap = {
          ...current,
          events: [
            ...current.events,
            {
              id: `local-${Date.now()}`,
              boardId: board.id,
              title,
              startsAt,
              endsAt: null,
              place,
              createdAt: new Date().toISOString(),
            },
          ],
        };
        writeLocalSnap(nextSnap);
        queryClient.setQueryData(["board", code ?? "default"], nextSnap);
        return nextSnap;
      };
      if (localOnlyRef.current) {
        const nextSnap = saveEventLocally();
        void pushFeed(nextSnap);
        return;
      }
      try {
        const created = await createBoardEvent({
          data: { boardId: board.id, title, startsAt, place },
        });
        if (created instanceof Response || !isRecord(created) || typeof created.id !== "string") {
          localOnlyRef.current = true;
          const nextSnap = saveEventLocally();
          void pushFeed(nextSnap);
          return;
        }
        await queryClient.invalidateQueries({
          queryKey: ["board", code ?? "default"],
        });
        void pushFeed();
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Termin konnte nicht gespeichert werden.",
        );
      }
    },
    [board, snap, code, queryClient, pushFeed],
  );

  const removeEvent = useCallback(
    async (eventId: string) => {
      if (!board) return;
      setError(null);
      const removeEventLocally = (): BoardSnap => {
        const current =
          normalizeSnap(queryClient.getQueryData(["board", code ?? "default"]), code) ??
          normalizeSnap(snap, code) ??
          readLocalSnap(code);
        const nextSnap: BoardSnap = {
          ...current,
          events: current.events.filter((e) => e.id !== eventId),
        };
        writeLocalSnap(nextSnap);
        queryClient.setQueryData(["board", code ?? "default"], nextSnap);
        return nextSnap;
      };
      if (localOnlyRef.current) {
        const nextSnap = removeEventLocally();
        void pushFeed(nextSnap);
        return;
      }
      try {
        const deleted = await deleteBoardEvent({ data: { boardId: board.id, eventId } });
        if (deleted instanceof Response || !isRecord(deleted) || deleted.ok !== true) {
          localOnlyRef.current = true;
          const nextSnap = removeEventLocally();
          void pushFeed(nextSnap);
          return;
        }
        await queryClient.invalidateQueries({
          queryKey: ["board", code ?? "default"],
        });
        void pushFeed();
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Termin konnte nicht entfernt werden.",
        );
      }
    },
    [board, snap, code, queryClient, pushFeed],
  );

  const refreshLive = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["live"] });
    void pushFeed();
  }, [queryClient, pushFeed]);

  const testDoorbell = useCallback(
    async (options?: { live?: boolean; silent?: boolean }): Promise<boolean> => {
      const currentSnap =
        normalizeSnap(queryClient.getQueryData(["board", code ?? "default"]), code) ??
        normalizeSnap(snap, code);
      if (!currentSnap?.board) return false;
      const currentBoard = currentSnap.board;
      const bridgeUrl =
        currentBoard.prefs?.doorbell?.bridgeUrl ?? DEFAULT_DOORBELL_BRIDGE_URL;
      const streamName = normalizeDoorbellStreamName(
        currentBoard.prefs?.doorbell?.streamName,
      );
      const live = options?.live === true;
      const silent = options?.silent === true || live;

      const buildFallbackEvent = async (): Promise<DoorbellEvent> => {
        const cleanBridge =
          bridgeUrl && /^https:\/\//i.test(bridgeUrl) ? bridgeUrl.replace(/\/+$/, "") : "";
        let videoSupported = true;
        let note: string | undefined;
        let snapshotImage: string | undefined;
        if (cleanBridge) {
          try {
            const hRes = await fetch(`${cleanBridge}/health`, {
              signal: AbortSignal.timeout(2200),
            });
            if (hRes.ok) {
              const parsed = (await hRes.json()) as Record<string, unknown>;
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
            // default videoSupported=true
          }
        }
        return {
          id: `${live ? "live" : "test"}-${Date.now()}`,
          at: new Date().toISOString(),
          title: live ? "Haustür · Live-Kamera (go2rtc)" : "Klingel-Test · Haustür",
          source: live ? "webhook" : "test",
          ...(videoSupported
            ? buildDoorbellBridgeMedia(bridgeUrl, streamName)
            : snapshotImage
              ? { image: snapshotImage }
              : {}),
          durationSec: DOORBELL_DEFAULT_DURATION_SEC,
          silent,
          videoSupported,
          ...(note ? { note } : {}),
        };
      };

      if (!localOnlyRef.current) {
        try {
          const res = await triggerDoorbellTest({
            data: { boardId: currentBoard.id, live, silent },
          });
          if (res && !(res instanceof Response) && isRecord(res)) {
            const ev = normalizeIncomingDoorbell(res.event, bridgeUrl, streamName);
            if (ev) showDoorbell(ev);
            if (res.ok === true) return true;
          }
        } catch {
          localOnlyRef.current = true;
        }
      }

      const fallbackEvent = await buildFallbackEvent();
      showDoorbell(fallbackEvent);
      const smeeUrl = currentBoard.prefs?.smeeUrl?.trim() ?? "";
      if (!isSafeSmeeUrl(smeeUrl)) return false;
      try {
        const posted = await fetch(smeeUrl, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ doorbell: fallbackEvent }),
          signal: AbortSignal.timeout(6000),
        });
        return posted.ok;
      } catch {
        return false;
      }
    },
    [queryClient, code, snap, showDoorbell],
  );

  const stablePushFeed = useCallback(() => pushFeed(), [pushFeed]);

  const feedLink = board?.prefs?.smeeUrl || "";

  return {
    snap,
    weather,
    solix,
    feed,
    google: null,
    doorbell,
    feedLink,
    error,
    saveBoard,
    addEvent,
    removeEvent,
    refreshLive,
    pushFeed: stablePushFeed,
    testDoorbell,
    dismissDoorbell,
  };
}
