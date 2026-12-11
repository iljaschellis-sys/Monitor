export const APK_RELEASE_URL =
  "https://github.com/iljaschellis-sys/Monitor/releases/download/v.1.0/herd-monitor.apk";

export type Tools = {
  clock: boolean;
  date: boolean;
  week: boolean;
  weather: boolean;
  rain: boolean;
  calendar: boolean;
  allday: boolean;
  nextUp: boolean;
  countdown: boolean;
  note: boolean;
  solix: boolean;
};

export const DEFAULT_TOOLS: Tools = {
  clock: true,
  date: true,
  week: true,
  weather: true,
  rain: true,
  calendar: true,
  allday: true,
  nextUp: true,
  countdown: true,
  note: true,
  solix: true,
};

export const DEFAULT_SOLIX_URL = "https://solix-live.onrender.com/";

export const DEFAULT_PREFS: BoardPrefs = {
  theme: "auto",
  tools: { ...DEFAULT_TOOLS },
  look: {
    monitor: "spalte",
    trioBlock: false,
    days: 2,
    allDay: true,
    photoPlace: "off",
    solixChart: "ring",
  },
  solix: {
    jsonUrl: DEFAULT_SOLIX_URL,
  },
};

export type BlockId = keyof Tools;
export type BlockSize = "xs" | "s" | "m" | "l";
export type Slots = Record<BlockId, { size: BlockSize }>;

export type MonitorLayout =
  | "spalte"
  | "buehne"
  | "leiste"
  | "kacheln"
  | "poster"
  | "fokus"
  | "streifen"
  | "rahmen"
  | "stapel"
  | "wetter"
  | "woche"
  | "notiz"
  | "frei";

export type SolixChart =
  | "ring"
  | "dashboard"
  | "fluss"
  | "bilanz"
  | "kacheln"
  | "saeulen"
  | "zeile";

export type SolixNow = {
  ok: boolean;
  error?: string;
  solarW: number | null;
  homeW: number | null;
  gridW: number | null;
  batteryW: number | null;
  batteryStatus?: string | null;
  soc: number | null;
  pv1W?: number | null;
  pv2W?: number | null;
  pv3W?: number | null;
  pv4W?: number | null;
  totalKwh: number | null;
  savedEur: number | null;
};

export type BoardEvent = {
  id: string;
  boardId: string;
  title: string;
  startsAt: string;
  endsAt: string | null;
  place: string;
  createdAt: string;
};

export type LiveEvent = {
  id: string;
  title: string;
  start: string;
  end?: string | null;
  allDay?: boolean;
  place?: string;
  source: "tafel" | "icloud" | "google";
};

export type CityHit = {
  city: string;
  lat: number;
  lon: number;
  tz: string;
};

export type WeatherNow = {
  temp: number;
  low: number;
  high: number;
  wind: number;
  code: number;
  rainChance?: number;
};

export type DesignVariation =
  | "editorial"
  | "firetv"
  | "pergament"
  | "nordic"
  | "botanik";

export type BoardLook = {
  monitor?: MonitorLayout;
  trioBlock?: boolean;
  slots?: Partial<Slots>;
  solixChart?: SolixChart;
  photoPlace?: "off" | "background";
  photoUrl?: string;
  slideTheme?: string;
  slideSeconds?: 10 | 20 | 30 | 60 | 300;
  background?: string;
  surface?: DesignVariation | string;
  days?: 1 | 2 | 3 | 7 | 14;
  allDay?: boolean;
  hour12?: boolean;
  seconds?: boolean;
};

export type BoardPrefs = {
  theme?: "auto" | "light" | "dark";
  tools?: Partial<Tools>;
  look?: BoardLook;
  google?: boolean;
  smeeUrl?: string;
  solix?: {
    jsonUrl?: string;
  };
  apk?: {
    url: string;
    version: string;
  };
};

export type Board = {
  id: string;
  code: string;
  name: string;
  city: string;
  lat: number | null;
  lon: number | null;
  tz: string;
  icsUrl: string;
  prefs: BoardPrefs;
  createdAt: string;
};

export type BoardSnap = {
  board: Board;
  events: BoardEvent[];
};

export type DoorbellSource = "tuya" | "test" | "webhook";

export type DoorbellEvent = {
  id: string;
  at: string;
  title: string;
  image?: string;
  streamUrl?: string;
  silent?: boolean;
  source: DoorbellSource;
  durationSec?: number;
};

export type TuyaBridgeStatus = {
  configured: boolean;
  webhookConfigured: boolean;
  region: string;
  openMqState: "disabled" | "connecting" | "connected" | "backoff";
  lastEventAt: string | null;
  lastError: string | null;
};
