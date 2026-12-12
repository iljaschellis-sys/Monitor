FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    ffmpeg \
  && rm -rf /var/lib/apt/lists/*

ARG TARGETARCH
RUN set -eux; \
  case "${TARGETARCH:-amd64}" in \
    amd64) GO2RTC_ARCH="amd64" ;; \
    arm64) GO2RTC_ARCH="arm64" ;; \
    *) echo "Unsupported arch: ${TARGETARCH}" && exit 1 ;; \
  esac; \
  curl -fsSL "https://github.com/AlexxIT/go2rtc/releases/latest/download/go2rtc_linux_${GO2RTC_ARCH}" -o /usr/local/bin/go2rtc; \
  chmod +x /usr/local/bin/go2rtc

WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY tuya-bridge.mjs ./

ENV NODE_ENV=production
ENV PORT=10000
EXPOSE 10000

CMD ["node", "tuya-bridge.mjs"]
