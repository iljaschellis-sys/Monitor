import { t as createSsrRpc } from "./createSsrRpc-D4VqnxQU.mjs";
import { t as createServerFn } from "./ssr.mjs";
import { o as object, s as string } from "../_libs/zod.mjs";
import { t as APK_RELEASE_URL } from "./agenda-_pj72pI6.mjs";
// node_modules/.nitro/vite/services/ssr/assets/apk-link.functions-D6JlWyNf.js
function buildPermanentApkUrl(_code, _origin = "") {
	return APK_RELEASE_URL;
}
createServerFn({ method: "POST" }).validator(object({
	boardId: string().min(8).max(80),
	code: string().regex(/^[A-Za-z0-9_-]{4,20}$/)
})).handler(createSsrRpc("1c564c26592d1db8f1c6b5c0bbcc96586409aec7ec901387030891f3debf1b98"));
export { buildPermanentApkUrl };
