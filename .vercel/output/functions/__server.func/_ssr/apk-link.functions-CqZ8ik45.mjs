import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.mjs";
import { o as object, s as string } from "../_libs/zod.mjs";
import { t as createSsrRpc } from "./createSsrRpc-D4VqnxQU.mjs";
import { t as createServerFn } from "./ssr.mjs";
// node_modules/.nitro/vite/services/ssr/assets/apk-link.functions-CqZ8ik45.js
var apk_link_functions_exports = /* @__PURE__ */ __exportAll({ buildPermanentApkUrl: () => buildPermanentApkUrl });
function buildPermanentApkUrl(code, origin = "") {
	const path = `/apk/${encodeURIComponent(code.trim().toUpperCase())}.apk`;
	return origin ? `${origin.replace(/\/+$/, "")}${path}` : path;
}
/**
* One lasting APK download URL per user/kitchen (`code`).
* Never changes across app updates; always serves the latest APK binary.
*/
var mintApkLink = createServerFn({ method: "POST" }).validator(object({
	boardId: string().min(8).max(80),
	code: string().regex(/^[A-Za-z0-9_-]{4,20}$/)
})).handler(createSsrRpc("1c564c26592d1db8f1c6b5c0bbcc96586409aec7ec901387030891f3debf1b98"));
export { mintApkLink as n, apk_link_functions_exports as t };
