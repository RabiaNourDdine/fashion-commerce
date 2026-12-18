# Google Play Release Guide

> **Status:** Preparation notes · **Finalized in:** Phase 6–8 · Detailed design: [PHASE_0_DISCOVERY_REPORT.md](PHASE_0_DISCOVERY_REPORT.md)

## Before the first upload (owner actions)

1. Create the Google Play developer account (individual or organization; organizations need a D-U-N-S number) — Q28. Start early: verification and, for new personal accounts, a mandatory closed-testing period apply (verify current rules).
2. Choose the **final application ID** (e.g. `dz.<brand>.app`). It cannot change after the first upload; the current `com.fashioncommerce.placeholder` must be replaced.
3. Prepare: privacy policy URL, account-deletion web URL, data-safety answers, content rating, store listing in Arabic/English, icons and screenshots.

## Signing

Use Play App Signing. Generate an upload keystore on the owner's machine; keep it and its passwords **out of git** (`*.jks`, `keystore.properties` are ignored); CI receives it as an encrypted secret.

## Build

```bash
pnpm --filter @fc/mobile build && pnpm --filter @fc/mobile cap:sync
cd apps/mobile/android && ./gradlew bundleRelease   # AAB for Play
```

Release builds are produced only after the Phase 6 test gate.

## Versioning

`versionCode` increments on every upload; `versionName` follows semantic versioning. Minimum supported version is enforced through the backend `app_versions` table.
