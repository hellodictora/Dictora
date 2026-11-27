# Phase 3 verification report

Phase 3 implementation and editor-preview verification are complete. Deployment provenance and real-mailbox delivery limitations are stated below.

## Verified on 2026-10-30

- Signed-out `/app`, artist search, profiles and collection pages render; private bookings redirect to sign-in. The canvas at `/` remains accessible and archived designs were not edited.
- Raw artist HTML contains the artist-specific title, description, Open Graph metadata and JSON-LD with package offers. Sitemap returns 119 URLs, including all 112 artists and four collection URLs, excluding private workspaces. robots.txt includes the public sitemap.
- Isolated artist submitted a listing claim; ops approved it through the UI. Ownership changed only after approval.
- Isolated client requested a booking, artist quoted, client accepted, and a versioned contract was created automatically. Ops assigned an attorney; that attorney approved; client and artist entered names and checked electronic-signature consent. The booking reached `signed` and both signatures read back through the UI.
- Test-only artist rate of $1,200 and attorney deduction of $75 produced $1,125 artist payout while preserving the $1,200 client total. These are test amounts, not Encore policy.
- NVIDIA generated and saved an attorney brief through the assigned review page. Brief generation is currently manual.
- Client opened a dispute, ops resolved it, and the client read the resolution back.
- Anonymous ownership-column access was denied. Outsider and anonymous reads across twelve private data paths returned no records or access denial. Forged ownership approval, pricing changes, contract approvals, signatures and foreign disputes failed; direct contract tampering changed no record.
- Database security linter: zero issues. All 33 project tests passed. Latest checked preview build: OK.
- Public home, search, artist profile and collection page fit a 390px viewport without document overflow; screenshots reviewed for signed contracts, dispute resolution and phone browsing.
- Removed five isolated accounts and associated claims, bookings, contract versions/signatures, disputes, messages, notifications and audit entries. Restored listing ownership and original unset pricing/template state. Final database: 112 artists, 226 packages, zero test profiles/bookings/contracts/pricing rows.

## Added storage and database structures

Private buckets: `encore-artist-media` and `encore-private-documents`. Workspace policy refused a public bucket; approved media has a narrowly scoped public storage read policy instead. The complete uploaded-photo lifecycle still requires verification.

New application tables: artist_applications, listing_claims, artist_documents, availability_rules, pricing_policy, contract_templates, contract_signatures, disputes, dispute_evidence, content_flags, artist_metrics. Existing artists, contracts, contract_versions, reviews and messages gained additive fields. All new application tables have explicit grants and RLS.

Migrations 0005–0008 establish Phase 3 tables, operations, contract creation, approval/signatures, replacement bookings, analytics helpers and a contract-template selection fix.

## Main source additions

- Public catalog functions/client/query definitions, public browsing context/shell and sign-in action controls.
- Phase 3 validation, server functions and account-scoped workspace queries.
- Artist, ops, contract, dispute and flag workspaces; browser image compression.
- Public `/app` catalog routes and collection pages, protected artist/ops/contracts/disputes routes, sitemap helper and handler, robots.txt and Phase 3 business-rule tests.
- Existing app shell, gallery, hearts, booking card/timeline, messages, authentication, routing tests and architecture documentation were extended. Archived HTML and media files were not edited.

## Completion verification on 2026-10-30

- Used five isolated real accounts: client, two artists, ops and attorney; kept production email confirmation settings intact. Confirmed only these fixtures administratively, then signed them in normally.
- Saved empty artist-name/package drafts and restored after reload; saved wizard step. Compressed a 2200×1600 image to 1600×1164, uploaded private ID/insurance documents, ops opened both and approved the application. Anonymous draft-photo reads failed; published photo signed delivery loaded with its real dimensions. Draft photo/document removal persisted. Failed attachments clean up unreferenced uploads.
- Fixed private-bucket public URL failure: approved catalog photos now receive expiring signed URLs through existing owner/public storage policies, on the browser-facing storage origin. Archived media remains unchanged.
- Recurring Mondays saved; explicit blocked date saved. Search uses Chicago local date boundaries, not UTC slices. Acceptance reserves actual package duration plus buffer under an artist lock. Reserved calendar/buffer changes denied; two simultaneous overlapping acceptances produced exactly one success. Cancellation released reservations.
- Attorney redline created version 2; client signed; ops refresh created version 3 preserving historical signature; stale version-2 signing failed; attorney approved v3 and both parties signed. A second booking verified the final service-only atomic signature operation through the UI. Direct RPC provenance forgery denied. Localhost has no trusted platform IP: unavailable is stored, not an invented address.
- Real ops bid message reached participant thread, replacement invitation preserved fresh bidding/client consent, and gig cancellation resolved outstanding bid states. Client dispute evidence uploaded; ops opened signed evidence and resolved dispute; inspection/actions recorded in audit log.
- Configured policy overrode forged fee/tax/travel quote input. Test-only $1,200 artist + $145 Encore + $68.25 tax + $20 travel = $1,433.25 client total; attorney $75 reduced artist payout to $1,125 only. Matching estimate test includes a $358.31 deposit. No amounts are production defaults; removed test policy/template. Unknown/unparseable travel stays pending. Simple travel rules supported: included/no charge, or explicitly configured flat amount; bespoke rule text remains pending rather than invented.
- Client wishlist save appeared as aggregate Saves = 1 in artist analytics, without exposing client identity. Owner counts and outsider rejection checked.
- Automatic NVIDIA attorney draft succeeded after UI acceptance while contract immediately read back. A durable per-contract lease deduplicates generation; failure state is saved without rolling back acceptance. Counsel retains manual retry. Work starts as a separate authenticated call following successful acceptance, not a scheduled worker.
- Throttled view helper accepted first visitor/artist hit and rejected immediate duplicate; old anonymously writable view RPC revoked. Only valid trusted platform IP headers enable anonymous tracking; localhost without that header deliberately does not count.
- Direct financial, ownership, policy, contract, document and signature writes rejected for each of the five test accounts; foreign-prefix storage writes denied for every role, including ops. Private ID/insurance reads rejected for unrelated artist, attorney and client; dispute evidence is readable only through participant/ops row access.
- Audited 30 private-workspace views with axe WCAG 2 A/AA and 2.1 AA rules: zero findings; 390px phone checks had zero document overflow, and Tab produced visible focus. Checked desktop and reviewed phone screenshots. Public approved photo rendered correctly. Automated checks do not guarantee every assistive-technology scenario.
- Sitemap collector tests cover full pagination and a later-page failure that rejects the complete result (handler returns 503/no-store, never partial XML). Live sitemap returned 120 URLs with test artist; cleanup returns original 119.
- All 42 tests passed across seven files; database security linter zero issues; latest preview build OK.
- Removed five test accounts, all uploaded test objects, applications/documents, claims, bookings/contracts/versions/signatures, disputes/evidence, gigs/bids, threads/messages/members, notifications/audit entries, saves and view counters. Restored existing artist ownership and removed test policy/template. Final catalog: 112 artists, 226 packages.

## Deployment and earlier-phase limitations

- No publish action was requested or performed. Trusted platform-header injection is not testable on localhost; the deployed IP boundary still needs verification after publication. Missing header records unavailable, and no forwarded/client-supplied value is accepted as a substitute.
- Real-mailbox confirmation and magic-link delivery remain the Phase 1 blocker requiring a deliverable test mailbox. They were not represented as verified.
- Financial policy values remain owner-supplied; production screens show pending until configured. Payments, payouts and refunds remain Phase 4 placeholders.

## Completion additions

Additive migrations 0009–0011; pricing/date helpers, signature-provenance helper, approved-media resolver, leased NVIDIA attorney helper, sitemap pagination collector and nine new business-rule tests. Extended artist, booking, gig, ops and dispute workspaces plus authenticated actions and documentation. No archived design files changed.
