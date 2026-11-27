# Encore mobile — external native build handoff

## Status

This repository prepares the shared web app for native integration. **It is not an App Store or Google Play release.** Lovable does not compile or distribute native apps. Signed binaries, native projects and device tests must be produced outside Lovable. Web viewport tests do not verify native camera, push, biometrics, wallets or store acceptance.

The existing web app, canvas and archives are preserved. Production pricing remains 12% client fee, 6% standard artist fee and 50% deposit. Unknown legal/tax/travel/attorney terms stay pending.

## Identity and hosted architecture

- One configuration: `src/lib/mobile-config.ts` — Encore, `com.energycirclefirm.encore`, production origin and pending association identifiers.
- `capacitor.config.ts`: hosted `/app`, HTTPS only, exact navigation hostname allow-list, no mixed content, packaged `mobile-shell/offline.html` on load failure.
- Never allow arbitrary hosts, preview domains or wildcard navigation in a release. External navigation must use the system browser; do not expose the native bridge to external pages. Revalidate redirects and any user-provided URL on actual devices.
- Public SSR, authenticated server functions, NVIDIA and database operations remain on the hosted production app. Publish changes before expecting them in installed builds.
- Capacitor describes `server.url` primarily for live reload. Its use here is an explicit hosted-SSR handoff, **not a guarantee of production suitability or Apple guideline 4.2 acceptance**. Assess hosted-content updates, local fallback and native value before review. Do not silently ship a website-only wrapper.

## Exact external setup sequence

1. Export/sync this project to GitHub through Lovable. Clone it on the build machine; do not commit keys, signing certificates or test-session files.
2. Install a current Node version supported by Capacitor 8 (Node 22+), Bun, Xcode for iOS and Android Studio/JDK supported by the installed Capacitor version. Run `bun install`.
3. Verify production `/app` is published, accessible over HTTPS and has the expected legal/pricing state. `mobile-shell` is a local failure shell, **not** the SSR app's build output.
4. Outside Lovable run `bunx cap add ios` and `bunx cap add android`. Commit the generated native projects through your normal GitHub workflow. Those projects do not yet exist in this repository.
5. Run `bunx cap sync`. Run this again after changing native plugins/configuration or packaged shell assets. Do not point `webDir` at TanStack’s server output.
6. Use `public/mobile-assets/icon-1024.png` as the source app icon and `splash.png` as the splash source. Generate native AppIcon/adaptive icon/splash catalogs with the current Capacitor Assets tool, then inspect every output in Xcode/Android Studio. Include `native-handoff/PrivacyInfo.xcprivacy` **only after replacing its draft contents with the native SDK/API audit**.
7. `bunx cap open ios`: choose your Apple team, exact bundle ID, automatic/manual signing, supported phone/iPad orientations and capabilities. Add Associated Domains `applinks:<production-host>`, Push Notifications and required background notification modes. Add explanatory camera/photo usage strings; biometric usage strings only when secure unlock is implemented. Camera uses the photo picker/camera, not microphone access.
8. `bunx cap open android`: configure release application ID/signing, HTTPS App Links intent filters for the allowed paths, Android 13+ notification permission, Firebase application registration and manifest permission behavior. Verify Back and keyboard behavior.
9. Add real Apple Team ID and Google Play app-signing SHA-256 fingerprints to the central **public** configuration; run `bun scripts/mobile-associations.ts`, publish and validate both `/.well-known` files with JSON content type and no redirects. Empty current files intentionally activate nothing. Use Play app-signing certificate, not only the upload certificate.
10. Run on real devices and simulators: cold launch, offline launch/reconnect, sign-in/out, all roles, uploads, retained-record deletion, native share, links, status bar, reduced motion, enlarged text, keyboard, rotated/iPad views, foreground/background notifications and account switching. Never accept a viewport screenshot as a native test.
11. Xcode Archive → Distribute → App Store Connect → TestFlight. Android Studio signed Android App Bundle → Play Console internal testing. Complete platform-specific tester requirements, privacy disclosures and reviewer instructions before submission.

### Cloud builds

Codemagic or Capgo may build the **generated native projects** after GitHub export. Configure each service from its current documentation with encrypted signing credentials; run dependency install → `cap sync` → native archive/AAB → internal distribution. iOS still requires an Apple team/provisioning/APNs setup; Android requires a release keystore/Play signing. Do not run live-update deployment without an explicit store-compliant update strategy. No cloud-build connection or signed release was created here.

## Native capability map

| Capability          | Repository preparation                                                                                                               | Remaining native verification                                                                                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Camera/photo picker | `MobileFileInput` on artist photos/private ID/insurance; Capacitor Camera adapter; existing compression and private storage retained | Native permissions, picker return values, orientation/HEIC, cancellation, large photos and attachment cleanup                                                    |
| Share               | Capacitor Share for real artist/invite URLs, Web Share/clipboard fallback                                                            | Native sheets, excluded apps, cancellations                                                                                                                      |
| Haptics/status bar  | Light refresh haptic and brand status bar initialization                                                                             | iOS/Android device styling and safe areas                                                                                                                        |
| Links               | allow-listed URL adapter plus generated deny-all association files until owner identifiers                                           | signed-build entitlements/intent filters, login return destination, cold/warm start                                                                              |
| Calendar            | Authenticated confirmed-booking `.ics` export, venue/title escaped, New Orleans time zone                                            | Device calendar import and explicit user consent. Direct native calendar editor is not implemented                                                               |
| Push                | Native permission/registration/revocation controls; account-owned tokens/preferences and quotas                                      | Sender/event dispatch, APNs/FCM credentials, delivered notifications and tap routing are **not active**                                                          |
| Biometrics          | Explicit pending state; server authentication unchanged                                                                              | Secure native implementation, opt-in, device credential fallback, lock on resume, Keychain/Keystore session storage and sign-out cleanup are **not implemented** |
| Refresh             | Shared refresh control; no offline cache                                                                                             | Pull-to-refresh gesture/scroll arbitration and keyboard-aware native resizing remain device work                                                                 |
| Phone UX            | Safe insets, 44px controls, input zoom avoidance, system dark preference, reduced motion                                             | Native Dynamic Type accessibility scaling, real keyboard/notch/orientation and manual VoiceOver/TalkBack audit                                                   |

The native JavaScript bridge must be initialized by the external hosted-WebView build. Test plugin availability on the hosted origin; adding packages alone does not verify bridge injection.

## Push setup — pending, no credentials invented

`mobile_devices` has account RLS, ownership-derived registration and revocation, separate six-category push consent, bounded tokens/preferences and database quotas. No tokens are returned in settings diagnostics. Existing in-app events/preferences continue normally. No push queue or email queue is added.

Use a workspace Firebase Cloud Messaging connection for server-side sending when the owner is ready. Register both native apps in Firebase; Android receives an FCM token. Capacitor’s default iOS registration returns an **APNs token**, not an FCM token: either implement an APNs sender or configure a native Firebase Messaging bridge to obtain an FCM token. Never send an APNs token to the FCM token endpoint. Upload the APNs key in Firebase for an FCM-based iOS sender. Keep service-account/APNs private values only in secure connector/build settings, never this config or chat.

Pending inputs: Firebase project/app configuration, connection, Apple Team ID/APNs Key ID and APNs key, Android configuration. There is no placeholder secret with an invented value.

Before enabling delivery, wire restricted notification events to a server-only dispatcher, honor both per-device push consent and notification-event preferences, use generic lock-screen text for private messages/contracts, delete stale registrations, implement provider-specific transient retry/idempotency and register notification tap routing. Send no notification history on connection. **This dispatcher and live APNs/FCM delivery remain blocked on native token/sender setup.**

## Unlock and session security

Do not implement biometrics as a localStorage flag or trust a boolean from JavaScript. Use LocalAuthentication/Android BiometricPrompt to release an encrypted Keychain/Keystore session, opt-in per user, device-auth fallback, resume lock, secure logout and loss/reinstall handling. Never collect biometric templates. Preserve server validation of every action. No “working Face ID” claim is made here.

## Payments and login compliance

- Booking services are real-world services. Stripe/Apple Pay/Google Pay remain inactive; native wallets show “Activates when Stripe is connected” when implemented. Existing web placeholders remain unchanged. VIP classification still requires review if digital benefits are added.
- On native platforms Artist Pro interest/purchase controls and plan prices are suppressed; “Manage on encore web” is plain text, **not a purchase link**. Existing server-verified Pro entitlements remain read-only. Decide IAP/Play Billing, product classification, storefront regions and restore/entitlement handling before adding digital sales.
- Currently offered authentication is email/password and magic link. Do not add a social method as part of mobile preparation. If a third-party social sign-in is actually offered later, assess and implement Sign in with Apple under the then-current rules; enabled-but-unoffered provider settings are not evidence of an offered login flow.
- In-app policy links and account deletion appear in shared role account/footer screens.

## Deletion and legal limitations

`/app/account` has password-reconfirmed account anonymization; `/account-deletion` is the public web resource. Closed accounts lose roles, optional notifications/wishlists/device registrations, public listing visibility and sign-in. Restrictive RLS and private-read helpers block old sessions. The auth identity is tombstoned/banned, not physically deleted, to avoid cascade-destroying legal evidence. Closure tracks identity/storage completion and audit, and partial cleanup is not represented as full success.

Bookings/contracts/signatures/disputes and associated communications/application evidence may remain identifying. **This is not complete personal-data erasure.** Counsel must approve the exact retained categories, purpose, durations, support verification and future purging process before store declarations or launch. Outstanding obligations are not cancelled by account closure. Owner support contact remains required; there is no invented phone/email. Recovery of partial cleanup requires an ops process before launch.

## Alternative static-SPA architecture

If hosted remote content proves unsuitable, retain Encore’s existing SSR web app and build a separate static mobile React/TanStack client outside Lovable. Bundle its assets locally; call explicit HTTPS authenticated endpoints on the hosted service. TanStack server functions/SSR output cannot simply be copied into a static bundle. Design same-origin/CORS/CSRF/session boundaries, secure storage, API contracts and offline-data privacy deliberately; do not weaken existing policies or expose NVIDIA/payment credentials. This is a separate architecture project, not an implemented option.

## PWA

Manifest-only home-screen support uses the PWA skill: `/manifest.webmanifest`, Curtain Call icons and platform-supported install prompt. No app-shell service worker or offline cache is registered. Chrome/Edge install prompts vary; unsupported browsers keep normal web access. The no-connection screen is a failure state, **not offline booking access**.

## Owner accounts and release gates

Apple Developer Program/App Store Connect, Google Play Console, Firebase project, APNs key, app-signing ownership, cloud-build account if chosen, owned production domain, verified support contact, counsel-approved legal/retention texts and privacy declarations. Stripe and sender-domain setup remain separate. Never submit with pending association identifiers, dummy reviewer credentials, draft legal documents or unverified native features.
