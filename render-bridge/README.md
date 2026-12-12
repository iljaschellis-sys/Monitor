# Herd Tuya + go2rtc Bridge (Render)

Dieser Ordner enthält die komplette Render-Bridge für deine Bauhn/Tuya-Türklingel:
- **TuyaOpenMQ (EU)** empfängt Aufwach- und Klingelereignisse sofort per WebSocket und pusht sie an deinen Smee-Monitor-Link (`SMEE_URL`).
- **go2rtc** läuft direkt neben `tuya-bridge.mjs` im selben Render-Container und holt den Live-Stream über die **Tuya Smart App API** (`tuya://protect-eu.ismartlife.me`), ohne dass teure Tuya-Cloud-Video-APIs gebucht werden müssen.
- **HTTPS-Proxy** auf dem Render-Port stellt den Stream als **WebRTC/MSE-Player (`/stream.html`)**, **HLS (`/api/stream.m3u8`)**, **MP4 (`/api/stream.mp4`)** und **Snapshot (`/api/frame.jpeg`)** für Browser und Fire-TV-APK bereit.

## 1. Auf Render einrichten (`herd-tuya-bridge`)

1. Dateien aus `render-bridge/` in dein GitHub-Repo `herd-tuya-bridge` kopieren (oder in Render als Docker-Service deployen).
2. In Render unter **Settings → Build & Deploy**:
   - **Runtime**: `Docker` (nutzt `Dockerfile`, installiert automatisch Node 22, `ffmpeg` und `go2rtc`) — alternativ funktioniert auch Node 22 mit automatischem `go2rtc`-Download beim Start.
3. Unter **Environment → Environment Variables** setzen:
   - `SMEE_URL` = dein Monitor-Link aus dem Küchenmonitor (`https://smee.io/herd-...`)
   - `PUBLIC_BASE_URL` = `https://herd-tuya-bridge-1.onrender.com` (optional, Render setzt `RENDER_EXTERNAL_URL` auch selbst)
   - `TUYA_ACCESS_ID` = Access ID aus deinem Tuya IoT Cloud-Projekt (für sofortiges Klingel-Aufwachen über OpenMQ)
   - `TUYA_ACCESS_SECRET` = Access Secret aus deinem Tuya IoT Cloud-Projekt
   - `TUYA_DEVICE_ID` = Geräte-ID der Kamera (z. B. `bf193ece6df3685313kezd`)
   - `TUYA_APP_EMAIL` = E-Mail-Adresse deines **Tuya Smart** App-Kontos
   - `TUYA_APP_PASSWORD` = Passwort deines **Tuya Smart** App-Kontos
   - `TUYA_APP_HOST` = `protect-eu.ismartlife.me`
   - `TUYA_APP_UID` = *(Optionaler Cloud-API-Fallback)* UID aus Tuya IoT Platform → **Devices → Link Tuya App Account**, falls `tuya://protect-eu.ismartlife.me` mit `mqtt: disconnect` abbricht (benötigt in Tuya IoT Cloud das kostenlose Trial *IoT Video Live Stream*)
   - `GO2RTC_RESOLUTION` = `sd` (stabiler bei Akku-Klingeln; `hd` ebenfalls möglich)

## 2. Im Küchenmonitor verbinden

1. Im Küchenmonitor (iPhone-Ansicht → **Verbindung → Haustür · Klingel & go2rtc**) die Bridge-URL `https://herd-tuya-bridge-1.onrender.com` speichern.
2. Auf **Brücke prüfen** klicken: Es sollte `TuyaOpenMQ verbunden · go2rtc aktiv` erscheinen.
3. Mit **Kamera live öffnen** oder **Klingel testen** kannst du den Live-Stream sofort auf Monitor und Fire TV Stick prüfen.
