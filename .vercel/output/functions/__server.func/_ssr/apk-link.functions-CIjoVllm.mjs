import { t as createServerRpc } from "./createServerRpc-BYs_ScYe.mjs";
import { t as createServerFn } from "./ssr.mjs";
import { o as object, s as string } from "../_libs/zod.mjs";
// node_modules/.nitro/vite/services/ssr/assets/apk-link.functions-CIjoVllm.js
var APK_VERSION = "22";
function buildPermanentApkUrl(code, origin = "") {
	const path = `/apk/${encodeURIComponent(code.trim().toUpperCase())}.apk`;
	return origin ? `${origin.replace(/\/+$/, "")}${path}` : path;
}
var mintApkLink_createServerFn_handler = createServerRpc({
	id: "1c564c26592d1db8f1c6b5c0bbcc96586409aec7ec901387030891f3debf1b98",
	name: "mintApkLink",
	filename: "src/lib/apk-link.functions.ts"
}, (opts) => mintApkLink.__executeServer(opts));
var mintApkLink = createServerFn({ method: "POST" }).validator(object({
	boardId: string().min(8).max(80),
	code: string().regex(/^[A-Za-z0-9_-]{4,20}$/)
})).handler(mintApkLink_createServerFn_handler, async ({ data }) => {
	const { assertSameSiteRequest } = await import("./isolation.server-CxDUTgaN.mjs");
	assertSameSiteRequest();
	const { resolveRequestOrigin } = await import("./apk-origin.server-Bve6vwr3.mjs");
	const { readStoredApk, writeStoredApk } = await import("./board.server-DqdyV9SK.mjs");
	const origin = resolveRequestOrigin();
	const url = buildPermanentApkUrl(data.code, origin);
	const stored = await readStoredApk(data.boardId, data.code);
	if (origin && (stored?.url !== url || stored?.version !== APK_VERSION)) await writeStoredApk(data.boardId, data.code, url, APK_VERSION);
	return {
		url,
		version: APK_VERSION
	};
});
export { mintApkLink_createServerFn_handler };
