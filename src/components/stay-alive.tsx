import { useEffect } from "react";

/** Asks iOS to keep the screen on while the home-screen app is open. Resume is handled earlier, in the root script. */
export function StayAlive() {
  useEffect(() => {
    let closed = false;
    let lock: WakeLockSentinel | null = null;
    let ticket = 0;

    const ask = () => {
      if (closed || document.visibilityState !== "visible" || !navigator.wakeLock) return;
      const mine = ++ticket;
      void navigator.wakeLock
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
            window.setTimeout(ask, 1000);
          });
        })
        .catch(() => {});
    };

    ask();
    const beat = window.setInterval(ask, 20_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") ask();
    };
    document.addEventListener("visibilitychange", onVisible);
    document.addEventListener("resume", ask);
    window.addEventListener("pageshow", ask);
    window.addEventListener("monitor-awake", ask);
    return () => {
      closed = true;
      window.clearInterval(beat);
      document.removeEventListener("visibilitychange", onVisible);
      document.removeEventListener("resume", ask);
      window.removeEventListener("pageshow", ask);
      window.removeEventListener("monitor-awake", ask);
      void lock?.release();
    };
  }, []);
  return null;
}