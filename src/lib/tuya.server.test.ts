import assert from "node:assert/strict";
import { createCipheriv, randomBytes } from "node:crypto";
import { afterEach, describe, it } from "node:test";
import {
  normalizeDoorbellEvent,
  safeDoorbellImageUrl,
  safeDoorbellStreamUrl,
} from "./doorbell.ts";
import {
  buildMovementConfigsSignAttempts,
  computeTuyaOpenMqPassword,
  decryptTuyaOpenMqData,
  decryptTuyaPicBuffer,
  encryptTestAes128EcbForTests,
  extractTuyaDoorbellSignal,
  handleTuyaRingRequest,
  isAllowedTuyaMediaHost,
  verifyWebhookSecret,
} from "./tuya.server.ts";

const SAVED_ENV = {
  TUYA_WEBHOOK_SECRET: process.env.TUYA_WEBHOOK_SECRET,
  TUYA_DEVICE_ID: process.env.TUYA_DEVICE_ID,
};

afterEach(() => {
  if (SAVED_ENV.TUYA_WEBHOOK_SECRET === undefined) {
    delete process.env.TUYA_WEBHOOK_SECRET;
  } else {
    process.env.TUYA_WEBHOOK_SECRET = SAVED_ENV.TUYA_WEBHOOK_SECRET;
  }
  if (SAVED_ENV.TUYA_DEVICE_ID === undefined) {
    delete process.env.TUYA_DEVICE_ID;
  } else {
    process.env.TUYA_DEVICE_ID = SAVED_ENV.TUYA_DEVICE_ID;
  }
});

describe("doorbell normalization and image safety", () => {
  it("allows safe https and raster base64 images and blocks dangerous URIs", () => {
    assert.equal(
      safeDoorbellImageUrl("https://cdn.example.com/snap.jpg"),
      "https://cdn.example.com/snap.jpg",
    );
    assert.equal(
      safeDoorbellImageUrl("data:image/jpeg;base64,/9j/4AAQSkZJRg=="),
      "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
    );
    assert.equal(safeDoorbellImageUrl("data:image/svg+xml;utf8,<svg></svg>"), "");
    assert.equal(safeDoorbellImageUrl("javascript:alert(1)"), "");
    assert.equal(safeDoorbellImageUrl("http://192.168.1.50/snap.jpg"), "");
    assert.equal(safeDoorbellImageUrl("https://127.0.0.1/snap.jpg"), "");
    assert.equal(safeDoorbellImageUrl("https://user:pass@example.com/a.jpg"), "");
  });

  it("drops stale doorbell events older than 90 seconds", () => {
    const now = Date.now();
    assert.equal(
      normalizeDoorbellEvent(
        {
          id: "ring-old-1",
          at: new Date(now - 120_000).toISOString(),
          title: "Alt",
          source: "tuya",
        },
        now,
      ),
      null,
    );
    const fresh = normalizeDoorbellEvent(
      {
        id: "ring-fresh-1",
        at: new Date(now - 5_000).toISOString(),
        title: "  Es klingelt  ",
        source: "test",
        durationSec: 25,
      },
      now,
    );
    assert.ok(fresh);
    assert.equal(fresh.title, "Es klingelt");
    assert.equal(fresh.source, "test");
  });

  it("validates https doorbell stream URLs and preserves streamUrl + silent flags", () => {
    assert.equal(
      safeDoorbellStreamUrl("https://aws-tractor1.tuyaeu.com:8033/hls/live.m3u8?sign=abc"),
      "https://aws-tractor1.tuyaeu.com:8033/hls/live.m3u8?sign=abc",
    );
    assert.equal(safeDoorbellStreamUrl("http://aws-tractor1.tuyaeu.com/live.m3u8"), "");
    assert.equal(safeDoorbellStreamUrl("https://192.168.1.10/live.m3u8"), "");
    assert.equal(safeDoorbellStreamUrl("https://user:pass@example.com/live.m3u8"), "");

    const now = Date.now();
    const withStream = normalizeDoorbellEvent(
      {
        id: "ring-stream-1",
        at: new Date(now).toISOString(),
        title: "Haustür",
        streamUrl: "https://aws-tractor1.tuyaeu.com:8033/hls/live.m3u8?sign=abc",
        silent: true,
        source: "tuya",
        durationSec: 45,
      },
      now,
    );
    assert.ok(withStream);
    assert.equal(
      withStream.streamUrl,
      "https://aws-tractor1.tuyaeu.com:8033/hls/live.m3u8?sign=abc",
    );
    assert.equal(withStream.silent, true);
  });
});

describe("Tuya OpenMQ auth, payload decryption, and snapshot extraction", () => {
  const accessId = "testaccessid123456";
  const accessSecret = "0123456789abcdef0123456789abcdef";

  it("derives deterministic 16-char TuyaOpenMQ password", () => {
    const pw = computeTuyaOpenMqPassword(accessId, accessSecret);
    assert.equal(pw.length, 16);
    assert.match(pw, /^[0-9a-f]{16}$/);
  });

  it("decrypts AES-128-ECB OpenMQ payload and extracts doorbell_pic metadata", () => {
    const picMeta = {
      v: "3.0",
      bucket: "ty-eu-storage30-pic",
      files: [["/cam-1/detect/snap.jpeg", "11b4aee9820c8060"]],
    };
    const inner = {
      devId: "bf_bauhn_doorbell_01",
      status: [
        {
          code: "doorbell_pic",
          value: Buffer.from(JSON.stringify(picMeta), "utf8").toString("base64"),
          t: Date.now(),
        },
      ],
    };

    const cipherB64 = encryptTestAes128EcbForTests(inner, accessSecret);
    const decrypted = decryptTuyaOpenMqData(cipherB64, accessSecret, "aes_ecb");
    const signal = extractTuyaDoorbellSignal(
      decrypted,
      new Set(["bf_bauhn_doorbell_01"]),
    );
    assert.ok(signal);
    assert.equal(signal.deviceId, "bf_bauhn_doorbell_01");
    assert.equal(signal.hasPic, true);
    assert.equal(signal.picRef?.bucket, "ty-eu-storage30-pic");
    assert.equal(signal.picRef?.path, "/cam-1/detect/snap.jpeg");
    assert.equal(signal.picRef?.key, "11b4aee9820c8060");
  });

  it("ignores unrelated battery telemetry by default but triggers immediately when includeWakeup is enabled", () => {
    const wakeupPayload = {
      bizCode: "devicePropertyMessage",
      bizData: {
        devId: "bf_bauhn_doorbell_01",
        properties: [{ code: "wireless_powermode", dpId: 146, value: "0" }],
      },
    };
    assert.equal(
      extractTuyaDoorbellSignal(wakeupPayload, new Set(["bf_bauhn_doorbell_01"])),
      null,
    );

    const wakeSignal = extractTuyaDoorbellSignal(
      wakeupPayload,
      new Set(["bf_bauhn_doorbell_01"]),
      { includeWakeup: true },
    );
    assert.ok(wakeSignal);
    assert.equal(wakeSignal.deviceId, "bf_bauhn_doorbell_01");
    assert.equal(wakeSignal.isWakeup, true);
    assert.equal(wakeSignal.hasPic, false);

    const otherDev = extractTuyaDoorbellSignal(
      {
        devId: "other_dev",
        status: [{ code: "ac_doorbell", value: true }],
      },
      new Set(["bf_bauhn_doorbell_01"]),
    );
    assert.equal(otherDev, null);
  });

  it("extracts doorbell signal from TuyaOpenMQ v2 devicePropertyMessage (bizData.devId + bizData.properties)", () => {
    const picMeta = {
      v: "3.0",
      bucket: "ty-eu-storage30-pic",
      files: [["/cam-2/detect/ring.jpeg", "11b4aee9820c8060"]],
    };
    const v2Payload = {
      bizCode: "devicePropertyMessage",
      bizData: {
        devId: "bf193ece6df3685313kezd",
        productId: "2jnvphsxg3ngsbtw",
        properties: [
          { code: "wireless_electricity", dpId: 145, value: 80 },
          {
            code: "doorbell_pic",
            dpId: 212,
            value: Buffer.from(JSON.stringify(picMeta), "utf8").toString("base64"),
          },
        ],
      },
      ts: Date.now(),
    };

    const signal = extractTuyaDoorbellSignal(
      v2Payload,
      new Set(["bf193ece6df3685313kezd"]),
    );
    assert.ok(signal);
    assert.equal(signal.deviceId, "bf193ece6df3685313kezd");
    assert.equal(signal.hasPic, true);
    assert.equal(signal.picRef?.bucket, "ty-eu-storage30-pic");
    assert.equal(signal.picRef?.path, "/cam-2/detect/ring.jpeg");
  });

  it("extracts bucket, path, and key from Tuya v5.0 4-tuple initiative_message and skips motion events", () => {
    const v5Doorbell = {
      bizCode: "devicePropertyMessage",
      bizData: {
        devId: "bf193ece6df3685313kezd",
        productId: "2jnvphsxg3ngsbtw",
        properties: [
          {
            code: "initiative_message",
            dpId: 212,
            value: Buffer.from(
              JSON.stringify({
                v: "5.0",
                cmd: "ipc_doorbell",
                type: "image",
                alarm: true,
                files: [
                  [
                    "ty-eu-storage30",
                    "/9af0cd-219204257-4f8960a1ecc8eae1/unify/1796917544.jpeg",
                    "b522a76faecc4e23",
                    "1799509546",
                  ],
                ],
              }),
              "utf8",
            ).toString("base64"),
          },
        ],
      },
    };

    const signal = extractTuyaDoorbellSignal(
      v5Doorbell,
      new Set(["bf193ece6df3685313kezd"]),
    );
    assert.ok(signal);
    assert.equal(signal.deviceId, "bf193ece6df3685313kezd");
    assert.equal(signal.hasPic, true);
    assert.equal(signal.picRef?.bucket, "ty-eu-storage30");
    assert.equal(
      signal.picRef?.path,
      "/9af0cd-219204257-4f8960a1ecc8eae1/unify/1796917544.jpeg",
    );
    assert.equal(signal.picRef?.key, "b522a76faecc4e23");

    const v5Motion = {
      bizCode: "devicePropertyMessage",
      bizData: {
        devId: "bf193ece6df3685313kezd",
        properties: [
          {
            code: "initiative_message",
            dpId: 212,
            value: Buffer.from(
              JSON.stringify({
                v: "5.0",
                cmd: "ipc_motion",
                type: "image",
                files: [
                  [
                    "ty-eu-storage30",
                    "/9af0cd-219204257-4f8960a1ecc8eae1/unify/1796917544.jpeg",
                    "b522a76faecc4e23",
                    "1799509546",
                  ],
                ],
              }),
              "utf8",
            ).toString("base64"),
          },
        ],
      },
    };
    assert.equal(
      extractTuyaDoorbellSignal(v5Motion, new Set(["bf193ece6df3685313kezd"])),
      null,
    );
  });

  it("decrypts AES-128-GCM OpenMQ payload with or without encryptType hint", () => {
    const payload = {
      bizCode: "devicePropertyMessage",
      bizData: {
        devId: "bf193ece6df3685313kezd",
        properties: [{ code: "doorbell_active", value: true }],
      },
    };
    const key = Buffer.from(accessSecret.slice(8, 24), "utf8");
    const nonce = randomBytes(12);
    const cipher = createCipheriv("aes-128-gcm", key, nonce);
    const enc = Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    const b64 = Buffer.concat([nonce, enc, tag]).toString("base64");

    const decExplicit = decryptTuyaOpenMqData(b64, accessSecret, "aes_gcm");
    assert.deepEqual(decExplicit, payload);
    const decAuto = decryptTuyaOpenMqData(b64, accessSecret);
    assert.deepEqual(decAuto, payload);
  });

  it("decrypts 64-byte header + AES-128-CBC JPEG snapshot buffer", () => {
    const keyStr = "11b4aee9820c8060";
    const iv = randomBytes(16);
    const fakeJpeg = Buffer.concat([
      Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
      Buffer.from("MOCK_JPEG_DATA_FOR_UNIT_TEST", "utf8"),
    ]);
    const cipher = createCipheriv(
      "aes-128-cbc",
      Buffer.from(keyStr, "utf8"),
      iv,
    );
    const enc = Buffer.concat([cipher.update(fakeJpeg), cipher.final()]);

    const header = Buffer.alloc(64);
    iv.copy(header, 4);
    const container = Buffer.concat([header, enc]);

    const dataUrl = decryptTuyaPicBuffer(container, keyStr);
    assert.ok(dataUrl.startsWith("data:image/jpeg;base64,"));
    assert.equal(decryptTuyaPicBuffer(container, "wrong_key_123456"), "");
  });

  it("restricts Tuya media download hosts to known Tuya/OSS/S3 domains", () => {
    assert.equal(
      isAllowedTuyaMediaHost("ty-eu-storage30-pic.s3.eu-central-1.amazonaws.com"),
      true,
    );
    assert.equal(isAllowedTuyaMediaHost("evil-server.example.net"), false);
  });

  it("prioritizes unencoded slash file_path for movement-configs OpenAPI signing and blocks unsafe paths", () => {
    const attempts = buildMovementConfigsSignAttempts(
      "bf193ece6df3685313kezd",
      "ty-eu-storage30",
      "/9af0cd-219204257-4f8960a1ecc8eae1/unify/1796996961.jpeg",
    );
    assert.equal(attempts.length, 3);
    assert.equal(
      attempts[0]?.signPath,
      "/v1.0/devices/bf193ece6df3685313kezd/movement-configs?bucket=ty-eu-storage30&file_path=/9af0cd-219204257-4f8960a1ecc8eae1/unify/1796996961.jpeg",
    );
    assert.equal(attempts[0]?.requestPath, attempts[0]?.signPath);
    assert.match(attempts[1]?.requestPath ?? "", /file_path=%2F/);
    assert.equal(attempts[1]?.signPath, attempts[0]?.signPath);
    assert.deepEqual(
      buildMovementConfigsSignAttempts("dev1", "bucket", "/../etc/passwd"),
      [],
    );
    assert.deepEqual(
      buildMovementConfigsSignAttempts("dev1", "bucket", "/a&b=1"),
      [],
    );
  });
});

describe("Tuya webhook authentication & request validation", () => {
  it("verifies webhook secret with constant-time comparison", () => {
    const secret = "super-secret-doorbell-token-1234";
    assert.equal(verifyWebhookSecret(secret, secret), true);
    assert.equal(verifyWebhookSecret("wrong-secret-token-1234", secret), false);
    assert.equal(verifyWebhookSecret("short", "short"), false);
  });

  it("fails closed with 503 when TUYA_WEBHOOK_SECRET is unset and 401 on wrong token", async () => {
    delete process.env.TUYA_WEBHOOK_SECRET;
    const req1 = new Request("http://127.0.0.1:3000/api/tuya/ring", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: "Test" }),
    });
    const res1 = await handleTuyaRingRequest(req1);
    assert.equal(res1.status, 503);

    process.env.TUYA_WEBHOOK_SECRET = "my-strong-tuya-webhook-secret-999";
    const req2 = new Request("http://127.0.0.1:3000/api/tuya/ring", {
      method: "POST",
      headers: {
        authorization: "Bearer wrong-token-value",
        "content-type": "application/json",
      },
      body: JSON.stringify({ title: "Test" }),
    });
    const res2 = await handleTuyaRingRequest(req2);
    assert.equal(res2.status, 401);
  });
});
