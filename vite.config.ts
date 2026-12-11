import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";
import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";
// @ts-expect-error JS plugin alongside the TS vite config
import { grokPwaPlugin } from "./scripts/grok-pwa-plugin.mjs";
// @ts-expect-error JS plugin alongside the TS vite config
import { appEnvPlugin } from "./scripts/app-env-plugin.mjs";
import { isMigrationFile } from "./scripts/migration-plan.mjs";

/** The files `src/lib/db.ts` globs — same directory, same non-recursive scope. */
function hasGlobbedMigrations(root: string): boolean {
  try {
    return readdirSync(join(root, "migrations")).some(isMigrationFile);
  } catch {
    return false;
  }
}

/**
 * Finish PGLite bootstrap during dev-server setup (before traffic). Vite awaits
 * async `configureServer` hooks. Production: `src/lib/db` kicks `ensureDbReady`
 * on import.
 *
 * Vite awaiting the hook puts this on time-to-first-render, so an app with no
 * migrations — no schema to apply — skips it entirely rather than paying for a
 * PGLite instance it never queries.
 */
function pgliteBootstrapPlugin(): Plugin {
  return {
    name: "app-builder:pglite-bootstrap",
    apply: "serve",
    async configureServer(server) {
      if (!hasGlobbedMigrations(server.config.root)) return;
      try {
        const mod = (await server.ssrLoadModule("/src/lib/db.ts")) as {
          ensureDbReady?: () => Promise<void>;
        };
        if (typeof mod.ensureDbReady === "function") {
          await mod.ensureDbReady();
        }
      } catch (err) {
        console.error("[app-builder] DB bootstrap failed:", err);
        throw err;
      }
    },
  };
}

/**
 * Live-preview OAuth popup — handled HERE so the agent never has to create a
 * `/auth/popup` route (and cannot break it by scaffolding a React page that
 * paints the full app shell in the popup).
 *
 * `signIn` (client.ts) opens `/auth/popup?providerId=…` in a top-level window.
 * This middleware runs before TanStack Start, calls `handleAuthPopupRequest`,
 * and returns the 302 / completion HTML. Deployed apps do not use the popup
 * (full-page OAuth redirect), so `apply: "serve"` is enough.
 */
function apkPlugin(): Plugin {
  const apkFile = join(process.cwd(), "apk/herd-monitor.apk");
  const publicFile = join(process.cwd(), "public/herd-monitor.apk");
  return {
    name: "app-builder:public-apk",
    configureServer(server) {
      server.middlewares.use(sendApk);
    },
    configurePreviewServer(server) {
      server.middlewares.use(sendApk);
    },
  };

  function sendApk(
    req: { url?: string; method?: string },
    res: { statusCode: number; setHeader: (k: string, v: string | number) => void; end: (body?: Buffer) => void },
    next: () => void,
  ) {
    const pathOnly = (req.url ?? "").split("?", 1)[0] ?? "";
    const isApkPath =
      pathOnly === "/herd-monitor.apk" ||
      pathOnly === "/apk" ||
      /^\/apk\/[A-Za-z0-9_-]+(?:\.apk)?$/.test(pathOnly);
    if (!isApkPath) {
      next();
      return;
    }
    const method = (req.method ?? "GET").toUpperCase();
    if (method !== "GET" && method !== "HEAD") {
      res.statusCode = 405;
      res.setHeader("content-type", "text/plain; charset=utf-8");
      res.end(Buffer.from("Method Not Allowed"));
      return;
    }
    const file = existsSync(apkFile) ? apkFile : publicFile;
    if (!existsSync(file)) {
      res.statusCode = 302;
      res.setHeader(
        "location",
        "https://github.com/iljaschellis-sys/Monitor/releases/download/v.1.0/herd-monitor.apk",
      );
      res.end();
      return;
    }
    const body = readFileSync(file);
    res.statusCode = 200;
    res.setHeader("content-type", "application/vnd.android.package-archive");
    res.setHeader("content-disposition", 'attachment; filename="herd-monitor.apk"');
    res.setHeader("cache-control", "no-cache, no-store, must-revalidate");
    res.setHeader("access-control-allow-origin", "*");
    res.setHeader("x-content-type-options", "nosniff");
    res.setHeader("content-length", body.length);
    res.end(method === "HEAD" ? undefined : body);
  }
}

function tuyaPlugin(): Plugin {
  return {
    name: "app-builder:tuya-doorbell",
    async configureServer(server) {
      try {
        const mod = (await server.ssrLoadModule("/src/lib/tuya.server.ts")) as {
          ensureTuyaOpenMqStarted?: () => void;
        };
        mod.ensureTuyaOpenMqStarted?.();
      } catch {
        // ignore if Tuya env is not configured
      }
      server.middlewares.use(async (req, res, next) => {
        const pathOnly = (req.url ?? "").split("?", 1)[0] ?? "";
        if (pathOnly !== "/api/tuya/ring") {
          next();
          return;
        }
        try {
          const chunks: Buffer[] = [];
          let total = 0;
          for await (const chunk of req) {
            const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
            total += buf.byteLength;
            if (total > 256 * 1024) {
              res.statusCode = 413;
              res.setHeader("content-type", "application/json; charset=utf-8");
              res.end(JSON.stringify({ ok: false, error: "Nutzlast zu groß." }));
              return;
            }
            chunks.push(buf);
          }
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) {
            if (v === undefined) continue;
            if (Array.isArray(v)) {
              for (const item of v) headers.append(k, item);
            } else {
              headers.set(k, v);
            }
          }
          const method = (req.method ?? "GET").toUpperCase();
          const webReq = new Request(`http://127.0.0.1:3000${req.url ?? "/api/tuya/ring"}`, {
            method,
            headers,
            body: method === "GET" || method === "HEAD" ? undefined : Buffer.concat(chunks),
          });
          const mod = (await server.ssrLoadModule("/src/lib/tuya.server.ts")) as {
            handleTuyaRingRequest: (r: Request) => Promise<Response>;
          };
          const response = await mod.handleTuyaRingRequest(webReq);
          res.statusCode = response.status;
          response.headers.forEach((value, key) => {
            res.setHeader(key, value);
          });
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch {
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader("content-type", "application/json; charset=utf-8");
            res.end(JSON.stringify({ ok: false, error: "Interner Fehler." }));
          }
        }
      });
    },
  };
}

function serverFnWarmupPlugin(): Plugin {
  const SERVER_FN_MODULES = [
    "/src/lib/board.functions.ts",
    "/src/lib/apk-link.functions.ts",
    "/src/lib/app-data/readiness.ts",
  ];
  return {
    name: "app-builder:server-fn-warmup",
    apply: "serve",
    configureServer(server) {
      const warmAll = async () => {
        for (const modPath of SERVER_FN_MODULES) {
          try {
            await server.ssrLoadModule(modPath);
          } catch {
            // ignore transient warmup failures
          }
        }
      };

      if (server.httpServer) {
        server.httpServer.once("listening", () => {
          void warmAll();
        });
      } else {
        void warmAll();
      }

      server.middlewares.use(async (req, _res, next) => {
        const rawUrl = req.url ?? "";
        if (!rawUrl.startsWith("/_serverFn/")) {
          next();
          return;
        }
        try {
          const encodedId = rawUrl.slice("/_serverFn/".length).split(/[/?]/, 1)[0] ?? "";
          if (encodedId) {
            const decoded = JSON.parse(
              Buffer.from(encodedId, "base64url").toString("utf8"),
            ) as { file?: unknown };
            if (typeof decoded?.file === "string") {
              const cleanFile = decoded.file.split("?", 1)[0] ?? "";
              if (cleanFile.startsWith("/src/") && !cleanFile.includes("..")) {
                await server.ssrLoadModule(cleanFile);
              }
            }
          }
        } catch {
          // let TanStack Start validate malformed IDs normally
        }
        next();
      });
    },
  };
}

function authPopupPlugin(): Plugin {
  return {
    name: "app-builder:auth-popup",
    apply: "serve",
    configureServer(server) {
      // Register immediately (not in a returned post-hook) so we run BEFORE
      // TanStack Start / the SPA HTML fallback. A model-authored
      // `src/routes/auth/popup.tsx` React page must never win this path.
      server.middlewares.use(async (req, res, next) => {
        try {
          const rawUrl = req.url ?? "";
          const pathOnly = rawUrl.split("?", 1)[0] ?? "";
          if (pathOnly !== "/auth/popup") {
            next();
            return;
          }
          if ((req.method ?? "GET").toUpperCase() !== "GET") {
            res.statusCode = 405;
            res.setHeader("content-type", "text/plain; charset=utf-8");
            res.end("Method Not Allowed");
            return;
          }

          const host = String(
            req.headers["x-forwarded-host"] ?? req.headers.host ?? "localhost:8080",
          );
          const proto = String(
            req.headers["x-forwarded-proto"] ??
              ((req.socket as { encrypted?: boolean } | undefined)?.encrypted ? "https" : "http"),
          );
          const requestHeaders = new Headers();
          for (const [key, value] of Object.entries(req.headers)) {
            if (value === undefined) continue;
            if (Array.isArray(value)) {
              for (const v of value) requestHeaders.append(key, v);
            } else {
              requestHeaders.set(key, value);
            }
          }
          // Ensure Host is the public preview host so Better Auth's dynamic
          // baseURL / redirect_uri match the popup origin.
          if (!requestHeaders.has("host")) requestHeaders.set("host", host);

          const request = new Request(`${proto}://${host}${rawUrl}`, {
            method: "GET",
            headers: requestHeaders,
          });

          const mod = (await server.ssrLoadModule("/src/lib/auth/popup.server.ts")) as {
            handleAuthPopupRequest: (req: Request) => Promise<Response>;
          };
          const response = await mod.handleAuthPopupRequest(request);

          res.statusCode = response.status;
          // Preserve multiple Set-Cookie headers (OAuth state + session).
          const setCookies =
            typeof response.headers.getSetCookie === "function"
              ? response.headers.getSetCookie()
              : [];
          response.headers.forEach((value, key) => {
            if (key.toLowerCase() === "set-cookie") return;
            res.setHeader(key, value);
          });
          for (const cookie of setCookies) {
            res.appendHeader("set-cookie", cookie);
          }
          const body = Buffer.from(await response.arrayBuffer());
          res.end(body);
        } catch (err) {
          console.error("[app-builder] /auth/popup handler failed:", err);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader("content-type", "text/plain; charset=utf-8");
            res.end("auth popup failed");
          }
        }
      });
    },
  };
}

// `0.0.0.0:8080` is the live-preview contract — don't change host/port.
// The dev server starts once `src/router.tsx` and `src/routes/` exist — see
// AGENTS.md § "First scaffold".
export default defineConfig(({ command, isPreview }) => ({
  server: {
    host: "0.0.0.0",
    port: 3000,
    strictPort: true,
    // The live preview is served on a dynamic *.grok-sandbox.com host.
    // Without this, Vite answers 403 and the kitchen never appears.
    allowedHosts: true,
  },
  preview: {
    host: "127.0.0.1",
    port: 8081,
    strictPort: true,
  },
  resolve: { tsconfigPaths: true },
  plugins: [
    pgliteBootstrapPlugin(),
    apkPlugin(),
    tuyaPlugin(),
    // Before tanstackStart so /auth/popup never falls through to the SPA.
    authPopupPlugin(),
    // Dev-only /__app-env, read by scripts/check-auth-invariant.mjs.
    appEnvPlugin(),
    // Warm serverFn modules before tanstackStart handles /_serverFn/ in dev.
    serverFnWarmupPlugin(),
    // PWA head + ?install=1 tutorial page; runs before Start/Nitro.
    grokPwaPlugin(),
    tailwindcss(),
    tanstackStart({
      spa: {
        enabled: true,
        prerender: {
          outputPath: "/index.html",
        },
      },
    }),
    ...(command === "build" || isPreview
      ? [
          nitro({
            preset: "vercel",
            // Auto-registers server/middleware/* (the PWA install page +
            // manifest + head-tag middleware). Nitro v3 defaults serverDir to
            // false, so removing this silently unwires /?install=1 on deploys.
            serverDir: "./server",
          }),
        ]
      : []),
    viteReact(),
  ],
}));
