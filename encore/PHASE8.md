# Phase 8 verification — 2026-11-07

## Delivered preparation (not a native release)

- Capacitor dependencies/configuration with centralized Encore name, `com.energycirclefirm.encore`, hosted HTTPS `/app`, exact navigation hostname and local failure shell.
- Curtain Call PNG icons, splash source, manifest-only PWA and supported-browser install control. No app-shell service worker/cache.
- Browser/SSR-safe native camera/photo adapter on artist photos and private documents, existing compression/storage workflows, native share for profiles/invites, refresh haptics/status bar and safe deep-link adapter.
- Account-owned `mobile_devices` and `account_closures`, quotas/input bounds, device registration/revocation and pending native push controls. No push sender/event dispatcher was activated.
- Password-reconfirmed self-serve account anonymization, auth tombstone/ban, optional metadata removal, private onboarding-object cleanup, audited completion and old-session denial. Legal booking/contract/signature/dispute evidence is preserved; not a claim of complete erasure.
- Closed-account restrictive RLS on public application tables/storage, and active-identity checks in private role/participant/message helpers and legal mutation gate.
- Native Artist Pro price/interest controls suppressed; plain “Manage on encore web” without an external purchase link. Existing Stripe placeholders preserved.
- Shared safe areas, touch/input sizing, system brand dark mode and no-connection/reconnect screen; camera/messaging/payment policies were not weakened.
- MOBILE.md external build/testing/owner-account instructions; STORE.md draft copy, privacy inventory, reviewer plan and shot lists. Association files deny all until real Apple Team ID/release Android fingerprint; draft native privacy plist is not submission-ready.

## Verified

- Four isolated temporary accounts: client, artist, ops and outsider. Real UI account deletion reached the public receipt; auth/storage completion recorded. An initial receipt check exposed numeric query parsing; fixed and receipt read back correctly.
- After deletion: stale client JWT returned no profiles/bookings; private-message helper now checks active identity; removed roles/wishlist; profile anonymized; original test booking and contract still existed. Outsider could not call privileged closure.
- Device registrations: owner inserts/reads/removes; outsider reads none, cannot register as owner or revoke the owner’s registration. The first diagnostic failures were test argument errors, corrected before successful assertions.
- Actual client/artist/ops account/profile phone pages loaded. Canvas iframe still rendered with no page errors.
- 18 automated WCAG A/AA phone/tablet checks across artist/ops account, plans and notifications in light/dark mode: final zero violations and zero overflow. Fixed missing destructive-foreground token mapping. Not a full manual VoiceOver/TalkBack/native audit.
- Manifest/association files returned 200 in local preview; association JSON structure valid. Apple file’s JSON content type at published hosting remains a deployment check.
- Offline screen appeared on lost connectivity and disappeared on reconnect.
- Three real artist-account screenshot crops at requested pixel dimensions saved under `native-handoff/screenshots`. They visibly show the **web layout**, not a native phone build, and are expressly not store-ready screenshots.
- Full suite: 93 tests passed. Code linter: zero errors, 13 existing warnings. Latest preview build OK. Basic security scan: no issues. Database linter: one pre-existing public-extension warning, not altered.
- Deep scan completed at 2026-11-07 21:56 UTC: six warnings, no critical findings reported. Two public AI functions allow signed-out requests that consume owner credits; artist/Journal signed media URLs remain usable for two hours after withdrawal; two archived message handlers accept cross-origin theme/presentation changes. These remain unresolved; no findings were suppressed. No disabled deep-scan checks were reported. This is not a blanket security guarantee or native-release verification.

## Cleanup

### Security remediation — 2026-11-07

Both canvas generation functions now require verified sign-in and existing account AI quotas before provider calls. Public uploaded artist and Journal media no longer expose signed tokens: a same-origin, no-store route rechecks current attachment/publication with anonymous RLS before and after reading an image. Withdrawal denies the next request; already-delivered image bytes cannot be recalled. The two archived presentation/theme listeners and related map listener now verify exact origin and expected source window without styling changes. Existing buckets have a 5 MiB object limit. There are zero uploaded objects in the affected buckets, so no old signed-token objects need rotation.

Eight new auth/quota/media-access tests passed; signed-out canvas draft/checklist flows visibly require sign-in, missing/private-bucket image requests return 404/no-store, canvas remains rendered without page errors. Basic backend scan reported no issues. Six persisted deep findings were marked fixed after changes; that is not a new deep scan. No deep-scan trigger is registered in this session or its CLI, so an independent fresh deep analysis remains unverified.

Gary confirms external native builds, push delivery, biometrics and store submission do not block subsequent in-Lovable phases. Phase 8 in-Lovable preparation is complete; the release limitations below remain explicit.

All four temporary accounts and their device/closure/consent/notification/wishlist/audit fixtures removed; test booking/contract removed; temporary listing ownership restored. Final counts: **112 artists, 226 packages, zero profiles, devices, closures, bookings or contracts**. No approved pricing changes: **12% client, 6% artist, 50% deposit**. Attorney, tax, travel and founding rate remain null.

## Open release blockers

Native iOS/Android project generation, signed builds, TestFlight/Play testing and store submission require external tooling. APNs/FCM connection/token model, server event dispatch/delivery and tap routing remain unimplemented until owner/native setup. Optional secure biometrics and native pull-to-refresh/keyboard/Dynamic Type verification remain external work, not working features. Direct native calendar editor is not implemented; authenticated `.ics` export awaits device import testing. Wallets depend on Stripe.

Apple Team ID, Play release signing fingerprint, owned final domain/support contact, SDK-audited privacy manifest and owner-approved privacy/data-retention declarations are pending. Deletion retains identifying legal/communication/application evidence and an auth tombstone; counsel must approve category/purpose/duration and follow-up purge/support process. Partial auth/storage cleanup requires an ops recovery procedure. Current legal drafts and unset signing terms prevent launch-ready signing. Hosted `server.url` release suitability and native bridge injection need actual device validation; no Apple guideline 4.2 acceptance is claimed.
