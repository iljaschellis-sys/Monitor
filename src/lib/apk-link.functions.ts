import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const APK_VERSION = "22";

export function buildPermanentApkUrl(code: string, origin = ""): string {
  const path = `/apk/${encodeURIComponent(code.trim().toUpperCase())}.apk`;
  return origin ? `${origin.replace(/\/+$/, "")}${path}` : path;
}

/**
 * One lasting APK download URL per user/kitchen (`code`).
 * Never changes across app updates; always serves the latest APK binary.
 */
export const mintApkLink = createServerFn({ method: "POST" })
  .validator(
    z.object({
      boardId: z.string().min(8).max(80),
      code: z.string().regex(/^[A-Za-z0-9_-]{4,20}$/),
    }),
  )
  .handler(async ({ data }): Promise<{ url: string; version: string }> => {
    const { assertSameSiteRequest } = await import("./auth/isolation.server");
    assertSameSiteRequest();
    const { resolveRequestOrigin } = await import("./apk-origin.server");
    const { readStoredApk, writeStoredApk } = await import("./board.server");
    const origin = resolveRequestOrigin();
    const url = buildPermanentApkUrl(data.code, origin);
    const stored = await readStoredApk(data.boardId, data.code);
    if (origin && (stored?.url !== url || stored?.version !== APK_VERSION)) {
      await writeStoredApk(data.boardId, data.code, url, APK_VERSION);
    }
    return { url, version: APK_VERSION };
  });