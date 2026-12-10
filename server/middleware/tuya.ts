import {
  ensureTuyaOpenMqStarted,
  handleTuyaRingRequest,
} from "../../src/lib/tuya.server";

interface TuyaMiddlewareEvent {
  url: URL;
  req: Request;
}

let bootStarted = false;
function maybeStartOpenMq() {
  if (bootStarted) return;
  bootStarted = true;
  try {
    ensureTuyaOpenMqStarted();
  } catch {
    // non-fatal when TUYA_* env vars are absent
  }
}

export default async function tuyaMiddleware(
  event: TuyaMiddlewareEvent,
  next: () => unknown | Promise<unknown>,
): Promise<unknown> {
  maybeStartOpenMq();
  if (event.url.pathname !== "/api/tuya/ring") {
    return next();
  }
  try {
    return await handleTuyaRingRequest(event.req);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Interner Serverfehler.";
    return new Response(JSON.stringify({ ok: false, error: message }), {
      status: 500,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  }
}
