import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { HERD_APK_BASE64 } from "@/lib/herd-apk";
import { readStoredApk, writeStoredApk } from "@/lib/board.functions";

const APK_VERSION = "22";
type Cache = { url: string; version: string };
const slot = globalThis as typeof globalThis & { __monitorApk?: Cache };

async function uploadApk(): Promise<string> {
  const cached = slot.__monitorApk;
  if (cached?.version === APK_VERSION) return cached.url;
  const bytes = Buffer.from(HERD_APK_BASE64, "base64");
  const form = new FormData();
  form.set("reqtype", "fileupload");
  form.set("fileToUpload", new Blob([bytes], { type: "application/vnd.android.package-archive" }), `monitor-${APK_VERSION}.apk`);
  const uploaded = await fetch("https://catbox.moe/user/api.php", {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(25_000),
  });
  const text = (await uploaded.text()).trim();
  if (!uploaded.ok || !text.startsWith("https://")) throw new Error("Die Datei ist gerade nicht erreichbar.");
  slot.__monitorApk = { url: text, version: APK_VERSION };
  return text;
}

/** One lasting file URL per kitchen. A newer app version replaces it; the monitor link stays. */
export const mintApkLink = createServerFn({ method: "POST" })
  .validator(z.object({ boardId: z.string().min(8).max(80), code: z.string().min(4).max(20) }))
  .handler(async ({ data }): Promise<{ url: string; version: string }> => {
    const stored = await readStoredApk(data.boardId, data.code);
    if (stored?.version === APK_VERSION && stored.url.startsWith("https://")) return { url: stored.url, version: APK_VERSION };
    const url = await uploadApk();
    await writeStoredApk(data.boardId, data.code, url, APK_VERSION);
    return { url, version: APK_VERSION };
  });