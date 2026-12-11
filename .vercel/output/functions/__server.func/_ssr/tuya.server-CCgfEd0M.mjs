import { a as number, o as object, s as string } from "../_libs/zod.mjs";
import { createDecipheriv, createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { connect } from "node:tls";
import { n as safeDoorbellImageUrl } from "./doorbell-DX9Y4bk9.mjs";
import { assertSafePublicUrl, assertSafeSmeeUrl } from "./url-safety.server-vSdBG1fm.mjs";
// node_modules/.nitro/vite/services/ssr/assets/tuya.server-CCgfEd0M.js
function env(name) {
	const value = process.env[name];
	if (typeof value !== "string") return void 0;
	const trimmed = value.trim();
	return trimmed.length > 0 ? trimmed : void 0;
}
var REGION_MAP = {
	eu: {
		apiBase: "https://openapi.tuyaeu.com",
		mqHost: "mqe.tuyaeu.com",
		s3Region: "eu-central-1"
	},
	us: {
		apiBase: "https://openapi.tuyaus.com",
		mqHost: "mqe.tuyaus.com",
		s3Region: "us-west-2"
	},
	cn: {
		apiBase: "https://openapi.tuyacn.com",
		mqHost: "mqe.tuyacn.com",
		s3Region: "cn-north-1"
	},
	in: {
		apiBase: "https://openapi.tuyain.com",
		mqHost: "mqe.tuyain.com",
		s3Region: "ap-south-1"
	},
	sg: {
		apiBase: "https://openapi-sg.iotbing.com",
		mqHost: "mqe-sg.iotbing.com",
		s3Region: "ap-southeast-1"
	}
};
var TUYA_MQ_PORT = 8285;
var WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
var MAX_WS_FRAME_BYTES = 524288;
var MAX_PIC_DOWNLOAD_BYTES = 1048576;
var MAX_PIC_DATA_BYTES = 563200;
var BUCKET_RE = /^[a-z0-9][a-z0-9-]{2,62}$/;
var ALLOWED_MEDIA_HOST_SUFFIXES = [
	".amazonaws.com",
	".aliyuncs.com",
	".tuyaeu.com",
	".tuyaus.com",
	".tuyacn.com",
	".tuyain.com",
	".iotbing.com"
];
var RING_DP_CODES = /* @__PURE__ */ new Set([
	"doorbell_pic",
	"ac_doorbell",
	"doorbell_active",
	"doorbell_ring",
	"doorbell_ring_exist",
	"ipc_doorbell",
	"ipc_doorbell_ring",
	"doorbell_call",
	"call_ring",
	"visitor_bell",
	"doorbell",
	"initiative_message"
]);
var RING_BIZ_CODES = /* @__PURE__ */ new Set([
	"doorbell_ring",
	"doorbell",
	"ipc_doorbell",
	"ipc_doorbell_ring",
	"doorbell_active",
	"ac_doorbell",
	"doorbell_call"
]);
function normalizeTuyaRegion(raw) {
	const lower = (raw ?? "eu").trim().toLowerCase();
	if (lower === "us" || lower === "cn" || lower === "in" || lower === "sg") return lower;
	return "eu";
}
function getTuyaConfig() {
	const accessId = env("TUYA_ACCESS_ID") ?? "";
	const accessSecret = env("TUYA_ACCESS_SECRET") ?? "";
	const rawDevices = env("TUYA_DEVICE_ID") ?? "";
	const deviceIds = new Set(rawDevices.split(",").map((item) => item.trim()).filter((item) => /^[A-Za-z0-9_-]{4,64}$/.test(item)));
	const region = normalizeTuyaRegion(env("TUYA_REGION"));
	const boardCode = (env("TUYA_BOARD_CODE") ?? "").trim().toUpperCase();
	const webhookSecret = env("TUYA_WEBHOOK_SECRET") ?? "";
	return {
		accessId,
		accessSecret,
		deviceIds,
		region,
		boardCode,
		webhookSecret,
		openMqEnv: env("TUYA_OPENMQ_ENV")?.toLowerCase() === "test" ? "test" : "prod",
		configured: Boolean(accessId && accessSecret && deviceIds.size > 0),
		webhookConfigured: webhookSecret.length >= 16
	};
}
function computeTuyaOpenMqPassword(accessId, accessSecret) {
	const secretMd5 = createHash("md5").update(accessSecret, "utf8").digest("hex");
	return createHash("md5").update(`${accessId}${secretMd5}`, "utf8").digest("hex").slice(8, 24);
}
function tryDecryptGcm(rawBuf, keyBuf) {
	if (rawBuf.length < 28) throw new Error("Ungültige GCM-Nutzlast.");
	const nonce = rawBuf.subarray(0, 12);
	const tag = rawBuf.subarray(rawBuf.length - 16);
	const cipher = rawBuf.subarray(12, rawBuf.length - 16);
	const decipher = createDecipheriv("aes-128-gcm", keyBuf, nonce);
	decipher.setAuthTag(tag);
	return Buffer.concat([decipher.update(cipher), decipher.final()]).toString("utf8");
}
function tryDecryptEcb(rawBuf, keyBuf) {
	const decipher = createDecipheriv("aes-128-ecb", keyBuf, null);
	decipher.setAutoPadding(true);
	return Buffer.concat([decipher.update(rawBuf), decipher.final()]).toString("utf8");
}
function decryptTuyaOpenMqData(base64Cipher, accessSecret, encryptType) {
	if (accessSecret.length < 24) throw new Error("TUYA_ACCESS_SECRET ist zu kurz für die Entschlüsselung.");
	const keyBuf = Buffer.from(accessSecret.slice(8, 24), "utf8");
	const rawBuf = Buffer.from(base64Cipher.trim(), "base64");
	if (!rawBuf.length) throw new Error("Leere verschlüsselte Nutzlast.");
	const mode = (encryptType ?? "").trim().toLowerCase();
	let utf8Text = "";
	if (mode === "aes_gcm" || mode === "gcm") utf8Text = tryDecryptGcm(rawBuf, keyBuf);
	else if (mode === "aes_ecb" || mode === "ecb") utf8Text = tryDecryptEcb(rawBuf, keyBuf);
	else if (rawBuf.length % 16 === 0) try {
		utf8Text = tryDecryptEcb(rawBuf, keyBuf);
	} catch (ecbErr) {
		if (rawBuf.length >= 28) utf8Text = tryDecryptGcm(rawBuf, keyBuf);
		else throw ecbErr;
	}
	else utf8Text = tryDecryptGcm(rawBuf, keyBuf);
	const trimmed = utf8Text.trim();
	try {
		return JSON.parse(trimmed);
	} catch {
		return trimmed;
	}
}
function tryParseJson(raw) {
	try {
		return JSON.parse(raw);
	} catch {
		return null;
	}
}
function tryDecodePicMetadata(rawValue) {
	let obj = rawValue;
	if (typeof obj === "string") {
		const trimmed = obj.trim();
		if (!trimmed) return void 0;
		if (trimmed.startsWith("https://")) return { url: trimmed };
		if (trimmed.startsWith("{")) obj = tryParseJson(trimmed);
		else {
			const decoded = Buffer.from(trimmed, "base64").toString("utf8").trim();
			if (decoded.startsWith("{")) obj = tryParseJson(decoded);
			else if (decoded.startsWith("https://")) return { url: decoded };
		}
	}
	if (!obj || typeof obj !== "object" || Array.isArray(obj)) return void 0;
	const rec = obj;
	const bucket = typeof rec.bucket === "string" ? rec.bucket.trim() : void 0;
	const directUrl = typeof rec.url === "string" ? rec.url.trim() : void 0;
	const directKey = typeof rec.key === "string" ? rec.key.trim() : void 0;
	if (Array.isArray(rec.files) && rec.files.length > 0) {
		const first = rec.files[0];
		if (Array.isArray(first) && typeof first[0] === "string") {
			const s0 = first[0].trim();
			const s1 = typeof first[1] === "string" ? first[1].trim() : "";
			const s2 = typeof first[2] === "string" ? first[2].trim() : "";
			if (!bucket && s1.startsWith("/") && !s0.startsWith("/")) return {
				bucket: s0,
				path: s1,
				key: s2 || directKey
			};
			return {
				bucket,
				path: s0,
				key: s1 || directKey
			};
		}
		if (first && typeof first === "object" && !Array.isArray(first)) {
			const fileRec = first;
			const path = typeof fileRec.path === "string" ? fileRec.path.trim() : typeof fileRec.file === "string" ? fileRec.file.trim() : void 0;
			const key = typeof fileRec.key === "string" ? fileRec.key.trim() : directKey;
			if (path || directUrl) return {
				bucket,
				path,
				key,
				url: directUrl
			};
		}
	}
	if (typeof rec.path === "string") return {
		bucket,
		path: rec.path.trim(),
		key: directKey,
		url: directUrl
	};
	if (directUrl) return {
		bucket,
		key: directKey,
		url: directUrl
	};
}
function extractTuyaDoorbellSignal(decryptedPayload, allowedDeviceIds) {
	if (!decryptedPayload || typeof decryptedPayload !== "object" || Array.isArray(decryptedPayload)) return null;
	const envObj = decryptedPayload;
	const bizCode = typeof envObj.bizCode === "string" ? envObj.bizCode.trim().toLowerCase() : "";
	const bizData = envObj.bizData && typeof envObj.bizData === "object" && !Array.isArray(envObj.bizData) ? envObj.bizData : null;
	const deviceId = typeof envObj.devId === "string" ? envObj.devId.trim() : typeof envObj.deviceId === "string" ? envObj.deviceId.trim() : bizData && typeof bizData.devId === "string" ? bizData.devId.trim() : bizData && typeof bizData.deviceId === "string" ? bizData.deviceId.trim() : "";
	if (!deviceId) return null;
	if (allowedDeviceIds && allowedDeviceIds.size > 0 && !allowedDeviceIds.has(deviceId)) return null;
	const statuses = [
		...Array.isArray(envObj.status) ? envObj.status : [],
		...bizData && Array.isArray(bizData.properties) ? bizData.properties : [],
		...bizData && Array.isArray(bizData.status) ? bizData.status : []
	];
	for (const entry of statuses) {
		if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
		const item = entry;
		const code = typeof item.code === "string" ? item.code.trim().toLowerCase() : "";
		if (!RING_DP_CODES.has(code)) continue;
		const val = item.value;
		if (val === false || val === 0 || val === "" || val === "0" || val == null) continue;
		if (code === "initiative_message" && typeof val === "string") {
			const trimmed = val.trim();
			let decodedObj = null;
			if (trimmed.startsWith("{")) decodedObj = tryParseJson(trimmed);
			else {
				const b64Text = Buffer.from(trimmed, "base64").toString("utf8").trim();
				if (b64Text.startsWith("{")) decodedObj = tryParseJson(b64Text);
			}
			if (decodedObj && typeof decodedObj === "object" && !Array.isArray(decodedObj)) {
				const cmd = decodedObj.cmd;
				if (typeof cmd === "string" && cmd.trim() && !/(doorbell|ring|call|visitor)/i.test(cmd)) continue;
			}
		}
		const picRef = tryDecodePicMetadata(val);
		return {
			deviceId,
			title: "Es klingelt an der Haustür",
			hasPic: Boolean(picRef),
			picRef
		};
	}
	if (RING_BIZ_CODES.has(bizCode)) {
		const picRef = bizData ? tryDecodePicMetadata(bizData) : void 0;
		return {
			deviceId,
			title: "Es klingelt an der Haustür",
			hasPic: Boolean(picRef),
			picRef
		};
	}
	if ((bizCode === "alarm_message" || bizCode === "notify_message") && bizData) {
		const msgCode = typeof bizData.msgCode === "string" ? bizData.msgCode.toLowerCase() : "";
		const alarmType = typeof bizData.alarmType === "string" ? bizData.alarmType.toLowerCase() : "";
		if (msgCode.includes("doorbell") || alarmType.includes("doorbell") || msgCode.includes("ring") || alarmType.includes("ring")) {
			const picRef = tryDecodePicMetadata(bizData.files ? bizData : bizData.attachPics);
			return {
				deviceId,
				title: "Es klingelt an der Haustür",
				hasPic: Boolean(picRef),
				picRef
			};
		}
	}
	return null;
}
function detectRasterMime(buf) {
	if (buf.length < 12) return null;
	if (buf[0] === 255 && buf[1] === 216 && buf[2] === 255) return "image/jpeg";
	if (buf[0] === 137 && buf[1] === 80 && buf[2] === 78 && buf[3] === 71) return "image/png";
	if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
	return null;
}
function resolveAes128Key(keyStr) {
	const clean = keyStr.trim();
	if (/^[0-9a-fA-F]{32}$/.test(clean)) return Buffer.from(clean, "hex");
	const utf8 = Buffer.from(clean, "utf8");
	if (utf8.length === 16) return utf8;
	return null;
}
function decryptTuyaPicBuffer(rawBuf, keyStr) {
	const directMime = detectRasterMime(rawBuf);
	if (directMime && rawBuf.length <= MAX_PIC_DATA_BYTES) return `data:${directMime};base64,${rawBuf.toString("base64")}`;
	if (!keyStr) return "";
	const keyBuf = resolveAes128Key(keyStr);
	if (!keyBuf) return "";
	const candidates = [];
	if (rawBuf.length > 64) candidates.push({
		iv: rawBuf.subarray(4, 20),
		cipher: rawBuf.subarray(64)
	});
	if (rawBuf.length > 32) candidates.push({
		iv: rawBuf.subarray(0, 16),
		cipher: rawBuf.subarray(16)
	});
	for (const candidate of candidates) {
		if (candidate.iv.length !== 16 || candidate.cipher.length < 16) continue;
		try {
			const decipher = createDecipheriv("aes-128-cbc", keyBuf, candidate.iv);
			decipher.setAutoPadding(true);
			const plain = Buffer.concat([decipher.update(candidate.cipher), decipher.final()]);
			const mime = detectRasterMime(plain);
			if (mime && plain.length <= MAX_PIC_DATA_BYTES) return `data:${mime};base64,${plain.toString("base64")}`;
		} catch {}
	}
	return "";
}
function isAllowedTuyaMediaHost(hostname) {
	const host = hostname.toLowerCase().replace(/\.+$/, "");
	return ALLOWED_MEDIA_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
}
function buildSafeTuyaCandidateUrls(picRef, region) {
	const candidates = [];
	if (picRef.url && picRef.url.startsWith("https://")) candidates.push(picRef.url);
	if (picRef.bucket && picRef.path) {
		const cleanBucket = picRef.bucket.trim().toLowerCase();
		const cleanPath = picRef.path.trim();
		if (BUCKET_RE.test(cleanBucket) && cleanPath.startsWith("/") && !cleanPath.includes("..") && !/[\s"'\\<>]/.test(cleanPath)) {
			const s3Region = REGION_MAP[region].s3Region;
			candidates.push(`https://${cleanBucket}.s3.${s3Region}.amazonaws.com${cleanPath}`, `https://${cleanBucket}.s3.amazonaws.com${cleanPath}`);
		}
	}
	return candidates;
}
async function readBoundedBytes(res, maxBytes) {
	const lenHeader = res.headers.get("content-length");
	if (lenHeader && Number(lenHeader) > maxBytes) throw new Error("Tuya-Bild überschreitet Größenlimit.");
	if (!res.body) return Buffer.alloc(0);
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
				throw new Error("Tuya-Bild überschreitet Größenlimit.");
			}
			chunks.push(value);
		}
	}
	return Buffer.concat(chunks);
}
var cachedOpenApiToken = null;
async function getTuyaOpenApiToken(cfg) {
	if (!cfg.accessId || !cfg.accessSecret) return null;
	if (cachedOpenApiToken && cachedOpenApiToken.expiresAt > Date.now() + 3e4) return cachedOpenApiToken.token;
	const base = REGION_MAP[cfg.region].apiBase;
	const pathWithQuery = "/v1.0/token?grant_type=1";
	const sig = createTuyaOpenApiSignature({
		accessId: cfg.accessId,
		accessSecret: cfg.accessSecret,
		method: "GET",
		pathWithQuery
	});
	const res = await fetch(`${base}${pathWithQuery}`, {
		method: "GET",
		headers: {
			client_id: cfg.accessId,
			sign: sig.sign,
			t: sig.t,
			nonce: sig.nonce,
			sign_method: "HMAC-SHA256"
		},
		signal: AbortSignal.timeout(4e3)
	});
	if (!res.ok) return null;
	const json = await res.json();
	const token = json?.result?.access_token;
	if (!json?.success || typeof token !== "string" || !token) return null;
	const ttlMs = Math.max(60, Number(json.result?.expire_time ?? 3600)) * 1e3;
	cachedOpenApiToken = {
		token,
		expiresAt: Date.now() + ttlMs
	};
	return token;
}
async function resolveTuyaOpenApiSignedPicUrl(picRef, deviceId, cfg) {
	if (!picRef.bucket || !picRef.path || !deviceId || !cfg.accessId || !cfg.accessSecret) return null;
	try {
		const token = await getTuyaOpenApiToken(cfg);
		if (!token) return null;
		const base = REGION_MAP[cfg.region].apiBase;
		const pathWithQuery = `/v1.0/devices/${encodeURIComponent(deviceId)}/movement-configs?bucket=${encodeURIComponent(picRef.bucket)}&file_path=${encodeURIComponent(picRef.path)}`;
		const sig = createTuyaOpenApiSignature({
			accessId: cfg.accessId,
			accessSecret: cfg.accessSecret,
			method: "GET",
			pathWithQuery,
			accessToken: token
		});
		const res = await fetch(`${base}${pathWithQuery}`, {
			method: "GET",
			headers: {
				client_id: cfg.accessId,
				access_token: token,
				sign: sig.sign,
				t: sig.t,
				nonce: sig.nonce,
				sign_method: "HMAC-SHA256"
			},
			signal: AbortSignal.timeout(4e3)
		});
		if (!res.ok) return null;
		const json = await res.json();
		const signedUrl = typeof json?.result === "string" ? json.result.trim() : json?.result && typeof json.result === "object" && typeof json.result.url === "string" ? String(json.result.url).trim() : "";
		return signedUrl.startsWith("https://") ? signedUrl : null;
	} catch {
		return null;
	}
}
async function fetchAndDecryptTuyaDoorbellImage(picRef, region, openApiContext) {
	const candidates = buildSafeTuyaCandidateUrls(picRef, region);
	if (openApiContext) {
		const signed = await resolveTuyaOpenApiSignedPicUrl(picRef, openApiContext.deviceId, {
			accessId: openApiContext.accessId,
			accessSecret: openApiContext.accessSecret,
			region
		});
		if (signed) candidates.unshift(signed);
	}
	for (const rawUrl of candidates) try {
		const safeUrl = await assertSafePublicUrl(rawUrl, { httpsOnly: true });
		if (!isAllowedTuyaMediaHost(new URL(safeUrl).hostname)) continue;
		const res = await fetch(safeUrl, {
			redirect: "error",
			signal: AbortSignal.timeout(4500)
		});
		if (!res.ok) continue;
		const dataUrl = decryptTuyaPicBuffer(await readBoundedBytes(res, MAX_PIC_DOWNLOAD_BYTES), picRef.key);
		if (dataUrl) return dataUrl;
	} catch {}
	return "";
}
function createTuyaOpenApiSignature(params) {
	const t = params.timestampMs ?? String(Date.now());
	const nonce = params.nonce ?? randomUUID().replace(/-/g, "");
	const bodyHash = createHash("sha256").update(params.body ?? "", "utf8").digest("hex");
	const stringToSign = [
		params.method.toUpperCase(),
		bodyHash,
		"",
		params.pathWithQuery
	].join("\n");
	const signStr = `${params.accessId}${params.accessToken ?? ""}${t}${nonce}${stringToSign}`;
	return {
		t,
		nonce,
		sign: createHmac("sha256", params.accessSecret).update(signStr, "utf8").digest("hex").toUpperCase()
	};
}
async function pushDoorbellToBoard(options) {
	let candidateSmeeUrl = (options.smeeUrl ?? "").trim();
	let dbFailureMessage = "";
	if (!candidateSmeeUrl) try {
		const { ensureBoardSmeeUrl, rowToBoard } = await import("./board.server-C63c_X2D.mjs");
		const { query } = await import("./db-BErQChDJ.mjs");
		let row;
		if (options.boardId) row = (await query("SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards WHERE id = $1 LIMIT 1", [options.boardId])).rows[0];
		else if (options.boardCode) row = (await query("SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards WHERE upper(code) = upper($1) LIMIT 1", [options.boardCode])).rows[0];
		else row = (await query("SELECT id, code, name, city, lat, lon, tz, ics_url, prefs_json, created_at FROM boards ORDER BY created_at ASC LIMIT 1")).rows[0];
		if (row) candidateSmeeUrl = rowToBoard(await ensureBoardSmeeUrl(row)).prefs?.smeeUrl ?? "";
	} catch (err) {
		dbFailureMessage = err instanceof Error ? err.message : String(err);
	}
	if (!candidateSmeeUrl) candidateSmeeUrl = env("TUYA_SMEE_URL") ?? env("SMEE_URL") ?? "";
	if (!candidateSmeeUrl) return {
		ok: false,
		event: null,
		error: dbFailureMessage ? `Datenbank auf dem Server nicht bereit (${dbFailureMessage}). Alternativ TUYA_SMEE_URL auf dem Server oder SMEE_URL auf Render setzen.` : "Board nicht gefunden."
	};
	let smeeUrl;
	try {
		smeeUrl = assertSafeSmeeUrl(candidateSmeeUrl);
	} catch {
		return {
			ok: false,
			event: null,
			error: "Ungültiger Monitor-Link (Smee)."
		};
	}
	const safeImage = safeDoorbellImageUrl(options.image);
	const cleanTitle = (options.title ?? "Es klingelt an der Haustür").trim().replace(/\s+/g, " ").slice(0, 140);
	const durationSec = Math.max(5, Math.min(60, Math.round(options.durationSec ?? 25)));
	const event = {
		id: `ring-${Date.now()}-${randomBytes(4).toString("hex")}`,
		at: (/* @__PURE__ */ new Date()).toISOString(),
		title: cleanTitle || "Es klingelt an der Haustür",
		...safeImage ? { image: safeImage } : {},
		source: options.source ?? "tuya",
		durationSec
	};
	try {
		let payloadBody = JSON.stringify({ doorbell: event });
		let posted = await fetch(smeeUrl, {
			method: "POST",
			redirect: "error",
			headers: { "content-type": "application/json" },
			body: payloadBody,
			signal: AbortSignal.timeout(5e3)
		});
		if (posted.status === 413 && event.image) {
			const fallbackEvent = {
				id: event.id,
				at: event.at,
				title: event.title,
				source: event.source,
				durationSec: event.durationSec
			};
			payloadBody = JSON.stringify({ doorbell: fallbackEvent });
			posted = await fetch(smeeUrl, {
				method: "POST",
				redirect: "error",
				headers: { "content-type": "application/json" },
				body: payloadBody,
				signal: AbortSignal.timeout(5e3)
			});
			return {
				ok: posted.ok,
				event: posted.ok ? fallbackEvent : null,
				...posted.ok ? {} : { error: `Monitor-Link Status ${posted.status}` }
			};
		}
		return {
			ok: posted.ok,
			event: posted.ok ? event : null,
			...posted.ok ? {} : { error: `Monitor-Link Status ${posted.status}` }
		};
	} catch {
		return {
			ok: false,
			event: null,
			error: "Monitor-Link nicht erreichbar."
		};
	}
}
object({
	boardCode: string().trim().min(2).max(32).optional(),
	smeeUrl: string().trim().max(300).optional(),
	title: string().trim().min(1).max(140).optional(),
	image: string().max(75e4).optional(),
	durationSec: number().int().min(5).max(60).optional(),
	deviceId: string().trim().max(80).optional()
}).strict();
var GLOBAL_KEY = "__herdTuyaOpenMqState";
function getRuntimeState() {
	const g = globalThis;
	if (!g[GLOBAL_KEY]) g[GLOBAL_KEY] = {
		started: false,
		openMqState: "disabled",
		lastEventAt: null,
		lastError: null,
		socket: null,
		retryTimer: null,
		pingTimer: null,
		backoffMs: 2e3,
		recentSignals: /* @__PURE__ */ new Map()
	};
	return g[GLOBAL_KEY];
}
var runtimeState = getRuntimeState();
function buildMaskedWsFrame(opcode, payload) {
	const maskKey = randomBytes(4);
	const len = payload.length;
	let header;
	if (len < 126) {
		header = Buffer.alloc(2);
		header[0] = 128 | opcode & 15;
		header[1] = 128 | len;
	} else if (len < 65536) {
		header = Buffer.alloc(4);
		header[0] = 128 | opcode & 15;
		header[1] = 254;
		header.writeUInt16BE(len, 2);
	} else {
		header = Buffer.alloc(10);
		header[0] = 128 | opcode & 15;
		header[1] = 255;
		header.writeBigUInt64BE(BigInt(len), 2);
	}
	const masked = Buffer.allocUnsafe(len);
	for (let i = 0; i < len; i += 1) masked[i] = payload[i] ^ maskKey[i & 3];
	return Buffer.concat([
		header,
		maskKey,
		masked
	]);
}
function sendWsText(socket, text) {
	if (!socket.writable) return;
	socket.write(buildMaskedWsFrame(1, Buffer.from(text, "utf8")));
}
function sendWsPong(socket, payload) {
	if (!socket.writable) return;
	socket.write(buildMaskedWsFrame(10, payload.subarray(0, 125)));
}
function sendWsPing(socket) {
	if (!socket.writable) return;
	socket.write(buildMaskedWsFrame(9, Buffer.from("herd", "utf8")));
}
function shouldEmitDeviceSignal(deviceId, hasPic) {
	const key = `${deviceId}:${hasPic ? "pic" : "ring"}`;
	const now = Date.now();
	if (now - (runtimeState.recentSignals.get(key) ?? 0) < 15e3) return false;
	runtimeState.recentSignals.set(key, now);
	if (runtimeState.recentSignals.size > 64) {
		for (const [k, ts] of runtimeState.recentSignals.entries()) if (now - ts > 6e4) runtimeState.recentSignals.delete(k);
	}
	return true;
}
async function handleOpenMqMessage(rawText, cfg, socket) {
	let msg;
	try {
		msg = JSON.parse(rawText);
	} catch {
		return;
	}
	if (!msg || typeof msg !== "object" || Array.isArray(msg)) return;
	const rec = msg;
	if (typeof rec.messageId === "string" && rec.messageId) sendWsText(socket, JSON.stringify({ messageId: rec.messageId }));
	let payloadObj = null;
	if (typeof rec.payload === "string") {
		const parsed = tryParseJson(Buffer.from(rec.payload, "base64").toString("utf8")) ?? tryParseJson(rec.payload);
		if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) payloadObj = parsed;
	} else if (rec.payload && typeof rec.payload === "object" && !Array.isArray(rec.payload)) payloadObj = rec.payload;
	else if (typeof rec.data === "string") payloadObj = rec;
	if (!payloadObj) return;
	const msgProps = rec.properties && typeof rec.properties === "object" && !Array.isArray(rec.properties) ? rec.properties : null;
	let decrypted = payloadObj;
	if (typeof payloadObj.data === "string") {
		const encryptType = typeof payloadObj.encryptType === "string" ? payloadObj.encryptType : typeof payloadObj.em === "string" ? payloadObj.em : msgProps && typeof msgProps.encryptType === "string" ? msgProps.encryptType : msgProps && typeof msgProps.em === "string" ? msgProps.em : void 0;
		try {
			decrypted = decryptTuyaOpenMqData(payloadObj.data, cfg.accessSecret, encryptType);
		} catch {
			return;
		}
	}
	const signal = extractTuyaDoorbellSignal(decrypted, cfg.deviceIds);
	if (!signal) return;
	if (!shouldEmitDeviceSignal(signal.deviceId, signal.hasPic)) return;
	const pushed = await pushDoorbellToBoard({
		boardCode: cfg.boardCode || void 0,
		title: signal.title,
		source: "tuya",
		durationSec: 25
	});
	if (pushed.ok && pushed.event) {
		runtimeState.lastEventAt = pushed.event.at;
		runtimeState.lastError = null;
	} else if (pushed.error) runtimeState.lastError = pushed.error;
	if (signal.picRef) {
		const image = await fetchAndDecryptTuyaDoorbellImage(signal.picRef, cfg.region, {
			deviceId: signal.deviceId,
			accessId: cfg.accessId,
			accessSecret: cfg.accessSecret
		});
		if (image) await pushDoorbellToBoard({
			boardCode: cfg.boardCode || void 0,
			title: signal.title,
			image,
			source: "tuya",
			durationSec: 25
		});
	}
}
function scheduleOpenMqReconnect() {
	if (runtimeState.retryTimer) return;
	if (!getTuyaConfig().configured) {
		runtimeState.openMqState = "disabled";
		return;
	}
	runtimeState.openMqState = "backoff";
	const delay = runtimeState.backoffMs;
	runtimeState.backoffMs = Math.min(runtimeState.backoffMs * 2, 6e4);
	runtimeState.retryTimer = setTimeout(() => {
		runtimeState.retryTimer = null;
		connectOpenMq();
	}, delay);
	runtimeState.retryTimer.unref?.();
}
function cleanupOpenMqSocket() {
	if (runtimeState.pingTimer) {
		clearInterval(runtimeState.pingTimer);
		runtimeState.pingTimer = null;
	}
	if (runtimeState.socket) {
		try {
			runtimeState.socket.destroy();
		} catch {}
		runtimeState.socket = null;
	}
}
function connectOpenMq() {
	const cfg = getTuyaConfig();
	if (!cfg.configured) {
		runtimeState.openMqState = "disabled";
		return;
	}
	if (runtimeState.socket) return;
	const endpoints = REGION_MAP[cfg.region];
	const topicEnv = cfg.openMqEnv === "test" ? "event-test" : "event";
	const wsPath = `/ws/v2/consumer/persistent/${encodeURIComponent(cfg.accessId)}/out/${topicEnv}/${encodeURIComponent(cfg.accessId)}-sub?ackTimeoutMillis=3000&subscriptionType=Failover`;
	const wsKey = randomBytes(16).toString("base64");
	const expectedAccept = createHash("sha1").update(`${wsKey}${WS_GUID}`, "utf8").digest("base64");
	const password = computeTuyaOpenMqPassword(cfg.accessId, cfg.accessSecret);
	runtimeState.openMqState = "connecting";
	let upgraded = false;
	let rxBuffer = Buffer.alloc(0);
	let fragmentedChunks = [];
	let fragmentedOpcode = 0;
	const socket = connect({
		host: endpoints.mqHost,
		port: TUYA_MQ_PORT,
		servername: endpoints.mqHost,
		minVersion: "TLSv1.2"
	});
	runtimeState.socket = socket;
	const failAndReconnect = (reason) => {
		runtimeState.lastError = reason;
		cleanupOpenMqSocket();
		scheduleOpenMqReconnect();
	};
	socket.on("secureConnect", () => {
		const reqLines = [
			`GET ${wsPath} HTTP/1.1`,
			`Host: ${endpoints.mqHost}:${TUYA_MQ_PORT}`,
			"Upgrade: websocket",
			"Connection: Upgrade",
			`Sec-WebSocket-Key: ${wsKey}`,
			"Sec-WebSocket-Version: 13",
			`username: ${cfg.accessId}`,
			`password: ${password}`,
			"",
			""
		];
		socket.write(reqLines.join("\r\n"));
	});
	socket.on("data", (chunk) => {
		rxBuffer = Buffer.concat([rxBuffer, chunk]);
		if (rxBuffer.length > MAX_WS_FRAME_BYTES * 2) {
			failAndReconnect("TuyaOpenMQ Frame überschreitet Größenlimit.");
			return;
		}
		if (!upgraded) {
			const headerEnd = rxBuffer.indexOf("\r\n\r\n");
			if (headerEnd === -1) return;
			const headerBlock = rxBuffer.subarray(0, headerEnd).toString("utf8");
			rxBuffer = rxBuffer.subarray(headerEnd + 4);
			const lines = headerBlock.split("\r\n");
			const statusLine = lines[0] ?? "";
			if (!statusLine.includes(" 101 ")) {
				failAndReconnect(`TuyaOpenMQ Handshake abgelehnt (${statusLine.trim()}).`);
				return;
			}
			let acceptHeader = "";
			for (const line of lines.slice(1)) {
				const sep = line.indexOf(":");
				if (sep <= 0) continue;
				if (line.slice(0, sep).trim().toLowerCase() === "sec-websocket-accept") acceptHeader = line.slice(sep + 1).trim();
			}
			if (acceptHeader !== expectedAccept) {
				failAndReconnect("TuyaOpenMQ WebSocket-Signatur ungültig.");
				return;
			}
			upgraded = true;
			runtimeState.openMqState = "connected";
			runtimeState.lastError = null;
			runtimeState.backoffMs = 2e3;
			runtimeState.pingTimer = setInterval(() => {
				if (runtimeState.socket) sendWsPing(runtimeState.socket);
			}, 25e3);
			runtimeState.pingTimer.unref?.();
		}
		while (rxBuffer.length >= 2) {
			const b0 = rxBuffer[0];
			const b1 = rxBuffer[1];
			const fin = (b0 & 128) !== 0;
			const opcode = b0 & 15;
			const masked = (b1 & 128) !== 0;
			let payloadLen = b1 & 127;
			let offset = 2;
			if (payloadLen === 126) {
				if (rxBuffer.length < 4) return;
				payloadLen = rxBuffer.readUInt16BE(2);
				offset = 4;
			} else if (payloadLen === 127) {
				if (rxBuffer.length < 10) return;
				const bigLen = Number(rxBuffer.readBigUInt64BE(2));
				if (!Number.isFinite(bigLen) || bigLen > MAX_WS_FRAME_BYTES) {
					failAndReconnect("TuyaOpenMQ Frame zu groß.");
					return;
				}
				payloadLen = bigLen;
				offset = 10;
			}
			if (payloadLen > MAX_WS_FRAME_BYTES) {
				failAndReconnect("TuyaOpenMQ Frame zu groß.");
				return;
			}
			const maskLen = masked ? 4 : 0;
			if (rxBuffer.length < offset + maskLen + payloadLen) return;
			let payload = rxBuffer.subarray(offset + maskLen, offset + maskLen + payloadLen);
			if (masked) {
				const maskKey = rxBuffer.subarray(offset, offset + 4);
				const unmasked = Buffer.allocUnsafe(payloadLen);
				for (let i = 0; i < payloadLen; i += 1) unmasked[i] = payload[i] ^ maskKey[i & 3];
				payload = unmasked;
			}
			rxBuffer = rxBuffer.subarray(offset + maskLen + payloadLen);
			if (opcode === 8) {
				failAndReconnect("TuyaOpenMQ Verbindung geschlossen.");
				return;
			}
			if (opcode === 9) {
				sendWsPong(socket, payload);
				continue;
			}
			if (opcode === 10) continue;
			if (opcode === 1 || opcode === 2) {
				if (fin) {
					if (opcode === 1) handleOpenMqMessage(payload.toString("utf8"), cfg, socket);
				} else {
					fragmentedOpcode = opcode;
					fragmentedChunks = [payload];
				}
			} else if (opcode === 0 && fragmentedChunks.length > 0) {
				fragmentedChunks.push(payload);
				if (fin) {
					const full = Buffer.concat(fragmentedChunks);
					const kind = fragmentedOpcode;
					fragmentedChunks = [];
					fragmentedOpcode = 0;
					if (kind === 1 && full.length <= MAX_WS_FRAME_BYTES) handleOpenMqMessage(full.toString("utf8"), cfg, socket);
				}
			}
		}
	});
	socket.on("error", (err) => {
		failAndReconnect(err?.message || "TuyaOpenMQ Verbindungsfehler.");
	});
	socket.on("close", () => {
		if (runtimeState.socket === socket) {
			cleanupOpenMqSocket();
			scheduleOpenMqReconnect();
		}
	});
}
function ensureTuyaOpenMqStarted() {
	if (!getTuyaConfig().configured) {
		runtimeState.openMqState = "disabled";
		return;
	}
	if (runtimeState.started && (runtimeState.socket || runtimeState.retryTimer)) return;
	runtimeState.started = true;
	connectOpenMq();
}
function getTuyaBridgeStatus() {
	const cfg = getTuyaConfig();
	if (cfg.configured) ensureTuyaOpenMqStarted();
	return {
		configured: cfg.configured,
		webhookConfigured: cfg.webhookConfigured,
		region: cfg.region,
		openMqState: cfg.configured ? runtimeState.openMqState : "disabled",
		lastEventAt: runtimeState.lastEventAt,
		lastError: runtimeState.lastError
	};
}
export { getTuyaBridgeStatus, pushDoorbellToBoard };
