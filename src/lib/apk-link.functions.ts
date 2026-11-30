import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const APK_VERSION = "22";
export const APK_RELEASE_URL =
  "https://github.com/iljaschellis-sys/Monitor/releases/download/v.1.0/herd-monitor.apk";

export function buildPermanentApkUrl(_code?: string, _origin = ""): string {
  return APK_RELEASE_URL;
}

/**
 * One lasting APK download URL per user/kitchen pointing to the GitHub Release APK.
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
    const { readStoredApk, writeStoredApk } = await import("./board.server");
    const url = APK_RELEASE_URL;
    const stored = await readStoredApk(data.boardId, data.code);
    if (stored?.url !== url || stored?.version !== APK_VERSION) {
      await writeStoredApk(data.boardId, data.code, url, APK_VERSION);
    }
    return { url, version: APK_VERSION };
  });