function svgBackdrop(stops: [string, string, string]): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${stops[0]}"/><stop offset="55%" stop-color="${stops[1]}"/><stop offset="100%" stop-color="${stops[2]}"/></linearGradient></defs><rect width="1600" height="900" fill="url(#g)"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const STOCK_THEMES: { id: string; name: string; shots: string[] }[] = [
  {
    id: "wald",
    name: "Wald",
    shots: [svgBackdrop(["#172219", "#2c422c", "#506d48"])],
  },
  {
    id: "abend",
    name: "Abend",
    shots: [svgBackdrop(["#241712", "#623724", "#b4673d"])],
  },
  {
    id: "oliven",
    name: "Oliven",
    shots: [svgBackdrop(["#1f1f16", "#585633", "#9b8b42"])],
  },
  {
    id: "schiefer",
    name: "Schiefer",
    shots: [svgBackdrop(["#1d1f26", "#454249", "#8c6953"])],
  },
  {
    id: "kirsche",
    name: "Kirsche",
    shots: [svgBackdrop(["#24161a", "#5f2a38", "#9f4b5e"])],
  },
  {
    id: "schnee",
    name: "Schnee",
    shots: [svgBackdrop(["#cad5e0", "#8fa1b5", "#516278"])],
  },
];

export function stockTheme(id?: string): { id: string; name: string; shots: string[] } {
  return STOCK_THEMES.find((t) => t.id === id) ?? STOCK_THEMES[0];
}
