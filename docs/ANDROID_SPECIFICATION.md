# Android Specification

> **Status:** Toolchain spike passed (debug APK builds) · **Finalized in:** Phase 6 · Detailed design: [PHASE_0_DISCOVERY_REPORT.md](PHASE_0_DISCOVERY_REPORT.md)

## Approach (ADR-03)

React SPA built by Vite and **bundled into the APK** via Capacitor 9. No remote `server.url`. Same API (`/api/v1`), same accounts, same products/prices/stock as the website. Customer screens come from `@fc/storefront-ui`.

## Current configuration

| Item                            | Value                                                                                                                                         |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Application ID                  | `com.fashioncommerce.placeholder` — **TEMPORARY. Becomes permanent at first Play upload; replace with the final brand ID before then (Q28).** |
| App name                        | Maison Placeholder (temporary)                                                                                                                |
| minSdk / compileSdk / targetSdk | 26 / 37 / 37 (Capacitor 9 defaults)                                                                                                           |
| Android Gradle Plugin / Gradle  | 9.4.1 / 9.8.2 (wrapper)                                                                                                                       |
| JDK                             | 21                                                                                                                                            |
| Permissions                     | `INTERNET` only                                                                                                                               |
| Plugins                         | @capacitor/app, @capacitor/splash-screen                                                                                                      |
| WebView                         | mixed content off, debugging off, CSP                                                                                                         |

## Build

```bash
pnpm --filter @fc/mobile build
pnpm --filter @fc/mobile cap:sync
cd apps/mobile/android && ./gradlew assembleDebug
```

The Android Studio project is `apps/mobile/android` (open it directly). Requires Android SDK platform 37 and JDK 21. CI builds the debug APK on every push and uploads it as an artifact.

## Phase 6 backlog

Icons & splash (brand), back-button & navigation behaviour, auth, browsing, cart/checkout, order tracking, offline/network-error states, verified App Links (`assetlinks.json`), forced-update check (`app_versions`), account deletion, release signing (keystore outside git), AAB generation, emulator test matrix.
