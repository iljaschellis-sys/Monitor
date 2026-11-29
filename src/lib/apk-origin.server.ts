import { getRequest } from "@tanstack/react-start/server";

const VALID_HOST_RE =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*|\[[0-9a-f:]+\])(?::\d{1,5})?$/i;

function normalizeSafeHost(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const host = raw.split(",")[0]?.trim() ?? "";
  if (!host || host.length > 255 || !VALID_HOST_RE.test(host)) return null;
  return host;
}

export function resolveRequestOrigin(): string {
  const publicHost = process.env.VITE_PUBLIC_HOSTNAME?.trim();
  if (publicHost) {
    try {
      const parsed = new URL(
        publicHost.startsWith("http") ? publicHost : `https://${publicHost}`,
      );
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin;
      }
    } catch {
      // fall through
    }
  }
  const vercelHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
    process.env.VERCEL_URL?.trim();
  if (vercelHost && VALID_HOST_RE.test(vercelHost)) {
    return `https://${vercelHost}`;
  }
  try {
    const req = getRequest();
    if (req) {
      const urlOrigin = (() => {
        try {
          const u = new URL(req.url);
          return u.protocol === "http:" || u.protocol === "https:" ? u : null;
        } catch {
          return null;
        }
      })();
      const xfHost = normalizeSafeHost(req.headers.get("x-forwarded-host"));
      const headerHost = normalizeSafeHost(req.headers.get("host"));
      const host = xfHost || headerHost || urlOrigin?.host || null;
      const xfProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
      const proto =
        xfProto === "http" || xfProto === "https"
          ? xfProto
          : urlOrigin?.protocol === "https:"
            ? "https"
            : "http";
      if (host) return `${proto}://${host}`;
    }
  } catch {
    // ignore outside request context
  }
  return "";
}
