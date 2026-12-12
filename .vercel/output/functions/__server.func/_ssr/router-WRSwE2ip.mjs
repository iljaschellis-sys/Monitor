import { o as __toESM } from "../_runtime.mjs";
import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.mjs";
import { a as createRouter, c as createFileRoute, l as createRootRoute, n as Scripts, o as Outlet, r as HeadContent, s as lazyRouteComponent, u as useRouter } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as require_react, i as require_jsx_runtime, n as QueryClientProvider } from "../_libs/react+tanstack__react-query.mjs";
import { t as QueryClient } from "../_libs/tanstack__query-core.mjs";
// node_modules/.nitro/vite/services/ssr/assets/router-WRSwE2ip.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function collectRoutePathsFromTree(routeTree) {
	const paths = /* @__PURE__ */ new Set();
	const walk = (node) => {
		if (!node || typeof node !== "object") return;
		const record = node;
		if (typeof record.fullPath === "string" && record.fullPath.startsWith("/")) paths.add(record.fullPath);
		if (Array.isArray(record.children)) for (const child of record.children) walk(child);
		else if (record.children && typeof record.children === "object") for (const child of Object.values(record.children)) walk(child);
	};
	walk(routeTree);
	return [...paths];
}
function installPreviewHostBridge({ navigate, getRoutePaths }) {
	if (typeof window === "undefined") return () => {};
	const onMessage = (event) => {
		if (window.parent !== window && event.source !== window.parent) return;
		const data = event.data;
		if (!data || typeof data !== "object") return;
		if (data.type === "grok:navigate" && typeof data.path === "string" && /^\/(?!\/)[^\r\n]*$/.test(data.path)) navigate(data.path);
		else if (data.type === "grok:get-routes" && window.parent !== window) window.parent.postMessage({
			type: "grok:routes",
			paths: getRoutePaths()
		}, "*");
	};
	window.addEventListener("message", onMessage);
	return () => window.removeEventListener("message", onMessage);
}
/**
* Mount once in `__root.tsx` so the Grok preview chrome can drive navigation
* (and later receive registered routes). Noops when the app is not embedded.
*/
function PreviewHostBridge() {
	const router = useRouter();
	(0, import_react.useEffect)(() => {
		return installPreviewHostBridge({
			navigate: (path) => {
				router.history.push(path);
			},
			getRoutePaths: () => collectRoutePathsFromTree(router.routeTree)
		});
	}, [router]);
	return null;
}
function AppProviders({ children }) {
	const [client] = (0, import_react.useState)(() => new QueryClient({ defaultOptions: { queries: {
		retry: 2,
		refetchOnWindowFocus: true,
		refetchOnReconnect: true
	} } }));
	(0, import_react.useEffect)(() => {
		const wake = () => {
			client.cancelQueries();
			client.invalidateQueries();
		};
		window.addEventListener("monitor-awake", wake);
		return () => window.removeEventListener("monitor-awake", wake);
	}, [client]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QueryClientProvider, {
		client,
		children
	});
}
/** Asks iOS to keep the screen on while the home-screen app is open. Resume is handled earlier, in the root script. */
function StayAlive() {
	(0, import_react.useEffect)(() => {
		let closed = false;
		let lock = null;
		let ticket = 0;
		const ask = () => {
			if (closed || document.visibilityState !== "visible" || !navigator.wakeLock) return;
			const mine = ++ticket;
			navigator.wakeLock.request("screen").then((next) => {
				if (closed || mine !== ticket) {
					next.release();
					return;
				}
				const previous = lock;
				lock = next;
				if (previous && previous !== next) previous.release();
				next.addEventListener("release", () => {
					if (lock !== next || closed) return;
					lock = null;
					window.setTimeout(ask, 1e3);
				});
			}).catch(() => {});
		};
		ask();
		const beat = window.setInterval(ask, 2e4);
		const onVisible = () => {
			if (document.visibilityState === "visible") ask();
		};
		document.addEventListener("visibilitychange", onVisible);
		document.addEventListener("resume", ask);
		window.addEventListener("pageshow", ask);
		window.addEventListener("monitor-awake", ask);
		return () => {
			closed = true;
			window.clearInterval(beat);
			document.removeEventListener("visibilitychange", onVisible);
			document.removeEventListener("resume", ask);
			window.removeEventListener("pageshow", ask);
			window.removeEventListener("monitor-awake", ask);
			lock?.release();
		};
	}, []);
	return null;
}
var styles_default = "/assets/styles-DPl_NO82.css";
var Route$2 = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1"
			},
			{ title: "Herd · Küchenmonitor" }
		],
		links: [
			{
				rel: "preconnect",
				href: "https://fonts.googleapis.com"
			},
			{
				rel: "preconnect",
				href: "https://fonts.gstatic.com",
				crossOrigin: "anonymous"
			},
			{
				rel: "stylesheet",
				href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400;1,600&family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400..700&family=Inter:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap"
			},
			{
				rel: "stylesheet",
				href: styles_default
			},
			{
				rel: "icon",
				type: "image/svg+xml",
				href: "/favicon.svg"
			}
		]
	}),
	component: RootDocument
});
function RootDocument() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("html", {
		lang: "de",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("head", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeadContent, {}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("body", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppProviders, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewHostBridge, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StayAlive, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {})
		] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scripts, {})] })]
	});
}
var $$splitComponentImporter$1 = () => import("./routes-DHa8Z9yO.mjs");
var Route$1 = createFileRoute("/")({ component: lazyRouteComponent($$splitComponentImporter$1, "component") });
var $$splitComponentImporter = () => import("./tv._code-B5gMi3L-.mjs");
var Route = createFileRoute("/tv/$code")({ component: lazyRouteComponent($$splitComponentImporter, "component") });
var rootRouteChildren = {
	IndexRoute: Route$1.update({
		id: "/",
		path: "/",
		getParentRoute: () => Route$2
	}),
	TvCodeRoute: Route.update({
		id: "/tv/$code",
		path: "/tv/$code",
		getParentRoute: () => Route$2
	})
};
var routeTree = Route$2._addFileChildren(rootRouteChildren)._addFileTypes();
var router_exports = /* @__PURE__ */ __exportAll({ getRouter: () => getRouter });
function AppErrorComponent({ error }) {
	const message = error instanceof Error ? error.message : String(error);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "shell flex min-h-dvh items-center justify-center p-6",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "card max-w-md p-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "kicker",
					children: "Fehler"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mt-2 font-display text-2xl italic",
					children: "Etwas ist schiefgelaufen"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted",
					children: message
				})
			]
		})
	});
}
function getRouter() {
	return createRouter({
		routeTree,
		defaultPreload: "intent",
		defaultErrorComponent: AppErrorComponent
	});
}
export { Route as n, router_exports as t };
