import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  createBoardEvent,
  deleteBoardEvent,
  fetchLiveStatus,
  getBoardSnapshot,
  pushMonitorFeed,
  saveBoardPatch,
} from "./board.functions";
import type {
  Board,
  BoardLook,
  BoardSnap,
  LiveEvent,
  SolixNow,
  Tools,
  WeatherNow,
} from "./board-types";
import { zonedParts } from "./format";

export type BoardPatch = Partial<Board> & {
  theme?: "auto" | "light" | "dark";
  look?: Partial<BoardLook>;
  tools?: Partial<Tools>;
  solix?: { jsonUrl?: string };
};

export type Herd = {
  snap: BoardSnap | null;
  weather: WeatherNow | null;
  solix: SolixNow | null;
  feed: { events: LiveEvent[]; error?: string } | null;
  google: { events: LiveEvent[]; error?: string } | null;
  feedLink: string;
  error: string | null;
  saveBoard: (patch: BoardPatch) => Promise<void>;
  addEvent: (title: string, startsAt: string, place: string) => Promise<void>;
  removeEvent: (id: string) => Promise<void>;
  refreshLive: () => Promise<void>;
  pushFeed: () => Promise<boolean>;
};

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

export function useHerd(code?: string): Herd {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const boardQuery = useQuery({
    queryKey: ["board", code ?? "default"],
    queryFn: () => getBoardSnapshot({ data: { code } }),
    refetchInterval: 10_000,
  });

  const snap = boardQuery.data ?? null;
  const board = snap?.board;

  const liveQuery = useQuery({
    queryKey: [
      "live",
      board?.id ?? "none",
      board?.lat ?? null,
      board?.lon ?? null,
      board?.tz ?? "Europe/Berlin",
      board?.icsUrl ?? "",
      board?.prefs.solix?.jsonUrl ?? "",
    ],
    enabled: Boolean(board),
    queryFn: () =>
      fetchLiveStatus({
        data: {
          lat: board?.lat ?? null,
          lon: board?.lon ?? null,
          tz: board?.tz ?? "Europe/Berlin",
          icsUrl: board?.icsUrl ?? "",
          solixUrl: board?.prefs.solix?.jsonUrl ?? "",
        },
      }),
    refetchInterval: board?.prefs.solix?.jsonUrl ? 5_000 : 120_000,
  });

  const weather = liveQuery.data?.weather ?? null;
  const solix = liveQuery.data?.solix ?? null;
  const feed = liveQuery.data?.feed ?? null;

  const pushFeed = useCallback(async (): Promise<boolean> => {
    if (!board) return false;
    try {
      const res = await pushMonitorFeed({
        data: {
          boardId: board.id,
          weather,
          feedEvents: feed?.events ?? [],
          solix: solix
            ? {
                ok: solix.ok,
                solarW: solix.solarW,
                homeW: solix.homeW,
                gridW: solix.gridW,
                batteryW: solix.batteryW,
                batteryStatus: solix.batteryStatus ?? null,
                soc: solix.soc,
                pv1W: solix.pv1W ?? null,
                pv2W: solix.pv2W ?? null,
                pv3W: solix.pv3W ?? null,
                pv4W: solix.pv4W ?? null,
                totalKwh: solix.totalKwh,
                savedEur: solix.savedEur,
              }
            : null,
        },
      });
      return res.ok;
    } catch {
      return false;
    }
  }, [board, weather, feed?.events, solix]);

  const lastPushedRef = useRef("");
  useEffect(() => {
    if (!board) return;
    const stamp = JSON.stringify({
      board: board.prefs,
      city: board.city,
      icsUrl: board.icsUrl,
      events: snap?.events.map((e) => `${e.id}:${e.startsAt}:${e.title}`),
      weatherTemp: weather?.temp,
      feedLen: feed?.events.length ?? 0,
      soc: solix?.soc,
    });
    if (stamp === lastPushedRef.current) return;
    lastPushedRef.current = stamp;
    void pushFeed();
  }, [board, snap?.events, weather?.temp, feed?.events.length, solix?.soc, pushFeed]);

  const saveBoard = useCallback(
    async (patch: BoardPatch) => {
      if (!board) return;
      setError(null);
      try {
        const updated = await saveBoardPatch({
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
            solix: patch.solix,
          },
        });
        queryClient.setQueryData(["board", code ?? "default"], updated);
        void pushFeed();
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Änderung konnte nicht gespeichert werden.",
        );
      }
    },
    [board, code, queryClient, pushFeed],
  );

  const addEvent = useCallback(
    async (title: string, startsAt: string, place: string) => {
      if (!board) return;
      setError(null);
      try {
        await createBoardEvent({
          data: { boardId: board.id, title, startsAt, place },
        });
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
    [board, code, queryClient, pushFeed],
  );

  const removeEvent = useCallback(
    async (eventId: string) => {
      if (!board) return;
      setError(null);
      try {
        await deleteBoardEvent({ data: { boardId: board.id, eventId } });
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
    [board, code, queryClient, pushFeed],
  );

  const refreshLive = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["live"] });
    void pushFeed();
  }, [queryClient, pushFeed]);

  const feedLink = board?.prefs.smeeUrl || "";

  return {
    snap,
    weather,
    solix,
    feed,
    google: null,
    feedLink,
    error,
    saveBoard,
    addEvent,
    removeEvent,
    refreshLive,
    pushFeed,
  };
}
