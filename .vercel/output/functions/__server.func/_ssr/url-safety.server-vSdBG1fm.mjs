import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
// node_modules/.nitro/vite/services/ssr/assets/url-safety.server-vSdBG1fm.js
var BLOCKED_HOSTNAMES = /* @__PURE__ */ new Set([
	"localhost",
	"localhost.localdomain",
	"ip6-localhost",
	"ip6-loopback",
	"metadata",
	"metadata.google.internal",
	"metadata.goog"
]);
function ipv4ToInt(ip) {
	const parts = ip.split(".");
	if (parts.length !== 4) return null;
	let value = 0;
	for (const part of parts) {
		if (!/^\d{1,3}$/.test(part)) return null;
		const n = Number(part);
		if (n < 0 || n > 255) return null;
		value = value << 8 | n;
	}
	return value >>> 0;
}
function isPrivateIpv4(ip) {
	const n = ipv4ToInt(ip);
	if (n === null) return true;
	const first = n >>> 24 & 255;
	const second = n >>> 16 & 255;
	if (first === 0) return true;
	if (first === 10) return true;
	if (first === 100 && second >= 64 && second <= 127) return true;
	if (first === 127) return true;
	if (first === 169 && second === 254) return true;
	if (first === 172 && second >= 16 && second <= 31) return true;
	if (first === 192 && second === 0) return true;
	if (first === 192 && second === 168) return true;
	if (first === 198 && (second === 18 || second === 19)) return true;
	if (first >= 224) return true;
	return false;
}
function parseMappedIpv4(lower) {
	if (!lower.startsWith("::ffff:")) return null;
	const tail = lower.slice(7);
	if (isIP(tail) === 4) return tail;
	const hex = tail.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
	if (!hex) return null;
	const hi = Number.parseInt(hex[1], 16);
	const lo = Number.parseInt(hex[2], 16);
	return `${hi >> 8 & 255}.${hi & 255}.${lo >> 8 & 255}.${lo & 255}`;
}
function isPrivateOrReservedIp(ip) {
	const clean = ip.replace(/%.+$/, "").toLowerCase();
	const kind = isIP(clean);
	if (kind === 4) return isPrivateIpv4(clean);
	if (kind !== 6) return true;
	if (clean === "::" || clean === "::1") return true;
	const mapped = parseMappedIpv4(clean);
	if (mapped) return isPrivateIpv4(mapped);
	const firstHextet = clean.split(":")[0] || "0";
	const firstVal = Number.parseInt(firstHextet, 16);
	if (Number.isNaN(firstVal)) return true;
	if ((firstVal & 65024) === 64512) return true;
	if ((firstVal & 65472) === 65152) return true;
	if ((firstVal & 65472) === 65216) return true;
	if ((firstVal & 65280) === 65280) return true;
	if (clean.startsWith("2001:db8:")) return true;
	return false;
}
function hasControlChar(value) {
	for (let i = 0; i < value.length; i += 1) {
		const code = value.charCodeAt(i);
		if (code <= 31 || code === 127) return true;
	}
	return false;
}
function normalizePublicUrlSyntax(rawUrl, options = {}) {
	const trimmed = rawUrl.trim();
	if (!trimmed || trimmed.length > 2048 || hasControlChar(trimmed) || /\s/.test(trimmed)) throw new Error("Ungültige URL.");
	const normalized = options.allowWebcal ? trimmed.replace(/^webcals?:\/\//i, "https://") : trimmed;
	let parsed;
	try {
		parsed = new URL(normalized);
	} catch {
		throw new Error("Ungültige URL.");
	}
	if (parsed.username || parsed.password) throw new Error("Zugangsdaten in URLs sind nicht erlaubt.");
	if (!(options.httpsOnly ? ["https:"] : ["https:", "http:"]).includes(parsed.protocol)) throw new Error("Nur HTTP/HTTPS-URLs sind erlaubt.");
	const host = parsed.hostname.toLowerCase().replace(/\.+$/, "");
	if (!host || BLOCKED_HOSTNAMES.has(host) || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".localdomain")) throw new Error("Lokale oder interne Adressen sind nicht erlaubt.");
	if (/^(?:0x[0-9a-f]+|0[0-7]+|\d+)$/i.test(host)) throw new Error("Numerische Hostnamen sind nicht erlaubt.");
	const bareHost = host.startsWith("[") && host.endsWith("]") ? host.slice(1, -1) : host;
	if (isIP(bareHost) !== 0 && isPrivateOrReservedIp(bareHost)) throw new Error("Private IP-Adressen sind nicht erlaubt.");
	return parsed;
}
async function assertSafePublicUrl(rawUrl, options = {}) {
	const parsed = normalizePublicUrlSyntax(rawUrl, options);
	const bareHost = parsed.hostname.replace(/^\[|\]$/g, "");
	if (isIP(bareHost) === 0) {
		let records;
		try {
			records = await lookup(bareHost, { all: true });
		} catch {
			throw new Error("Host konnte nicht aufgelöst werden.");
		}
		if (!records.length || records.some((r) => isPrivateOrReservedIp(r.address))) throw new Error("Zieladresse verweist auf ein internes Netzwerk.");
	}
	return parsed.toString();
}
function assertSafeSmeeUrl(rawUrl) {
	const parsed = normalizePublicUrlSyntax(rawUrl, { httpsOnly: true });
	if (parsed.hostname.toLowerCase() !== "smee.io" || parsed.port !== "" || parsed.search !== "" || parsed.hash !== "" || !/^\/[A-Za-z0-9_-]{4,100}$/.test(parsed.pathname)) throw new Error("Ungültige Smee-URL.");
	return parsed.toString();
}
async function readBoundedText(res, maxBytes) {
	const lenHeader = res.headers.get("content-length");
	if (lenHeader && Number(lenHeader) > maxBytes) throw new Error("Antwort überschreitet das Größenlimit.");
	if (!res.body) return "";
	const reader = res.body.getReader();
	const chunks = [];
	let total = 0;
	while (true) {
		const { done, value } = await reader.read();
		if (done) break;
		if (value) {
			total += value.byteLength;
			if (total > maxBytes) {
				await reader.cancel().catch(() => {});
				throw new Error("Antwort überschreitet das Größenlimit.");
			}
			chunks.push(value);
		}
	}
	return Buffer.concat(chunks).toString("utf8");
}
async function safeFetchPublicText(rawUrl, options) {
	let currentUrl = await assertSafePublicUrl(rawUrl, options);
	const maxRedirects = options.maxRedirects ?? 3;
	for (let hop = 0; hop <= maxRedirects; hop += 1) {
		const res = await fetch(currentUrl, {
			redirect: "manual",
			signal: AbortSignal.timeout(options.timeoutMs)
		});
		if (res.status >= 300 && res.status < 400) {
			const location = res.headers.get("location");
			if (!location || hop === maxRedirects) return {
				status: res.status,
				ok: false,
				text: ""
			};
			currentUrl = await assertSafePublicUrl(new URL(location, currentUrl).toString(), options);
			continue;
		}
		if (!res.ok) return {
			status: res.status,
			ok: false,
			text: ""
		};
		const text = await readBoundedText(res, options.maxBytes);
		return {
			status: res.status,
			ok: true,
			text
		};
	}
	return {
		status: 400,
		ok: false,
		text: ""
	};
}
export { assertSafePublicUrl, assertSafeSmeeUrl, safeFetchPublicText };
