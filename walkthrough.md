# Security Summary

**Reviewed Files**: 24
**Issues Resolved**: 5 (4 Fixed in Code, 1 Needs Follow-Up)

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Predictable Live-Sync Channel | `src/lib/use-herd.ts` | 95 | Local/static deployments (e.g., Firebase Hosting) defaulted to the predictable channel `https://smee.io/herd-herd0001`, allowing anyone reading the public repository to view pushed events/links or send updates to listeners. | High | Fixed | Replaced the deterministic fallback with a 96-bit cryptographically random channel (`createRandomSmeeUrl`), persisted it in local storage, enforced strict channel URL validation, and added a 1-click rotation banner in `src/components/remote-view.tsx` for legacy short links. |
| Cross-Origin Request Validation | `src/lib/auth/isolation.server.ts` | 22 | `assertSameSiteRequest()` checked `Sec-Fetch-Site: cross-site` but did not verify the `Origin` header against `Host` / `X-Forwarded-Host` when `Sec-Fetch-Site` was absent. | Medium | Fixed | Added `Origin` host matching against `X-Forwarded-Host` / `Host` while rejecting malformed origins. |
| Fire TV WebView URL & Attribute Validation | `scripts/apk-monitor.html` | 815, 1006, 1193, 1256 | Incoming calendar, Solix, photo, APK URLs, and layout names from remote payloads were not consistently filtered against unsafe schemes (`file:`, `javascript:`, loopback/metadata hosts) or unexpected layout attributes. | Medium | Fixed | Added `isSafeFeedEndpoint`, hardened `safeBgUrl` (blocking embedded credentials and SVG scripts/event handlers), restricted `gridView.dataset.layout` to the 12 known layouts, restricted `apkUrl` to the repository release prefix, and validated the Smee `FEED` format. Rebuilt `apk/herd-monitor.apk` and `src/lib/herd-apk.ts`. |
| Vulnerable Auth Dependency | `package.json`, `src/lib/auth/client.ts` | 54 | `better-auth@1.6.35` carried known high/critical advisories in dependency audits. | High | Fixed | Upgraded `better-auth` to `1.7.29`, updated `src/lib/auth/client.ts` for API compatibility, and resynchronized `package-lock.json` (`0` vulnerabilities in production audit). |
| Public Default Solix Endpoint | `src/lib/board-types.ts`, `scripts/apk-monitor.html` | 32, 695 | Because the GitHub repository and its APK release are public, the hardcoded default `DEFAULT_SOLIX_URL` (`https://solix-live.onrender.com/`) is publicly readable. | Medium | Needs Follow-Up | Kept functional per household configuration; documented for the owner to protect the Render endpoint with authentication/token or switch the GitHub repository to private if live wattage should stay private. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Outbound Fetch & Internal Network Protection | `src/lib/url-safety.server.ts` | Validates protocols (`http`/`https`), blocks private/loopback/link-local/metadata IPs, verifies resolved DNS addresses before connecting and on every manual redirect hop, and enforces response byte limits and timeouts. |
| Database Queries | `src/lib/board.functions.ts`, `src/lib/board.server.ts` | All PostgreSQL / PGlite queries use parameterized `$1`, `$2` bindings with strict `zod` schema validation on inputs. |
| Safe Rendering & HTML Escaping | `src/components/monitor-view.tsx`, `scripts/apk-monitor.html` | React UI renders untrusted strings safely as text; the APK monitor escapes all dynamic fields (`title`, `city`, weather/Solix errors) through `esc()` before DOM insertion. |
| Secrets & CI/CD Boundaries | `.github/workflows/firebase-hosting.yml`, `.env.example` | No API keys, Firebase service account keys, or iCloud links are committed; deployment credentials are read from GitHub Secrets (`FIREBASE_SERVICE_ACCOUNT`, `GITHUB_TOKEN`) and only triggered on pushes to `main`. |
| Cross-Window Messages | `src/lib/preview-host-bridge.ts` | Enforces `event.source === window.parent` and restricts navigation paths to relative `/...` paths (rejecting `//...` protocol-relative redirects). |

---

## PoC Verification

### 1. Predictable Default Smee Channel Replaced With Random Token
#### Summary
| Field | Value |
|---|---|
| Issue Type | Predictable Channel Identifier |
| Impact | High |
| Affected File | `src/lib/use-herd.ts:76-100` |
| Test Scenario | Initializing a fresh board snapshot in static/local hosting mode without an existing `localStorage` entry. |

#### How It Was Fixed
`makeDefaultSnap()` now calls `createRandomSmeeUrl()` backed by `crypto.getRandomValues(new Uint8Array(12))` and persists the snapshot immediately in `readLocalSnap()`, while `isSafeSmeeUrl()` restricts relay endpoints to valid `https://smee.io/<id>` channels.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Static hosting has no `/_serverFn`, so `useHerd` falls back to `readLocalSnap()`. | Enters local initialization |
| 2 | `makeDefaultSnap()` invokes `createRandomSmeeUrl()` (`src/lib/use-herd.ts:76`), generating 96 bits of randomness (`https://smee.io/herd-<24-hex>`). | Unpredictable channel created |
| 3 | `readLocalSnap()` persists the generated channel via `writeLocalSnap()` (`src/lib/use-herd.ts:173`). | **Handled Safely** |

---

### 2. Cross-Origin Request Guard Hardened
#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-Origin Request Enforcement |
| Impact | Medium |
| Affected File | `src/lib/auth/isolation.server.ts:10-39` |
| Test Scenario | Sending a `POST` request to a server function with `Origin: https://attacker.example` against `Host: monitor-fire-tv.example` without `Sec-Fetch-Site`. |

#### How It Was Fixed
`assertSameSiteRequest()` now inspects both `Sec-Fetch-Site` and `Origin`, comparing `new URL(origin).host` against `X-Forwarded-Host` / `Host`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Mutation handler (`saveBoardPatch` / `createBoardEvent` / `deleteBoardEvent`) calls `assertSameSiteRequest()`. | Enters guard |
| 2 | `Origin` (`attacker.example`) is parsed and compared to `expectedHost` (`monitor-fire-tv.example`) at `src/lib/auth/isolation.server.ts:34`. | Mismatch detected |
| 3 | Throws `CrossSiteRequestError("Cross-origin requests are not allowed")`. | **Handled Safely** |

---

### 3. Unsafe Feed Endpoints, SVG Script Injection, and Untrusted APK URLs Blocked in Fire TV WebView
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe URL & DOM/Bridge Input Handling |
| Impact | Medium |
| Affected File | `scripts/apk-monitor.html:815, 1006, 1193, 1256` |
| Test Scenario | Passing `file:///etc/passwd`, `http://169.254.169.254/latest/meta-data/`, `data:image/svg+xml;utf8,%3Csvg%20onload%3Dalert(1)%3E`, `<img src=x onerror=alert(1)>`, and `https://evil.example/malware.apk` into `apply()` in the APK monitor script. |

#### How It Was Fixed
`isSafeFeedEndpoint()` rejects non-HTTP(S) schemes, embedded credentials, and loopback/metadata hosts; `safeBgUrl()` rejects credentials and script/event-handler attributes in SVG data URIs; `apply()` enforces an allowlist on layouts and the APK release host prefix; and `esc()` escapes all rendered event text.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Malicious payload enters `apply()` (`scripts/apk-monitor.html:1144`). | Input parsed as JSON |
| 2 | `normalizeIcsUrl` / `normalizeSolixUrl` reject `file://` and `169.254.169.254`, returning `""`; `safeBgUrl` rejects SVG `onload=`; `apkUrl` regex blocks `evil.example`; `esc()` encodes `<img ...>` in `renderAgendaHtml`. | Unsafe values stripped or escaped |
| 3 | Verified via Node VM test (`SECURITY_POC_ALL_OK`) and rebuilt into `apk/herd-monitor.apk`. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Unsafe URLs, cross-origin mutations, predictable relay channels, and vulnerable package versions are blocked or remediated across both web and Fire TV APK targets.
