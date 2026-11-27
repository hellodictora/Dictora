# Encore scale targets

## Delivered foundations

Latest continuation: marketplace, profit, artist/ops and editorial list reads plus private iCal export now use deterministic ordered 100-row collection with later-page failure rejection. This removes silent row-cap truncation on those paths, but is not cursor-based UI or a bounded-payload scale solution. Message history still caps at 2,000; integration worker fairness/pagination and other capped lists remain open.

Additive indexes cover published neighborhood/category/name search, message thread/time, client booking creation and unread notifications. Map requests no longer use heavy-use public OSM tiles; no-key map renders a list. Public uploaded images use no-store, publication-checked delivery for immediate withdrawal. Do not cache that route, private workspaces, nonce-bearing HTML, server functions or token-bearing responses.

Catalog and Journal page caching must preserve strict nonce/security rules; cache only safe data/immutable assets, not shared HTML. Search/server pagination, inbox cursor pagination, CDN derivative image sizing and comprehensive performance budgets remain open; current indexes are not proof of scalability.

## Load testing

`scripts/load-public.k6.js` is a **staging-only** smoke script. Owner supplies an approved staging origin; no automatic production load test runs. From a workstation with k6: `BASE_URL=https://your-approved-staging-domain APPROVED_STAGING=yes k6 run scripts/load-public.k6.js`. Local verification with localhost:8080, two virtual users/30 seconds: 90 checks passed, zero HTTP failures, p95 770ms. This is local smoke evidence only, not production capacity or Core Web Vitals.

Initial engineering targets (not measured guarantees): under 1% HTTP failures and p95 response under two seconds for the smoke test. Begin with two virtual users/30 seconds. Review rate-limit rejection, CPU/memory, database connections/query latency and resource budget before increasing concurrency. Do not disable quotas to pass a test. Request a separate approved test window before stress testing or testing production.

## Lovable Cloud sizing

Review the current plan/usage in workspace Plans & Credits; database instance size is in More → Database → Manage → Settings. No plan/instance was changed or inferred. Use real observed query latency, storage/egress, connection pressure and backups to choose size; upgrades may cost money and require owner approval. Keep indexes selective, paginate with stable cursors, cap payloads and inspect slow-query diagnostics. Separate public load and authenticated marketplace testing with isolated accounts and cleanup. Recovery and backup obligations remain in LAUNCH.md.
