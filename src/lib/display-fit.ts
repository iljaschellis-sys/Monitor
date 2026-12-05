export type DisplayFormat = "mobile" | "portrait" | "compact" | "wide" | "ultrawide";

export interface DisplayFit {
  format: DisplayFormat;
  scale: number;
  basePx: number;
  width: number;
  height: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function computeDisplayFit(
  width: number,
  height: number,
  options?: { embedded?: boolean },
): DisplayFit {
  if (options?.embedded) {
    return {
      format: "wide",
      scale: 1,
      basePx: 16,
      width: 1280,
      height: 720,
    };
  }

  const w = Number.isFinite(width) && width > 0 ? width : 1280;
  const h = Number.isFinite(height) && height > 0 ? height : 720;
  const ratio = w / h;

  let format: DisplayFormat;
  let scale: number;

  if (w <= 640 && !(ratio >= 1.35 && h <= 460)) {
    format = "mobile";
    scale = clamp(w / 400, 0.85, 1.05);
  } else if (ratio < 0.98) {
    format = "portrait";
    scale = clamp(Math.min(w / 720, h / 1280), 0.72, 1.85);
  } else {
    if (ratio < 1.48) format = "compact";
    else if (ratio >= 2.15) format = "ultrawide";
    else format = "wide";

    scale = clamp(Math.min(w / 1280, h / 720), 0.58, 2.2);
  }

  const roundedScale = Math.round(scale * 1000) / 1000;
  const basePx = Math.round(16 * roundedScale * 100) / 100;

  return {
    format,
    scale: roundedScale,
    basePx,
    width: Math.round(w),
    height: Math.round(h),
  };
}
