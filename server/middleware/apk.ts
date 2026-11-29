import { HERD_APK_BASE64 } from "../../src/lib/herd-apk";

interface ApkEvent {
  url: URL;
  req: { method: string };
}

const HEADERS = {
  "content-type": "application/vnd.android.package-archive",
  "cache-control": "public, max-age=86400",
  "access-control-allow-origin": "*",
  "x-content-type-options": "nosniff",
};

/** Direct file. No session, no redirect. */
export default function apkMiddleware(event: ApkEvent, next: () => unknown) {
  const path = event.url.pathname;
  if (path !== "/herd-monitor.apk" && path !== "/apk") return next();
  const method = (event.req.method ?? "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405 });
  }
  const bytes = Buffer.from(HERD_APK_BASE64, "base64");
  return new Response(method === "HEAD" ? null : bytes, { headers: HEADERS });
}
