# Phase 4 part A — Stripe/domain-independent work

## Implemented

- Account-scoped, paginated notification center with exact unread counts, explicit individual/all read actions and realtime refresh. Preferences independently control in-app and email categories: bookings/gigs/bids/changes, contracts/signatures, disputes, reviews, messages and payments. Source triggers fan out operational events to client, artist and ops; private messages reach thread members only, never unrelated ops. Stable source event keys avoid duplicate alerts; legacy duplicate inserts are suppressed.
- Prepared React Email templates for requests, quotes, acceptance, attorney-ready/sign-ready/signed contracts, deposit, balance, receipts, payouts, message digest, reviews and disputes. Existing event notifications render branded unsent previews. No sender, send call, email queue, cron or suppression table exists. Notification diagnostics record deferred-domain vs disabled-preference; past events are not replayed. Email registration and actual event-specific delivery remain the domain-enabled follow-up, not claimed as active. Payment email templates have no payment events yet.
- Public SSR Encore Journal index/articles; protected rich-text editorial desk; ops-granted editorial authors separate from marketplace roles; own-draft read/edit and ops access; audited publication/editor grants. Scheduled articles become publicly readable only when their timestamp is reached, through database read policy (no publication cron needed). Unpublishing hides them again. Compressed private WebP covers are readable publicly only while attached to a public article and resolved to expiring browser-origin signed URLs.
- Six clearly labeled DRAFT-only outlines: neighborhood, wedding, corporate, second line, Mardi Gras season, real-catalog artist spotlight. Example rows cannot publish; authors create reviewed articles from outlines. No factual guide text or fabricated events were published.
- Published-only home Journal module, real artist profile links, Article JSON-LD, canonical/OG metadata and paginated sitemap with failure-safe behavior. Bundled generated Journal cover is available as a branded share visual; uploaded article covers supply article image tags. Signed cover URLs expire; stable public share-image hosting remains future hardening.
- Booking deposit-at-signing/balance-before-event steps, disabled artist payout setup and empty ops ledger: “Payments activate when Stripe is connected.” No Stripe dependencies, API calls, payment handlers or invented schedules/rates.
- Scoped short page fade/entry transitions respecting reduced motion, image dimensions/lazy loading/decoding/high-priority home cover, local web-vitals instrumentation. Canvas and sixteen archives untouched.

## Verified 2026-10-30

- Five confirmed isolated accounts: client, artist, ops, attorney and ops-granted editorial author.
- Real caller-validated request/quote/gig/bid/change and message mutations emitted correct notification rows; contract ready/change/approval, dispute open/resolved, review, signature and accepted-state triggers tested on isolated fixtures. Actual financial acceptance still blocked with production pricing pending. No Stripe financial flow represented as tested.
- Notification own-read/write, forged inserts, foreign preference writes, malformed settings, ops-only author grants, private draft denial, cross-editor writes and example-publication denial checked through Data API with real account tokens.
- Journal own draft → uploaded/compressed cover → save → anonymous denial → publish → anonymous article/cover → home module → sitemap verified through UI. Editor scheduled visibility/unpublishing tested against read policies. No fictitious facts persisted.
- Mark-all read, preference changes/readback after reload, individual read, unsent branded email preview and a new artist message appearing without reload verified. Email not sent; intentionally deferred.
- Journal image foreign-prefix writes denied; draft images unreadable to unrelated client/artist/attorney/anonymous; owner editor read allowed; public attached cover read allowed.
- Eight authenticated views at 390px/1280px across client/artist/ops/editor: zero axe WCAG A/AA/2.1AA violations, zero horizontal overflow and visible keyboard focus. Booking steps, artist earnings setup and ops ledger verified on phone.
- Four local public page samples (home, artists, Journal, article): LCP 520–1208 ms, CLS 0–0.001, observed INP 16–48 ms; visible images loaded. These are sandbox/dev measurements, not published-device field Core Web Vitals or a production guarantee.
- Security linter: zero findings. Full tests: 48 passed in 8 files. Latest preview checks: build OK.
- Cleanup removed five auth users, test articles/covers, bookings, gigs/bids and conversations, contracts/versions/signatures, disputes, reviews, preferences, notifications and test audits; original artist ownership restored. Catalog stays 112 artists/226 packages. Only six intentional private draft examples remain.

## Follow-up prerequisites

Owner enables Lovable-managed Stripe test mode and verifies sender domain. Then register prepared emails with managed sending and implement real payment/Connect/ledger/refund/webhook flows. Sending must stay one expected recipient/event with preferences and idempotency, no bulk replay or project email queue. Production field performance and published platform signature-IP provenance remain deployment checks.
