# Phase 6 — Encore profit features

## Preserve existing work
Keep every existing booking flow, catalog record, page and archived design. Add shared features to client, artist and ops workspaces, and expose them from the canvas toolbar without modifying the sixteen archived designs. Stripe and email sending stay inactive.

## 1. One event, several artists
- Add a saved event with date, venue, guest count, preferences and a multi-artist cart. Select real artists and their packages; save drafts before requesting quotes.
- Submit each event atomically into separate artist booking requests using existing booking rules. Keep individual quotes, approvals, availability reservations, contracts and future payouts; show a combined summary and event timeline without pretending every line is confirmed.
- Ops can draft and publish catalog-backed bundles, including the requested Second-line wedding exit, Corporate night and Jazz brunch categories. No fabricated artist assignments or bundle discounts.
- Extend the existing NVIDIA Concierge to suggest complementary catalog artists as drafts only. Applying suggestions requires the client’s action.

## 2. Recurring revenue and companies
- Add VIP tier and Artist Pro screens with explicit perks and pending subscription billing. Prices remain pending unless ops supplies them; no fabricated memberships or payment states.
- VIP never alters client pricing. Artist Pro’s optional lower artist fee is a separate ops-configured deduction, not a client discount. Search boosts require an actual eligible entitlement and carry a Featured label.
- Add company workspaces, controlled member invitations, shared event/booking history and repeat booking. Ops explicitly approves net-30 eligibility. Show invoice readiness without issuing fictional paid invoices or enabling credit before approval.

## 3. Keep bookings on Encore
- Mask recognized phones, emails and payment handles before paid status at the database write boundary, including direct message writes. Store flags and categories, not a second unmasked copy; prevent notification previews from leaking contact details.
- Add a friendly message notice and an Encore Protection explanation limited to bookings paid through Encore. Do not promise unapproved coverage amounts or insurance terms.
- Add Book again, creating a new editable event draft, never copying acceptance, signatures or payments.
- Add opt-in annual/anniversary reminders that respect notification preferences. Keep actual email delivery off.
- Give ops an audited leakage report of detected contact attempts and conversations with no subsequent reply. Quiet conversations are signals, not proof of off-platform booking.

## 4. Add-ons, economics and referrals
- Add insurance opt-in with partner and price pending; artist instant-payout and large-balance bank-payment readiness controls remain inactive until Stripe is connected and rates are configured.
- Ops manages rider/equipment rental listings; clients can request add-ons and artists can see the requested equipment. Unknown partner prices remain pending and never silently enter totals.
- Extend pricing with nullable client service %, artist %, Pro artist %, instant payout %, minimum fee and processing-cost assumptions. Show client 10–12% and artist 5–8% as helper text only.
- Calculate new estimates and authoritative booking charges with matching cent rounding. Preserve historical accepted prices and legacy policy behavior until the new policy is explicitly configured. Unit economics shows recorded versus estimated revenue, take rate and processing cost distinctly; unknown values remain pending.
- Add counsel-gated attorney direct-billing/collection-remittance settings labeled “confirm structure with counsel.” Legal fees never contribute to Encore revenue and never enter the client total. No remittance runs before payments and counsel approval.
- Add ops-managed hotel concierge, planner and venue referral codes, attribution and nullable payout percentages. Record attribution without creating invented payouts or changing client prices.

## Technical approach
- Use additive Lovable Cloud changes with explicit grants, RLS and bounded inputs. Owner, company-member, artist-participant and ops access remain distinct; verify roles server-side.
- Use authenticated server functions and account-scoped caches. Multi-line event requests and permission-sensitive changes use atomic validated database operations with existing legal-consent and rate-limit enforcement.
- Attach event IDs to bookings additively; reuse the existing contract, availability and notification lifecycle. Use source-event notifications, not an email queue.
- Apply contact masking before message notifications, and enforce paid status from trusted booking records. Historical unmasked messages need a safe read-time mask until eligible payment; do not destructively rewrite archived content.
- Update architecture notes and Phase 6 documentation alongside implementation.

## Verification and completion
- Use temporary confirmed client, artist, ops, attorney and outsider accounts for real phone/desktop flows: multi-artist event, bundle, separate quote/contract progression, masking, Book again, memberships/company states, leakage and pricing.
- Test cross-user/company isolation, forged membership/ops/entitlement attempts, direct message masking, bundle publication, referral access and financial immutability. Add concrete rule tests for fees, no VIP discounts, no retained legal fees and pending totals.
- Check new screens for WCAG 2.2 AA, keyboard access, narrow layouts and empty/error/loading states; verify the canvas and its shared entry across all sixteen designs.
- Run all tests, formatter/code linter, database linter and security scan. Remove only temporary fixtures and restore any test policy changes.
- Update roadmap.md and PHASE6.md with exactly what passed and what remains blocked. Actual subscriptions, combined payment collection, payouts, ACH, insurance fulfillment and email delivery cannot be verified while Stripe, partners and sender setup remain pending.