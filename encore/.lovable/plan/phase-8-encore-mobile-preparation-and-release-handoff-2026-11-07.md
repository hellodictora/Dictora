# Phase 8 — Encore mobile preparation and release handoff

## Scope and limits
Preserve the web app, canvas, sixteen archived designs, catalog and Gary’s approved 12%/6%/50% pricing. Extend shared capabilities for client, artist and ops.

Lovable supports the existing web app, not building or distributing native iOS/Android projects. Prepare the web-side capabilities and an external Capacitor handoff. Native binaries, biometric/device behavior, APNs/FCM delivery, store screenshots and store acceptance must be verified with external native tooling; they will not be represented as complete based on browser checks.

## What to deliver
1. **Mobile foundation:** centralized Encore mobile identity and approved production origin; document the external hosted-URL Capacitor setup, navigation restrictions, packaged no-connection screen, Curtain Call icon/splash assets and alternative static-SPA approach. Keep SSR/server functions on the hosted service.
2. **Shared mobile capabilities:** integrate safe mobile entry points for sharing, camera/photo selection through existing compression/private uploads, confirmed-booking calendar export, haptics/status bar and deep-link routing. Native implementations are an external-build step. Optional biometric unlock must protect local access using native secure storage and never replace authenticated server checks.
3. **Push preparation:** account-scoped device registration/revocation with RLS, input limits and quotas; preference-aware notification delivery boundary with credentials absent by default. No invented credentials or claim of delivery. Use the Firebase connector when configured; document APNs/Firebase owner setup.
4. **Account and purchase compliance:** self-serve deletion with confirmation, server-validated identity, anonymization/audit, session/device revocation and preservation of legal booking/contract history. Counsel must confirm retention obligations. On native platforms hide Artist Pro purchase controls, prices and external purchase links; show “Manage on encore web”. Leave Stripe billing inactive. Inspect currently offered login methods before deciding whether Apple sign-in is required.
5. **Phone and PWA polish:** safe areas, keyboard handling, suitable touch targets, reduced motion, scalable text, brand-compatible dark mode and refresh behavior without changing archives. Add manifest-only PWA support, Curtain Call icons and browser-supported install prompt; do not add an app-shell cache/service worker.
6. **Links and store kit:** generate association-file templates and validation with owner-required Apple Team ID and Android signing fingerprint clearly pending—never fabricate them. Add MOBILE.md build/testing/release steps and STORE.md draft listing copy, privacy/data inventory, native privacy-manifest handoff, reviewer-account plan and screenshot shot lists. Capture real authenticated web screenshots, explicitly distinguished from native store-ready captures.

## Technical approach
- Preserve TanStack Start public SSR and protected workspaces; all new sensitive operations use Zod-validated authenticated server functions and account-scoped queries.
- New public tables receive explicit grants and RLS; privileged deletion validates the caller before loading the admin client. Use existing private-operation and privacy-safe logging conventions.
- Native adapters must be browser/SSR-safe, with no import-time native calls. Store configuration in one shared place; native scaffolding/build commands are documented for execution outside Lovable.
- Association files cannot activate until real team/signing identifiers and a verified owned domain are supplied. Hosted production changes still require publishing.
- Leave payment, sender-domain, legal terms and undecided fees unchanged.

## Verification and completion criteria
- Run targeted rule tests plus the full suite, code linter, database linter and security scan; fix new findings in scope.
- Exercise device-token isolation/revocation and account deletion with temporary accounts, including protection of other users and retained records. Verify phone/tablet views, relevant shared role screens and canvas preservation.
- Validate association-file structure and domain/path allow-lists without claiming operating-system association succeeds before signing credentials exist.
- Remove all fixtures/uploads/accounts, restore any listing ownership and confirm 112 artists, 226 packages and unchanged approved pricing.
- Update roadmap with verified results and named blockers. Native simulator/device tests, signed builds, APNs/FCM delivery, wallets, final privacy disclosures and store submission remain external/owner-dependent checks.