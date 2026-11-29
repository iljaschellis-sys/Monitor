import { HERD_APK_BASE64 } from "../../src/lib/herd-apk";

interface ApkEvent {
  url: URL;
  req: { method: string };
}

const HEADERS = {
  "content-type": "application/vnd.android.package-archive",
  "content-disposition": 'attachment; filename="herd-monitor.apk"',
  "cache-control": "no-cache, no-store, must-revalidate",
  "access-control-allow-origin": "*",
  "x-content-type-options": "nosniff",
};

/** Direct file for /herd-monitor.apk, /apk, and per-user /apk/<code>.apk. No session, no redirect. */
export default function apkMiddleware(event: ApkEvent, next: () => unknown) {
  const path = event.url.pathname;
  const isApkPath =
    path === "/herd-monitor.apk" ||
    path === "/apk" ||
    /^\/apk\/[A-Za-z0-9_-]+(?:\.apk)?$/.test(path);
  if (!isApkPath) return next();
  const method = (event.req.method ?? "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405 });
  }
  const bytes = Buffer.from(HERD_APK_BASE64, "base64");
  return new Response(method === "HEAD" ? null : bytes, { headers: HEADERS });
}
