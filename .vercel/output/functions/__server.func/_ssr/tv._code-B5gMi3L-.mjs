import { o as __toESM } from "../_runtime.mjs";
import { a as require_react, i as require_jsx_runtime } from "../_libs/react+tanstack__react-query.mjs";
import { l as useHerd, t as MonitorView } from "./use-herd-CMSeCkNR.mjs";
import { n as Route } from "./router-WRSwE2ip.mjs";
// node_modules/.nitro/vite/services/ssr/assets/tv._code-B5gMi3L-.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function TvMonitor() {
	const { code } = Route.useParams();
	const herd = useHerd(code, { listenFeed: true });
	const [anchor] = (0, import_react.useState)(() => (/* @__PURE__ */ new Date()).toISOString());
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MonitorView, {
		herd,
		anchor,
		locked: true
	});
}
export { TvMonitor as component };
