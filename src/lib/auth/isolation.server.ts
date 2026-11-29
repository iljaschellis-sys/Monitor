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
}
