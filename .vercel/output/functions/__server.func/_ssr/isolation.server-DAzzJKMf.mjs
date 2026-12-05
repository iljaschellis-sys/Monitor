import { i as getRequest } from "./ssr.mjs";
// node_modules/.nitro/vite/services/ssr/assets/isolation.server-DAzzJKMf.js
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
	const origin = req.headers.get("origin");
	if (origin) {
		const expectedHost = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(",")[0]?.trim().toLowerCase() ?? "";
		if (expectedHost) {
			let originHost = "";
			try {
				originHost = new URL(origin).host.toLowerCase();
			} catch {
				throw new CrossSiteRequestError("Invalid request origin");
			}
			if (originHost !== expectedHost) throw new CrossSiteRequestError("Cross-origin requests are not allowed");
		}
	}
}
export { assertSameSiteRequest };
