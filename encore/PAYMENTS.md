# Encore Phase 11 payment preparation

## Status

Non-Stripe Phase 11 work is complete: `/app/payments` shows every method state, client wallet, artist payout settings, corporate invoices and an ops method-aware ledger. Stripe methods read “Activates when Stripe is connected”; PayPal/Venmo read credentials pending. The ledger supports processor, method, purpose, settlement state, USD cents and refund linkage, but contains no records. No processor SDK, checkout, saved method, payment, refund or payout calls exist. Activation remains blocked on built-in payment enablement in the editor.

## Owner setup

1. Ask the Lovable editor chat to set up built-in Stripe payments in test mode. Do not paste keys into chat.
2. Confirm the integration supports the required US artist Connect Express onboarding, separate artist payouts, platform fees and attorney remittance. If unavailable, document the capability gap before implementing checkout.
3. Supply counsel/accountant-approved attorney structure, travel, tax, contract terms, cancellation and refund policy. Pending values continue to block final signing/checkout.
4. Confirm supported payment methods and eligibility: cards, Apple Pay, Google Pay, Link, ACH, Cash App Pay and any BNPL. Verify wallet domains and current limits with the enabled integration; do not promise universal availability.
5. PayPal/Venmo remains separately pending. Verify Business/REST/Venmo eligibility and lawful treasury reconciliation before enabling a second processor. Never assume PayPal proceeds can fund Stripe Connect payouts automatically.
6. Approve balance scheduling, bank clearing/return treatment, cancellation/refund windows, standard/instant payout timing, instant fees, corporate net-30 credit approval and invoice terms. No surcharges have been invented.

## Prepared records and invariants

- Approved pricing remains 12% client fee, 6% artist fee, 50% deposit. VIP never changes the client price.
- Every artist line keeps its own booking, versioned agreement and financial snapshot. Earlier accepted prices are immutable.
- Cancellation outcomes now retain the policy snapshot, booking-total calculation basis, provisional refund and credit records with `stripe_pending`. They are not paid funds, usable credit or guaranteed refunds. Future settlement must cap refunds to actual cleared payments and handle prior refunds atomically.
- Overtime retains separately reviewed terms, both current-version signatures and an additional amount. No charge occurs now.
- Tips remain inactive; 100% belongs to the artist, with zero Encore fee.
- Replacement requests have fresh quotes/contracts and preserve the original agreement until an independently reviewed cancellation; no deposit transfer is implied.
- Evidence exports include accessible contract versions and signature metadata, with an audited inspection. No private storage URL or raw IP is exported.
- Future webhooks must verify signatures, persist idempotency, and reconcile settlement independently of booking/support statuses. No fabricated ledger rows or financial events exist today.

## Required Phase 11 verification after enablement

Test deposit/balance and asynchronous ACH, returns, duplicate/out-of-order webhooks, original-method refunds, Connect onboarding/payouts, tips/overtime, invoices, saved-method ownership, role isolation and ledger reconciliation. Record mock versus live-test results separately. Verify current method limits and refund windows before publishing them; the proposed Cash App amount/refund guidance has not been validated.

No owner or provider credentials were inspected or printed in this handoff.