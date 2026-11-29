import { memo } from "react";
import { ArrowDownToLine, ArrowUpFromLine, BatteryMedium, Euro, House, Sun, Zap, type LucideIcon } from "lucide-react";
import type { SolixChart, SolixNow } from "@/lib/board-types";

export const SOLIX_PALETTE = {
  solar: "#E2A322",
  home: "#E07A3D",
  grid: "#D25B4A",
  export: "#3E9B6D",
  battery: "#3AA89A",
  euro: "#C9A227",
} as const;

const ICONS: Record<"sun" | "house" | "grid" | "export" | "battery" | "euro" | "zap", LucideIcon> = {
  sun: Sun,
  house: House,
  grid: ArrowDownToLine,
  export: ArrowUpFromLine,
  battery: BatteryMedium,
  euro: Euro,
  zap: Zap,
};

function Mark({ kind, color, size = 16 }: { kind: keyof typeof ICONS; color: string; size?: number }) {
  const Icon = ICONS[kind];
  return (
    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl" style={{ background: `${color}26`, color }} aria-hidden="true">
      <Icon size={size} strokeWidth={2.2} />
    </span>
  );
}

function ColorKey() {
  const items = [
    ["Solar", SOLIX_PALETTE.solar],
    ["Haus", SOLIX_PALETTE.home],
    ["Bezug", SOLIX_PALETTE.grid],
    ["Einspeisung", SOLIX_PALETTE.export],
    ["Akku", SOLIX_PALETTE.battery],
  ] as const;
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1">
      {items.map(([name, color]) => (
        <span key={name} className="inline-flex items-center gap-1.5 text-xs text-muted">
          <i className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: color }} />
          {name}
          <span className="font-mono tabular-nums opacity-80">{color}</span>
        </span>
      ))}
    </div>
  );
}

export function wattsLabel(value: number | null): string {
  if (value == null) return "–";
  const abs = Math.abs(value);
  return abs >= 1000 ? `${(abs / 1000).toLocaleString("de-DE", { maximumFractionDigits: 1 })} kW` : `${Math.round(abs)} W`;
}

function gridName(value: number | null): string {
  if (value == null) return "Netz";
  if (value < -40) return "Einspeisung";
  if (value > 40) return "Bezug";
  return "Netz";
}

function gridColor(value: number | null): string {
  return value != null && value < -40 ? SOLIX_PALETTE.export : SOLIX_PALETTE.grid;
}

function gridKind(value: number | null): "grid" | "export" {
  return value != null && value < -40 ? "export" : "grid";
}

function Meter({ value, peak, color }: { value: number | null; peak: number; color: string }) {
  const width = value == null || value === 0 ? 0 : Math.max(6, Math.round((Math.abs(value) / peak) * 100));
  return (
    <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-ink/10">
      <div className="h-full rounded-full" style={{ width: `${width}%`, background: color }} />
    </div>
  );
}

function RingMark({ soc, size = "h-28 w-28" }: { soc: number | null; size?: string }) {
  const clamped = soc == null ? null : Math.max(0, Math.min(100, soc));
  const radius = 34;
  const turn = 2 * Math.PI * radius;
  const filled = clamped == null ? 0 : (clamped / 100) * turn;
  return (
    <div className={`relative grid shrink-0 place-items-center ${size}`}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="9" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={SOLIX_PALETTE.battery}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${turn - filled}`}
          transform="rotate(-90 50 50)"
        />
      </svg>
      <div className="text-center">
        <p className="font-display text-4xl italic leading-none tabular-nums">{clamped == null ? "–" : Math.round(clamped)}</p>
        <p className="text-xs tracking-wide text-muted">Akku</p>
      </div>
    </div>
  );
}

function RingChart({ now }: { now: SolixNow }) {
  const rows = [
    { key: "solar", label: "Solar", watts: now.solarW, color: SOLIX_PALETTE.solar, kind: "sun" as const },
    { key: "home", label: "Haus", watts: now.homeW, color: SOLIX_PALETTE.home, kind: "house" as const },
    { key: "grid", label: gridName(now.gridW), watts: now.gridW, color: gridColor(now.gridW), kind: gridKind(now.gridW) },
  ];
  const peak = Math.max(500, ...rows.map((row) => Math.abs(row.watts ?? 0)));
  return (
    <div className="mt-3 flex items-center gap-4">
      <RingMark soc={now.soc} />
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        {rows.map((row) => (
          <div key={row.key} className="flex items-center gap-2">
            <Mark kind={row.kind} color={row.color} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-muted">{row.label}</span>
                <span className="tabular-nums">{wattsLabel(row.watts)}</span>
              </div>
              <Meter value={row.watts} peak={peak} color={row.color} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DashboardChart({ now }: { now: SolixNow }) {
  const tiles = [
    { key: "solar", label: "Solar", value: wattsLabel(now.solarW), color: SOLIX_PALETTE.solar, kind: "sun" as const },
    { key: "home", label: "Haus", value: wattsLabel(now.homeW), color: SOLIX_PALETTE.home, kind: "house" as const },
    { key: "grid", label: gridName(now.gridW), value: wattsLabel(now.gridW), color: gridColor(now.gridW), kind: gridKind(now.gridW) },
    { key: "soc", label: "Akku", value: now.soc == null ? "–" : `${Math.round(now.soc)} %`, color: SOLIX_PALETTE.battery, kind: "battery" as const },
  ];
  return (
    <div className="mt-3 grid gap-3">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.key} className="rounded-2xl bg-ink/5 px-3 py-3">
            <div className="flex items-center gap-2">
              <Mark kind={tile.kind} color={tile.color} />
              <p className="text-xs text-muted">{tile.label}</p>
            </div>
            <p className="mt-2 font-display text-3xl italic leading-none tabular-nums">{tile.value}</p>
          </div>
        ))}
      </div>
      <ColorKey />
    </div>
  );
}

function FlowNode({ title, value, note, kind, color }: { title: string; value: string; note?: string; kind: keyof typeof ICONS; color: string }) {
  return (
    <div className="min-w-0 flex-1 rounded-2xl bg-ink/5 px-2 py-3 text-center">
      <div className="flex justify-center">
        <Mark kind={kind} color={color} />
      </div>
      <p className="mt-2 text-xs text-muted">{title}</p>
      <p className="mt-1 truncate font-display text-2xl italic leading-none tabular-nums">{value}</p>
      {note ? <p className="mt-1 text-xs text-muted">{note}</p> : null}
    </div>
  );
}

function FlowChart({ now }: { now: SolixNow }) {
  const grid = now.gridW ?? 0;
  const intoHouse = grid >= -40;
  const soc = now.soc == null ? 0 : Math.max(0, Math.min(100, now.soc));
  return (
    <div className="mt-3 flex flex-col gap-3">
      <div className="flex items-stretch gap-1">
        <FlowNode title="Solar" value={wattsLabel(now.solarW)} note="Erzeugung" kind="sun" color={SOLIX_PALETTE.solar} />
        <span className="self-center text-lg text-muted" aria-hidden="true">→</span>
        <FlowNode title="Haus" value={wattsLabel(now.homeW)} note="Verbrauch" kind="house" color={SOLIX_PALETTE.home} />
        <span className="self-center text-lg text-muted" aria-hidden="true">{intoHouse ? "←" : "→"}</span>
        <FlowNode title="Netz" value={wattsLabel(now.gridW)} note={gridName(now.gridW)} kind={gridKind(now.gridW)} color={gridColor(now.gridW)} />
      </div>
      <div>
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-muted">Akku</span>
          <span className="tabular-nums">{now.soc == null ? "–" : `${Math.round(now.soc)} %`}</span>
        </div>
        <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-ink/10">
          <div className="h-full rounded-full" style={{ width: `${soc}%`, background: SOLIX_PALETTE.battery }} />
        </div>
      </div>
    </div>
  );
}

function BalanceChart({ now }: { now: SolixNow }) {
  const home = Math.max(0, now.homeW ?? 0);
  const solar = Math.max(0, now.solarW ?? 0);
  const cover = home <= 0 ? 0 : Math.min(100, Math.round((Math.min(solar, home) / home) * 100));
  const grid = now.gridW ?? 0;
  const sentence =
    grid < -40 ? `${wattsLabel(grid)} gehen ins Netz` : grid > 40 ? `${wattsLabel(grid)} kommen aus dem Netz` : "Das Netz ist gerade ruhig";
  return (
    <div className="mt-3">
      <p className="font-display text-5xl italic leading-none tabular-nums">
        {cover}
        <span className="text-2xl"> %</span>
      </p>
      <p className="mt-1 text-sm text-muted">vom Hausverbrauch deckt die Sonne</p>
      <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-ink/10">
        <div style={{ width: `${cover}%`, background: SOLIX_PALETTE.solar }} />
        <div style={{ width: `${100 - cover}%`, background: grid < -40 ? SOLIX_PALETTE.export : SOLIX_PALETTE.grid }} />
      </div>
      <div className="mt-2 flex justify-between gap-3 text-sm text-muted">
        <span>Sonne {wattsLabel(now.solarW)}</span>
        <span>Haus {wattsLabel(now.homeW)}</span>
      </div>
      <p className="mt-2 text-sm">
        {sentence}
        {" · Akku "}
        {now.soc == null ? "–" : `${Math.round(now.soc)} %`}
      </p>
    </div>
  );
}

function TilesChart({ now }: { now: SolixNow }) {
  const tiles = [
    { label: "Akku", value: now.soc == null ? "–" : `${Math.round(now.soc)} %`, color: SOLIX_PALETTE.battery, kind: "battery" as const },
    { label: "Solar", value: wattsLabel(now.solarW), color: SOLIX_PALETTE.solar, kind: "sun" as const },
    { label: "Haus", value: wattsLabel(now.homeW), color: SOLIX_PALETTE.home, kind: "house" as const },
    { label: gridName(now.gridW), value: wattsLabel(now.gridW), color: gridColor(now.gridW), kind: gridKind(now.gridW) },
  ];
  return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      {tiles.map((tile) => (
        <div key={tile.label} className="rounded-2xl bg-ink/5 px-3 py-3">
          <div className="flex items-center gap-2">
            <Mark kind={tile.kind} color={tile.color} />
            <p className="text-xs text-muted">{tile.label}</p>
          </div>
          <p className="mt-2 font-display text-3xl italic leading-none tabular-nums">{tile.value}</p>
        </div>
      ))}
    </div>
  );
}

function ColumnsChart({ now }: { now: SolixNow }) {
  const items = [
    { key: "solar", label: "Solar", watts: now.solarW, color: SOLIX_PALETTE.solar },
    { key: "home", label: "Haus", watts: now.homeW, color: SOLIX_PALETTE.home },
    { key: "grid", label: gridName(now.gridW), watts: now.gridW, color: gridColor(now.gridW) },
  ];
  const peak = Math.max(500, ...items.map((item) => Math.abs(item.watts ?? 0)));
  return (
    <div className="mt-3 flex items-end gap-4">
      <div className="flex h-36 flex-1 items-end justify-around gap-2">
        {items.map((item) => {
          const height = item.watts == null || item.watts === 0 ? 4 : Math.max(10, Math.round((Math.abs(item.watts) / peak) * 100));
          return (
            <div key={item.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
              <span className="mb-1 text-xs tabular-nums">{wattsLabel(item.watts)}</span>
              <div className="w-full max-w-14 rounded-t-xl" style={{ height: `${height}%`, background: item.color }} />
              <span className="mt-1 truncate text-xs text-muted">{item.label}</span>
            </div>
          );
        })}
      </div>
      <RingMark soc={now.soc} size="h-24 w-24" />
    </div>
  );
}

function StripChart({ now }: { now: SolixNow }) {
  const cells = [
    { label: "Akku", value: now.soc == null ? "–" : `${Math.round(now.soc)} %`, color: SOLIX_PALETTE.battery, kind: "battery" as const },
    { label: "Solar", value: wattsLabel(now.solarW), color: SOLIX_PALETTE.solar, kind: "sun" as const },
    { label: "Haus", value: wattsLabel(now.homeW), color: SOLIX_PALETTE.home, kind: "house" as const },
    { label: gridName(now.gridW), value: wattsLabel(now.gridW), color: gridColor(now.gridW), kind: gridKind(now.gridW) },
  ];
  return (
    <div className="mt-3 grid grid-cols-4 gap-2">
      {cells.map((cell) => (
        <div key={cell.label} className="min-w-0 text-center">
          <div className="flex justify-center">
            <Mark kind={cell.kind} color={cell.color} />
          </div>
          <p className="mt-1 truncate text-xs text-muted">{cell.label}</p>
          <p className="mt-1 truncate font-display text-2xl italic leading-none tabular-nums">{cell.value}</p>
        </div>
      ))}
    </div>
  );
}

export const SolixViz = memo(function SolixViz({ now, chart }: { now: SolixNow; chart: SolixChart }) {
  let main = <RingChart now={now} />;
  if (chart === "dashboard") main = <DashboardChart now={now} />;
  else if (chart === "fluss") main = <FlowChart now={now} />;
  else if (chart === "bilanz") main = <BalanceChart now={now} />;
  else if (chart === "kacheln") main = <TilesChart now={now} />;
  else if (chart === "saeulen") main = <ColumnsChart now={now} />;
  else if (chart === "zeile") main = <StripChart now={now} />;
  return (
    <div>
      {main}
      <SolixDetails now={now} />
    </div>
  );
});

function amount(value: number | null, digits: number): string {
  if (value == null) return "–";
  return value.toLocaleString("de-DE", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function signedWatts(value: number | null): string {
  if (value == null) return "–";
  if (value < 0) return `−${wattsLabel(value)}`;
  return wattsLabel(value);
}

function SolixDetails({ now }: { now: SolixNow }) {
  const strings = [now.pv1W, now.pv2W, now.pv3W, now.pv4W];
  const anyString = strings.some((value) => value != null);
  const hasBattery = now.batteryW != null || Boolean(now.batteryStatus);
  const hasTotals = now.totalKwh != null || now.savedEur != null;
  if (!anyString && !hasBattery && !hasTotals) return null;
  const peak = Math.max(1, ...strings.map((value) => Math.abs(value ?? 0)));
  return (
    <div className="mt-4 grid gap-2">
      <div className="grid grid-cols-3 gap-2">
        <Figure label="Speicher" value={signedWatts(now.batteryW)} unit={now.batteryStatus ?? "Leistung"} kind="battery" color={SOLIX_PALETTE.battery} />
        <Figure label="Ertrag" value={amount(now.totalKwh, 0)} unit="kWh gesamt" kind="zap" color={SOLIX_PALETTE.solar} />
        <Figure label="Ersparnis" value={amount(now.savedEur, 0)} unit="Euro" kind="euro" color={SOLIX_PALETTE.euro} />
      </div>
      {anyString ? (
        <div className="grid grid-cols-4 gap-2">
          {strings.map((value, index) => {
            const width = value == null || value === 0 ? 0 : Math.max(8, Math.round((Math.abs(value) / peak) * 100));
            return (
              <div key={index} className="rounded-2xl bg-ink/5 px-2 py-2">
                <div className="flex items-baseline justify-between gap-1">
                  <span className="text-[11px] tracking-wide text-muted">PV{index + 1}</span>
                  <span className="text-xs tabular-nums">{value == null ? "–" : wattsLabel(value)}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/10">
                  <div className="h-full rounded-full" style={{ width: `${width}%`, background: SOLIX_PALETTE.solar }} />
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function Figure({ label, value, unit, kind, color }: { label: string; value: string; unit: string; kind: keyof typeof ICONS; color: string }) {
  return (
    <div className="min-w-0 rounded-2xl bg-ink/5 px-3 py-2.5">
      <div className="flex items-center gap-2">
        <Mark kind={kind} color={color} size={15} />
        <p className="truncate text-[11px] tracking-wide text-muted uppercase">{label}</p>
      </div>
      <p className="mt-2 truncate font-display text-2xl italic leading-none tabular-nums">{value}</p>
      <p className="mt-1 truncate text-xs text-muted">{unit}</p>
    </div>
  );
}
