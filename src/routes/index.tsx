import { Smartphone, Tv } from "lucide-react";
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { MonitorView } from "@/components/monitor-view";
import { RemoteView } from "@/components/remote-view";
import { cn } from "@/lib/cn";
import { useHerd, useNight } from "@/lib/use-herd";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const herd = useHerd();
  const [mode, setMode] = useState<"monitor" | "remote">("monitor");
  const [anchor] = useState(() => new Date().toISOString());
  const snap = herd.snap;
  const night = useNight(
    snap?.board?.prefs?.theme ?? "auto",
    snap?.board?.tz ?? "Europe/Berlin",
  );

  if (mode === "remote") {
    return (
      <div className="relative min-h-dvh">
        <RemoteView herd={herd} />
        <button
          type="button"
          className="btn btn-ghost fixed top-4 right-28 z-30 min-h-9 px-3 text-sm"
          onClick={() => setMode("monitor")}
        >
          <Tv className="size-4" />
          Monitor
        </button>
      </div>
    );
  }

  return (
    <div className={cn("shell flex min-h-dvh flex-col", night && "night")}>
      <header className="flex items-center justify-between gap-4 px-5 pt-4 pb-1">
        <div className="min-w-0">
          <p className="kicker">Küchenmonitor</p>
          <h1 className="font-display text-3xl italic leading-tight">
            {snap?.board?.name || "Herd"}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {snap?.board ? (
            <div className="text-right">
              <p className="text-xs font-medium">{snap.board.city || "Küche"}</p>
              <p className="font-mono text-xs tracking-wider text-muted">
                {snap.board.code}
              </p>
            </div>
          ) : null}
          <button
            type="button"
            className="btn btn-ghost min-h-9 px-3 text-sm"
            onClick={() => setMode("remote")}
          >
            <Smartphone className="size-4" />
            iPhone
          </button>
        </div>
      </header>
      <div className="flex-1">
        <MonitorView
          herd={herd}
          anchor={anchor}
          onRemote={() => setMode("remote")}
        />
      </div>
    </div>
  );
}
