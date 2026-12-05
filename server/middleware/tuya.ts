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
  return handleTuyaRingRequest(event.req);
}
