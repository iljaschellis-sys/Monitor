import { getRequest } from "@tanstack/react-start/server";

export class CrossSiteRequestError extends Error {
  constructor(message = "Cross-site request blocked") {
    super(message);
    this.name = "CrossSiteRequestError";
  }
}

export function assertSameSiteRequest(): void {
  let req: Request | null = null;
  try {
    req = getRequest() ?? null;
  } catch {
    return;
  }
  if (!req) return;
  const site = req.headers.get("sec-fetch-site")?.toLowerCase();
  if (site && site === "cross-site") {
    throw new CrossSiteRequestError("Cross-site requests are not allowed");
  }
  const origin = req.headers.get("origin");
  if (origin) {
    const rawHost =
      req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "";
    const expectedHost = rawHost.split(",")[0]?.trim().toLowerCase() ?? "";
    if (expectedHost) {
      let originHost = "";
      try {
        originHost = new URL(origin).host.toLowerCase();
      } catch {
        throw new CrossSiteRequestError("Invalid request origin");
      }
      if (originHost !== expectedHost) {
        throw new CrossSiteRequestError("Cross-origin requests are not allowed");
      }
    }
  }
}
