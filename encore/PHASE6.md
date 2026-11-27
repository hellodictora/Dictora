# Phase 6 — profit features

## Owner-approved pricing — apply after completion
Gary approved a 12% client service fee, a 6% artist payout deduction and a 50% deposit at signing, with the balance due before the event. VIP never changes client pricing. This is recorded approval, not an applied production policy: Gary specified application after Phase 6 finishes.

At application, write the audit note “approved by owner”. Leave attorney fee, travel rule, sales tax on the fee (accountant pending), Pro reduced fee, instant payout fee and minimum fee null/pending. An unset minimum must not block calculating the explicitly approved 12% fee or be silently saved as zero.

Required verification: a $1,500 artist total produces a $180 client fee, $1,680 provisional client subtotal, $90 artist fee, $1,410 provisional artist payout and $840 provisional deposit. Tax/travel/attorney amounts remain pending, so final payable totals and legal approval must not be implied. Check quotes, estimates, booking card, contract snapshots, earnings and unit economics; preserve prior accepted prices and remove test fixtures. This verification has not been run and no production audit entry has been created yet.

## Implemented
- `/app/events`: persisted event drafts, up to 20 distinct catalog artists/packages, atomic separate booking requests, combined price summary and per-line status. Artist and ops read paths stay scoped. Quotes, contracts, availability and payments continue through existing individual booking flows.
- `/app/profit`: client VIP interest, Artist Pro readiness, accepted company invitations, company history and ops-approved net-30 eligibility; no subscription activation or fabricated invoices.
- Ops can create/review/publish real-catalog bundles and create referral/rental partners. Requested bundle names are suggestions in the form, not fabricated published offerings. Referral codes attach to events; ops reports attribution and configured percentages without issuing payouts.
- Nullable separate client/artist/Pro/instant-payout fees, minimum and processing assumptions; client range 10–12% and artist range 5–8% remain helper text. New policy affects new/refreshed quotes, not accepted prices. Artist earnings uses the new net-payout snapshot.
- Counsel-confirmed legal collection/remittance setting; all legal fees excluded from Encore revenue/client total. No legal remittance runs without payments.
- Database write-time phone/email/payment-handle masking before notifications, safe read RPCs for historical messages, direct raw body reads denied, category-only ops leakage report. Quiet after 48 hours is a signal, never proof.
- Book again creates an editable new event draft from a past client booking. Annual reminders are stored with opt-in and booking preferences checked when due reminders are read; email stays off.
- Encore Protection explanations, insurance partner/price pending, requested rentals, ACH and instant-payout readiness. All Stripe-dependent controls remain inactive.
- Shared authenticated links and canvas toolbar entry points; archived design files unchanged. NVIDIA complementary-artist suggestions remain catalog-backed drafts requiring manual addition.

## Verified on 2026-10-30
- Five confirmed isolated accounts (client, artist, ops, attorney, outsider). Real client UI created a two-artist event and requested both lines, recorded VIP interest and created a company. Four roles loaded event/plan screens on desktop and phone.
- Database checks: two-line atomic submission and retry idempotency, published catalog bundle, outsider event/booking denial, artist reads only its submitted line, unauthorized bundle/role-sensitive writes denied, accepted company invitation isolation and ops-only net-30 approval.
- Direct message insert stored masked contact/payment handles; ops signal read allowed and outsider denied. Subsequent security upgrade denies direct raw message-body reads; participant-safe historical RPC and outsider isolation verified.
- Server-authoritative test quote: $1,200 artist rate, 10% client fee ($120), 5% artist deduction ($60), 5% tax ($66), total $1,386, $75 legal remittance, artist net $1,065. Forged client fee/tax values overwritten. Unconfirmed counsel collection denied. Test policy removed.
- Book again from a cancelled booking produced a draft, not accepted terms/payment.
- 32 stable populated/empty role/view/viewport axe WCAG 2.2 AA checks: zero violations and zero horizontal overflow after fixing keyboard access to the economics table. This is automated coverage, not manual screen-reader certification.
- All sixteen canvas selectors retained the shared links. This check is not a pixel/CSP re-audit of every archived design.
- 71 tests passed. Code lint: zero errors, 13 existing fast-refresh warnings. Latest preview check: build OK. Database linter and basic security scan: zero findings; deep code analysis was not run.
- Removed all five accounts and test rows; restored artist ownership and original unset pricing policy. Final counts: 112 artists, 226 packages, zero profiles, bookings, events and bundles. No verification endpoint/harness added to app code.

## Remaining work and honest limits
- Actual subscriptions, combined payments, invoices, payouts, ACH, insurance fulfillment and partner commissions await Stripe/partner agreements; sender-domain setup still blocks emails. No payment code added.
- New multi-line requests are verified, but this phase did not repeat a complete per-line acceptance→attorney→signature lifecycle on both sizes. Existing contract tests passed; that is not equivalent to the requested full new-flow walkthrough.
- Published bundle data was verified through role-scoped database reads; applying a bundle, contact-masking UI and Book again UI were not separately driven end-to-end after the final messaging change.
- A live NVIDIA complementary-generation request was not run in this phase.
- Artist Pro has readiness/interest and secure Featured eligibility plumbing, not paid activation or newly gated advanced analytics. Existing analytics remain available. No fabricated active subscription entitlements.
- Annual reminders currently deliver in-app when the user opens the profit workspace and a reminder is due, not from a scheduled background job. A reminder-management/disable screen and live date/preference regression remain unfinished.
- Partner rate/price update RPC is present but not exposed in the current create/list UI; full partner editing and company member removal remain unfinished. Invitations currently use an existing client account ID.
- Contact detection covers common email/phone/handle formats, not every deliberately obfuscated spelling. No unmasked duplicate is retained for newly detected attempts.
- Company sharing grants booking history, not private conversations, signatures or authority to accept another member's booking. Accepted invitations are necessary for company access.
- Bundles are intentionally empty after test cleanup: ops must choose/review real artists before publication. Pricing, subscription prices and partner terms remain pending owner input.
- Phase 6 is substantial but **not fully complete**; the remaining items above must not be presented as verified.

## Phase 6 finish — verified 2026-10-30 (16:40–16:50 UTC)
Production pricing kept: 12% client fee, 6% artist fee, 50% deposit; attorney fee, travel, tax on fee, Pro fee, instant payout fee and minimum fee remain pending. One "approved by owner" audit entry retained.

- Cleanup first: removed six leftover test accounts and their event, bookings, bundle, partner and company; returned two claimed listings to unowned. Confirmed 112 artists, 226 packages, zero profiles/accounts.
- Fresh accounts (client, two artists, ops, attorney, outsider, company member). Two-artist event → two separate requests → each artist quoted $1,500; forged fee/tax inputs overwritten to $180 client fee, $90 artist fee, $1,410 payout. Client acceptance correctly blocked: "Pricing policy pending". Outsider saw no event/bookings; each artist saw only its own line.
- Per-line contract and signature walkthrough: because production pricing is pending, acceptance cannot run for real. It was run inside a database transaction that was always rolled back, with test-only zero tax/travel/attorney and placeholder legal terms. Both lines independently went accept → contract → attorney assigned → approved → client and artist signatures → signed. Each contract snapshot: subtotal $1,680, deposit $840 (50%), artist fee $90, payout $1,410. Artist 1 could see exactly one booking and one contract. Production policy confirmed unchanged afterwards. A real (committed) contract walkthrough still requires the owner to set the pending charges and legal terms.
- $1,500 example in the UI (desktop 1280 and phone 390, no overflow, no page errors): booking card breakdown $1,500 / $180 / $1,680 / $840 deposit / $90 / $1,410, tax/travel/attorney "Pending"; event cart $1,680 combined and $840 combined deposit; artist earnings $1,500 total, $90 fee, $1,410 provisional payout; ops unit economics $270 revenue, 16.07% take rate, processing "Pending", $1,410 provisional artist net.
- Fixes made: the booking card deposit/balance steps now show provisional amounts; the event cart now shows a combined provisional deposit and excludes cancelled artists from its total (previously counted them).
- Bundles: ops created/published a real-catalog bundle; client UI showed it with "Use bundle"; client bundle creation denied.
- Masking: phone, email and Venmo handle stored and shown as "[contact hidden]"/"[payment handle hidden]" to both sides; ops leakage report listed the contact+payment flag.
- Book again: works from cancelled and completed bookings and appears under Past; rejected for still-open bookings.
- Reminders: enabled on a completed booking, past dates rejected, the daily scheduled job (09:00 UTC, active) delivered one in-app reminder and rolled the date forward a year; disable saved; outsider saw none. UI tab rendered.
- Partner editing: ops saved and updated payout %/publish; client update denied. UI showed "Update partner".
- Company member removal: invite → accept → member sees company; outsider removal denied; owner removal via API and via the "Remove member" button both revoked access.
- Plans: VIP and Artist Pro show "Activates when Stripe is connected" and Featured labeling.
- Checks: 80 tests passed; code lint 0 errors (13 existing warnings); security scan 0 findings; database linter 1 warning — the pg_net extension lives in the public schema (installed for the scheduled reminder job; it cannot be moved, accepted).
- Final cleanup: all eight test accounts and their rows, notifications and audit entries removed; 112 artists, 226 packages, zero profiles, bookings, contracts, events, bundles, partners, companies, reminders. Pricing remains 12/6/50 with others pending.

### Still open (blocked, not by code)
- A committed end-to-end contract/signing run needs the owner to set attorney fee, travel rule, tax on fee and contract legal terms (cancellation, rider, liability) plus a contract template.
- Subscriptions, invoices, payouts, ACH, insurance and partner commissions await Stripe and partner agreements; email awaits the sender domain.
