import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import vm from "node:vm";

function extractApkScript() {
  const html = readFileSync("scripts/apk-monitor.html", "utf8");
  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match, "Expected <script> block in scripts/apk-monitor.html");
  return match[1];
}

function createFakeDom(width = 1920, height = 1080) {
  const elements = new Map();
  const makeEl = (id) => {
    const classSet = new Set();
    const el = {
      id,
      hidden: id === "doorbellOverlay",
      innerHTML: "",
      textContent: "",
      dataset: {},
      style: {
        setProperty() {},
      },
      classList: {
        add(...names) { names.forEach((n) => classSet.add(n)); },
        remove(...names) { names.forEach((n) => classSet.delete(n)); },
        contains(n) { return classSet.has(n); },
      },
      addEventListener(type, fn) {
        this._listeners = this._listeners || {};
        this._listeners[type] = this._listeners[type] || [];
        this._listeners[type].push(fn);
      },
      focus() {
        this._focused = true;
      },
    };
    return el;
  };

  [
    "stage", "doorbellOverlay", "doorbellCard", "doorbellSourceLabel",
    "doorbellTitle", "doorbellMedia", "doorbellCountdown",
    "doorbellDismissBtn", "doorbellProgressBar",
    "trioView", "trioHeader", "trioBody", "trioHm", "trioSec", "trioDate",
    "trioPlaceLabel", "trioWeather", "trioAgenda", "trioSolix",
    "splitView", "splitHm", "splitSec", "splitDate", "splitPlaceLabel",
    "splitWeather", "splitAgenda", "splitSolix",
    "gridView", "gridHm", "gridSec", "gridDate", "gridWeather", "gridAgenda", "gridSolix",
  ].forEach((id) => elements.set(id, makeEl(id)));

  const docListeners = {};
  const winListeners = {};
  const storage = new Map();

  const windowObj = {
    innerWidth: width,
    innerHeight: height,
    screen: { width, height },
    addEventListener(type, fn) {
      winListeners[type] = winListeners[type] || [];
      winListeners[type].push(fn);
    },
    setTimeout() { return 1; },
    clearTimeout() {},
    setInterval() { return 2; },
    clearInterval() {},
  };

  const sandbox = {
    window: windowObj,
    document: {
      hidden: false,
      documentElement: { clientWidth: width, clientHeight: height },
      getElementById: (id) => elements.get(id) || null,
      querySelectorAll: () => [],
      addEventListener(type, fn) {
        docListeners[type] = docListeners[type] || [];
        docListeners[type].push(fn);
      },
    },
    localStorage: {
      getItem: (k) => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
    },
    setTimeout: windowObj.setTimeout,
    clearTimeout: windowObj.clearTimeout,
    setInterval: windowObj.setInterval,
    clearInterval: windowObj.clearInterval,
    URL,
    Intl,
    Date,
    Math,
    JSON,
    Object,
    Array,
    Number,
    String,
    Boolean,
  };
  sandbox.window.localStorage = sandbox.localStorage;
  return { sandbox, elements, docListeners };
}

describe("Fire TV APK doorbell popup", () => {
  it("shows escaped doorbell popup with countdown and dismisses on Fire TV Back/Enter key", () => {
    const script = extractApkScript();
    const { sandbox, elements, docListeners } = createFakeDom();
    vm.runInNewContext(script, sandbox);

    // Reject dangerous image URLs
    assert.equal(sandbox.safeDoorbellImage("javascript:alert(1)"), "");
    assert.equal(sandbox.safeDoorbellImage("data:image/svg+xml,<svg/>"), "");
    assert.equal(
      sandbox.safeDoorbellImage("data:image/jpeg;base64,/9j/4AAQ=="),
      "data:image/jpeg;base64,/9j/4AAQ==",
    );

    const overlay = elements.get("doorbellOverlay");
    assert.equal(overlay.hidden, true);

    // Trigger valid doorbell event with XSS-like title
    sandbox.apply({
      doorbell: {
        id: "ring-vm-1",
        at: new Date().toISOString(),
        title: "<script>alert(1)</script> Haustür",
        image: "https://cdn.example.com/visitor.jpg",
        source: "tuya",
        durationSec: 25,
      },
      tz: "Europe/Berlin",
      events: [],
    }, true);

    assert.equal(overlay.hidden, false);
    assert.equal(elements.get("doorbellTitle").textContent, "<script>alert(1)</script> Haustür");
    assert.match(elements.get("doorbellMedia").innerHTML, /^<img class="ed-doorbell-img"/);
    assert.match(elements.get("doorbellMedia").innerHTML, /https:\/\/cdn\.example\.com\/visitor\.jpg/);
    assert.equal(elements.get("doorbellCountdown").textContent, "25 s");

    // Ensure Fire TV Back key (keyCode 4) dismisses popup
    const keyHandlers = docListeners.keydown || [];
    assert.ok(keyHandlers.length > 0);
    let prevented = false;
    keyHandlers.forEach((fn) =>
      fn({
        keyCode: 4,
        key: "Backspace",
        preventDefault() { prevented = true; },
      }),
    );
    assert.equal(prevented, true);
    assert.equal(overlay.hidden, true);

    // Ensure duplicate id does not re-open overlay
    sandbox.applyDoorbell({
      id: "ring-vm-1",
      at: new Date().toISOString(),
      title: "Duplicate",
      source: "test",
    });
    assert.equal(overlay.hidden, true);

    // Ensure stale event (>90s old) does not open overlay
    sandbox.applyDoorbell({
      id: "ring-vm-stale",
      at: new Date(Date.now() - 120_000).toISOString(),
      title: "Stale",
      source: "tuya",
    });
    assert.equal(overlay.hidden, true);

    // Ensure streamUrl validation + silent enrichment update work cleanly
    assert.equal(
      sandbox.safeDoorbellStream("https://aws-tractor1.tuyaeu.com:8033/hls/live.m3u8?sign=1"),
      "https://aws-tractor1.tuyaeu.com:8033/hls/live.m3u8?sign=1",
    );
    assert.equal(sandbox.safeDoorbellStream("http://192.168.1.10/live.m3u8"), "");

    // Silent update while dismissed should stay hidden
    sandbox.applyDoorbell({
      id: "ring-vm-silent-ignored",
      at: new Date().toISOString(),
      streamUrl: "https://aws-tractor1.tuyaeu.com:8033/hls/live.m3u8?sign=1",
      silent: true,
      source: "tuya",
    });
    assert.equal(overlay.hidden, true);

    // Wake-up alert followed by silent stream enrichment
    sandbox.applyDoorbell({
      id: "ring-vm-wake",
      at: new Date().toISOString(),
      title: "Bewegung / Klingel an der Haustür",
      source: "tuya",
      durationSec: 45,
    });
    assert.equal(overlay.hidden, false);
    assert.match(elements.get("doorbellMedia").innerHTML, /Kamera ist aufgewacht/);

    sandbox.applyDoorbell({
      id: "ring-vm-stream",
      at: new Date().toISOString(),
      title: "Bewegung / Klingel an der Haustür",
      streamUrl: "https://aws-tractor1.tuyaeu.com:8033/hls/live.m3u8?sign=1",
      silent: true,
      source: "tuya",
      durationSec: 45,
    });
    assert.match(elements.get("doorbellMedia").innerHTML, /<video id="doorbellVideo"/);
  });
});
