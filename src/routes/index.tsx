import { Check, Palette, Smartphone, Tv } from "lucide-react";
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { MonitorView } from "@/components/monitor-view";
import { RemoteView } from "@/components/remote-view";
import { DEFAULT_PREFS } from "@/lib/board-types";
import { cn } from "@/lib/cn";
import { DESIGN_VARIATIONS, normalizeVariation, shellLook } from "@/lib/look";
import { useHerd } from "@/lib/use-herd";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const herd = useHerd();
  const [mode, setMode] = useState<"monitor" | "remote">("monitor");
  const [menuOpen, setMenuOpen] = useState(false);
  const [anchor] = useState(() => new Date().toISOString());

  const prefs = herd.snap?.board?.prefs ?? DEFAULT_PREFS;
  const look = prefs?.look ?? DEFAULT_PREFS.look;
  const variationId = normalizeVariation(look?.surface);
  const activeVariation =
    DESIGN_VARIATIONS.find((item) => item.id === variationId) ?? DESIGN_VARIATIONS[0];
  const shellClass = shellLook(look, prefs?.theme === "dark");

  if (mode === "remote") {
    return (
      <div className={cn("relative min-h-dvh", shellClass)}>
        <RemoteView herd={herd} />
        <button
          type="button"
          className="btn btn-ghost fixed top-4 right-28 z-30 min-h-9 px-3 text-xs"
          onClick={() => setMode("monitor")}
        >
          <Tv className="size-3.5" />
          Monitor
        </button>
      </div>
    );
  }

  return (
    <div className={cn("shell relative min-h-dvh w-full lg:h-dvh lg:overflow-hidden", shellClass)}>
      <MonitorView
        herd={herd}
        anchor={anchor}
        onRemote={() => setMode("remote")}
      />

      {menuOpen ? (
        <div
          className="fixed inset-0 z-20"
          aria-hidden="true"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <div className="fixed top-5 right-5 z-30 flex items-center gap-2">
        <div className="relative">
          <button
            type="button"
            className="device-fab"
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <Palette className="size-3.5" strokeWidth={2} />
            {activeVariation.name}
          </button>

          {menuOpen ? (
            <div
              role="menu"
              aria-label="Design-Variationen"
              className="card absolute right-0 mt-2 w-72 p-2 shadow-xl"
            >
              <p className="kicker px-2 py-1.5">Design-Variation</p>
              <div className="mt-1 flex flex-col gap-1">
                {DESIGN_VARIATIONS.map((item) => {
                  const selected = item.id === variationId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      className={cn(
                        "flex items-center gap-2.5 rounded-[var(--herd-radius)] px-2.5 py-2 text-left transition-colors",
                        selected ? "bg-ink/10" : "hover:bg-ink/5",
                      )}
                      onClick={() => {
                        setMenuOpen(false);
                        void herd.saveBoard({ look: { surface: item.id } });
                      }}
                    >
                      <span className="flex shrink-0 -space-x-1" aria-hidden="true">
                        {item.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="size-3.5 rounded-full border border-black/20"
                            style={{ background: hex }}
                          />
                        ))}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold">{item.name}</span>
                        <span className="block truncate text-[11px] text-muted">{item.tagline}</span>
                      </span>
                      {selected ? <Check className="size-3.5 shrink-0 text-accent" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        <button
          type="button"
          className="device-fab"
          onClick={() => {
            setMenuOpen(false);
            setMode("remote");
          }}
        >
          <Smartphone className="size-3.5" strokeWidth={2.2} />
          iPhone
        </button>
      </div>
    </div>
  );
}
