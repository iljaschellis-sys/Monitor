import { useEffect } from "react";

/**
 * Keeps Silk from treating the page as idle. The Fire TV system screensaver
 * is separate: the page cannot change sleep_timeout. That has to be "Nie"
 * in the stick settings, or the ADB command shown under Verbindung.
 */
export function SilkAwake() {
  useEffect(() => {
    let closed = false;
    let lock: WakeLockSentinel | null = null;
    let ticket = 0;
    const ask = () => {
      if (closed || document.visibilityState !== "visible") return;
      const wake = navigator.wakeLock;
      if (!wake) return;
      const mine = ++ticket;
      void wake
        .request("screen")
        .then((next) => {
          if (closed || mine !== ticket) {
            void next.release();
            return;
          }
          const previous = lock;
          lock = next;
          if (previous && previous !== next) void previous.release();
          next.addEventListener("release", () => {
            if (lock !== next || closed) return;
            lock = null;
            ask();
          });
        })
        .catch(() => {});
    };
    ask();
    const onVisible = () => {
      if (document.visibilityState === "visible") ask();
    };
    document.addEventListener("visibilitychange", onVisible);
    const relock = window.setInterval(ask, 60_000);

    const canvas = document.createElement("canvas");
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext("2d");
    const video = document.createElement("video");
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("muted", "");
    video.loop = true;
    video.style.cssText = "position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:0.02;pointer-events:none";
    let stream: MediaStream | null = null;
    if (ctx && typeof canvas.captureStream === "function") {
      stream = canvas.captureStream(2);
      video.srcObject = stream;
      document.body.appendChild(video);
      void video.play().catch(() => {});
    }

    let shade = 0;
    const paint = window.setInterval(() => {
      if (!ctx) return;
      shade = (shade + 19) % 255;
      ctx.fillStyle = `rgb(${shade},20,0)`;
      ctx.fillRect(0, 0, 16, 16);
    }, 400);

    const dot = document.createElement("div");
    dot.setAttribute("aria-hidden", "true");
    dot.style.cssText =
      "position:fixed;top:0;left:0;width:3px;height:3px;border-radius:50%;background:currentColor;opacity:0.04;pointer-events:none;z-index:20";
    document.body.appendChild(dot);

    const point = (clientX: number, clientY: number) => {
      dot.style.transform = `translate(${clientX}px, ${clientY}px)`;
      const event = { bubbles: true, cancelable: true, clientX, clientY, screenX: clientX, screenY: clientY, view: window };
      document.dispatchEvent(new MouseEvent("mousemove", event));
      try {
        document.dispatchEvent(new PointerEvent("pointermove", event));
      } catch {
        // older Silk builds
      }
    };

    const runway = document.createElement("div");
    runway.setAttribute("aria-hidden", "true");
    runway.style.cssText = "height:calc(100dvh + 240px);width:100%;pointer-events:none;";
    document.body.appendChild(runway);
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";

    let drag = 0;
    const hideMenu = () => {
      window.clearInterval(drag);
      const scroller = document.scrollingElement ?? document.documentElement;
      const distance = 200;
      const x = Math.round(window.innerWidth / 2);
      let y = Math.round(window.innerHeight * 0.28);
      point(x, y);
      try {
        document.dispatchEvent(
          new PointerEvent("pointerdown", { bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: 1, pointerId: 1 }),
        );
      } catch {
        // older Silk builds
      }
      let step = 0;
      const steps = 16;
      drag = window.setInterval(() => {
        step += 1;
        const top = Math.round((distance * step) / steps);
        scroller.scrollTop = top;
        window.scrollTo(0, top);
        y = Math.round(window.innerHeight * (0.28 + 0.62 * (step / steps)));
        point(x, y);
        document.dispatchEvent(
          new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY: 60, clientX: x, clientY: y }),
        );
        if (step >= steps) {
          window.clearInterval(drag);
          scroller.scrollTop = distance;
          window.scrollTo(0, distance);
          try {
            document.dispatchEvent(
              new PointerEvent("pointerup", { bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: 0, pointerId: 1 }),
            );
          } catch {
            // older Silk builds
          }
          point(x, window.innerHeight - 1);
        }
      }, 36);
    };

    const start = window.setTimeout(hideMenu, 400);
    const again = window.setTimeout(() => {
      const scroller = document.scrollingElement;
      if (!scroller || scroller.scrollTop < 80) hideMenu();
    }, 1600);

    const nudge = window.setInterval(() => {
      const scroller = document.scrollingElement;
      if (!scroller || scroller.scrollTop < 80) hideMenu();
      else point(Math.round(window.innerWidth / 2), window.innerHeight - 1);
      void video.play().catch(() => {});
      ask();
    }, 45_000);

    return () => {
      closed = true;
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(paint);
      window.clearInterval(relock);
      window.clearInterval(nudge);
      window.clearInterval(drag);
      window.clearTimeout(start);
      window.clearTimeout(again);
      void lock?.release();
      stream?.getTracks().forEach((track) => track.stop());
      video.remove();
      dot.remove();
      runway.remove();
    };
  }, []);
  return null;
}
