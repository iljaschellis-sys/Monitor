import type { SolixNow } from "./board-types";

export function normalizeSolixUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string") {
    const cleaned = value.trim().replace(/\s*%$/, "");
    if (!cleaned) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function firstNum(obj: Record<string, unknown>, keys: string[]): number | null {
  for (const k of keys) {
    if (k in obj) {
      const n = toFiniteNumber(obj[k]);
      if (n !== null) return n;
    }
  }
  return null;
}

export function parseSolixPayload(rawInput: unknown): SolixNow {
  const root =
    rawInput && typeof rawInput === "object" && !Array.isArray(rawInput)
      ? (rawInput as Record<string, unknown>)
      : {};
  const nested =
    root.data && typeof root.data === "object" && !Array.isArray(root.data)
      ? (root.data as Record<string, unknown>)
      : root;

  if (nested.ok === false && typeof nested.error === "string" && nested.error.trim()) {
    return {
      ok: false,
      error: nested.error,
      solarW: null,
      homeW: null,
      gridW: null,
      batteryW: null,
      soc: null,
      totalKwh: null,
      savedEur: null,
    };
  }

  const solarW = firstNum(nested, [
    "solarW",
    "solar_w",
    "solar_power",
    "pv_power",
    "photovoltaic_power",
    "input_power",
    "solar",
  ]);
  const homeW = firstNum(nested, [
    "homeW",
    "home_w",
    "home_load",
    "load_power",
    "home_power",
    "to_home_load",
    "home",
  ]);
  const gridW = firstNum(nested, [
    "gridW",
    "grid_w",
    "grid_power",
    "grid_to_home_power",
    "grid",
  ]);
  const batteryW = firstNum(nested, [
    "batteryW",
    "battery_w",
    "battery_power",
    "charging_power",
    "battery",
  ]);
  const soc = firstNum(nested, ["soc", "battery_soc", "batterySoc", "soc_pct"]);
  const pv1W = firstNum(nested, ["pv1W", "pv1_w", "pv1"]);
  const pv2W = firstNum(nested, ["pv2W", "pv2_w", "pv2"]);
  const pv3W = firstNum(nested, ["pv3W", "pv3_w", "pv3"]);
  const pv4W = firstNum(nested, ["pv4W", "pv4_w", "pv4"]);
  const totalKwh = firstNum(nested, ["totalKwh", "total_kwh", "yield_kwh"]);
  const savedEur = firstNum(nested, ["savedEur", "saved_eur"]);
  const batteryStatus =
    typeof nested.batteryStatus === "string"
      ? nested.batteryStatus
      : typeof nested.status === "string"
        ? nested.status
        : null;

  const hasAnyMetric =
    solarW !== null ||
    homeW !== null ||
    gridW !== null ||
    batteryW !== null ||
    soc !== null;

  if (!hasAnyMetric) {
    return {
      ok: false,
      error: "Solix-Antwort enthält noch keine Messwerte.",
      solarW: null,
      homeW: null,
      gridW: null,
      batteryW: null,
      soc: null,
      totalKwh: null,
      savedEur: null,
    };
  }

  return {
    ok: true,
    solarW,
    homeW,
    gridW,
    batteryW,
    batteryStatus,
    soc,
    pv1W,
    pv2W,
    pv3W,
    pv4W,
    totalKwh,
    savedEur,
  };
}
