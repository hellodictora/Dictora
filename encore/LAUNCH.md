# Encore owner launch checklist

**Do not launch paid bookings yet. Phase 5 is not complete.** Stripe and app-email sending remain off.

## Before publishing

- [ ] Create the owner account with an email you control and confirm it. Temporary verification accounts were removed. Ask for that specific account to be promoted to ops through the audited owner-bootstrap procedure; self-signup never grants ops. After an ops account exists, use its account-management tools to grant other roles. The first ops promotion still needs an authorized maintenance operation.
- [ ] Set and confirm the pricing policy in Operations: Encore percentage/flat fee, tax, deposit percentage, attorney fee, travel rules and attorney-approved contract terms. Missing values must remain pending. Attorney fees reduce artist payout, not the client total; VIP never changes prices.
- [ ] Enable Lovable-managed Stripe in **test mode**. Complete checkout, Connect payouts, scheduled balances, audited refunds, receipts and verified/idempotent webhook implementation and tests before considering live payments.
- [ ] Only after test-card deposit → balance → completed → payout and dispute/refund verification, supply live Stripe configuration through secure integration settings. Never paste keys into chat.
- [ ] Verify the owned email sender domain and register the prepared event templates. Test delivery, preferences and message digests. Do not replay deferred notifications.
- [ ] Connect a custom domain in project settings. Update canonical article/artist URLs and sitemap origin to that domain; these currently use the existing published address.
- [ ] Get attorney sign-off on all five legal drafts and contract terms. Replace placeholders, agree an effective version, and increment the stored document versions before launch. Append-only acknowledgment records now exist; current draft acknowledgments are not legal sign-off.
- [x] Approved database-backed limits implemented and boundary-tested. See PHASE5.md for direct Auth, transaction rollback and edge-traffic limitations.
- [ ] Complete fresh client/artist/ops/attorney walkthroughs using owner-controlled test mailboxes on phone and desktop. Admin-confirmed fixtures verified both signed booking/dispute journeys; real email delivery and completed-event review/payment journeys remain unverified.
- [ ] Complete private-screen WCAG 2.2 AA, keyboard and screen-reader review with those accounts. Public automated checks are not a complete accessibility certification.
- [ ] Review all six private Journal examples; verify facts, imagery and real artist links before publishing. Obtain stable share-cover URLs; signed cover links expire.
- [ ] Establish production performance measurements and enforce budgets on home/search/artist/Journal: LCP ≤2.5s, INP ≤200ms, CLS ≤0.1, images ≤250KB and initial compressed JavaScript ≤250KB. Local Vite timings do not establish production compliance.
- [x] Authored code formatted; lint has zero errors, with existing fast-refresh warnings.
- [ ] Review security scan findings after all changes. Explicit evidence access and intentional public pricing reads require runtime role tests. Nonce-based app script CSP is implemented; verify final-domain compatibility and all sixteen archive designs after deploy.
- [ ] Confirm production error capture, alert ownership and privacy-safe retention. Current app boundaries use sanitized reporting; no external alerting service is configured.
- [ ] Publish only when the checklist is approved; this hardening pass did not publish.

## Immediately after deployment

- [ ] Confirm trusted `cf-connecting-ip` is injected and cannot be spoofed through the public ingress. Never substitute forwarded/browser IPs as proof. Localhost cannot verify platform provenance.
- [ ] Check headers, signed storage, magic links, password resets, every role and payment webhooks on the final domain.
- [ ] Verify Google Search Console ownership and submit `https://YOUR-APPROVED-DOMAIN/sitemap.xml`. Confirm private/legal-draft/example content remains excluded.

## Backups and recovery

- Lovable Cloud automatically takes one database backup daily, retaining up to roughly 14 days. These snapshots contain schema and data, not storage files; arbitrary point-in-time recovery is unavailable.
- Open **More → Database → Manage → Backups** and record the newest UTC snapshot timestamp. No backup inventory or successful restore was verified in this pass.
- Before restoring, export the current state: **More → Database → Manage → Settings → Export project data → Export data → Database → Export → Start export**. Download from the emailed link or **More → Storage**. The export includes accounts/password hashes, but not storage objects, secrets, functions or sign-in provider configuration.
- Export limits: database up to 15 GB, export up to 5 GB, once every 24 hours; the backend must be running. Download storage files separately from **More → Storage**.
- Restore only after confirming the intended environment and snapshot. **Restore to this backup** permanently rolls back this same project's schema and data; changes after the snapshot are lost and the database is unavailable for a few minutes. It is not a reversible or per-table operation.
- For an isolated recovery rehearsal, restore the export into a separate backend project you own, restore storage separately, reconfigure sign-in providers and secrets, then test sign-in, roles, private uploads, bookings and signatures. Never run a rehearsal restore against live data.
- After an in-place restore, test the app against restored schema and repair mismatches with new additive migrations. Record who can restore, pause bookings, rotate secrets and communicate incidents. Keep app-release rollback separate from database recovery.

See PHASE5.md for verified results and remaining gaps. Stripe and email activation remain unchanged and owner-pending.
