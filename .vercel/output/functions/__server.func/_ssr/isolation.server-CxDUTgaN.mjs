import { i as getRequest } from "./ssr.mjs";
// node_modules/.nitro/vite/services/ssr/assets/isolation.server-CxDUTgaN.js
var CrossSiteRequestError = class extends Error {
	constructor(message = "Cross-site request blocked") {
		super(message);
		this.name = "CrossSiteRequestError";
	}
};
function assertSameSiteRequest() {
	let req = null;
	try {
		req = getRequest() ?? null;
	} catch {
		return;
	}
	if (!req) return;
	const site = req.headers.get("sec-fetch-site")?.toLowerCase();
	if (site && site === "cross-site") throw new CrossSiteRequestError("Cross-site requests are not allowed");
}
export { assertSameSiteRequest };
