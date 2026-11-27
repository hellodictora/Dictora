# Encore Phase 10 scenarios

## FINAL — Phase 10 DONE (2026-11-08)

In-Lovable Phase 10 work is complete and verified. Owner-approved values remain pending in ops settings; mock values were removed after testing.

Verified in this closure:
- Replacement participant flow in the browser at desktop and phone: artist sent the quote, client accepted, assigned attorney approved, and client and artist completed signature forms. Booking reached signed with two signatures; no payment occurred.
- Two simultaneous approved reschedule proposals: exactly one created an amendment and one contract version; old-version signing was denied.
- Severity-aware business-hour SLA escalation with timezone/day/hour settings: escalation fired once and did not repeat.
- Reviewed evidence automatically refreshed weighted scores; participant appeal and ops correction refreshed score; ops-reviewed sanction blocked new requests and release restored access. Appeals and sanctions are private and audited, with no financial effect.
- Payment readiness UI for all roles at desktop/phone: methods, wallet, artist payouts, corporate invoices and ops ledger; Stripe methods show “Activates when Stripe is connected”, PayPal/Venmo credentials pending.
- 12 concurrency/SLA/scoring/appeal/sanction/privacy checks, 209 tests, lint 0 errors (16 existing warnings), database linter one existing warning, basic security scan clean, build OK.
- Cleanup: 112 artists, 226 packages, zero profiles, bookings, cases, scores, ledger rows and owned listings. Approved 12% client / 6% artist / 50% deposit preserved; attorney/travel/tax/Pro/instant/minimum remain null.

### Final pending owner policy decisions
1. Late grace period and escalation stages.
2. No-show threshold, evidence standard and replacement eligibility.
3. Client cancellation tiers, refund/credit percentages and exceptions.
4. Artist cancellation penalties and appeals.
5. Force-majeure definition, evidence and reschedule/cancel outcome.
6. Venue/time change travel and amendment requirements.
7. Overtime rate, increment, maximum and legal terms.
8. Damage/incident responsibility, insurance and liability.
9. Emergency contact retention and safety escalation ownership.
10. Support business timezone/days/hours, holidays and severity response/resolution targets.
11. Arrival verification and optional geofence rules.
12. Risk/reliability factors, weights, minimum samples, lookback and publication.
13. Sanction actions, thresholds, duration, appeal windows and retention.
14. Duplicate-account signals and permitted actions.
15. Counsel-approved contract template, cancellation, rider, liability and amendment terms.
16. Attorney fee/billing structure, travel rule, accountant-approved tax, Pro, instant payout and minimum fees.
17. Payment provider setup, eligible methods, settlement, refunds, payouts, wallets and corporate credit terms.

## Status — 2026-11-07

Phase 9 is DONE at owner direction. Linking: **blocked: platform has no identity-linking API**. Main-flow translation/pagination completeness remains polish for Phase 10 QA.

Phase 10 is **in progress**, not complete. The new `/app/support` workspace supports client/artist/ops cases, replies, party consent, assignment, review/resolution, evidence exports, blocking, pending policy settings and an automatically refreshing event board. Attorney accounts may open their own support tickets but cannot consent for booking parties. No payment or refund has been executed.

### Latest continuation — verified additions

- Signed rescheduling now refreshes the same contract to a new version, resets attorney review and makes earlier signatures historical only. Booking dates/reservations change only after both new signatures. Confirmed status and financial snapshots remain unchanged. Real-operation checks verified one signature has no effect, stale signatures are denied, both signatures activate, and original signatures remain as history.
- Overtime uses configured rate/increments and legal terms, both-party proposal approval, refreshed attorney review and both signatures. A mock 30-minute proposal at $120/hour produced $60; the mock policy was restored afterward. No charge occurred.
- Replacement selection uses owned catalog artists and creates a separate booking/thread/new contract; the original is not silently cancelled. No-show execution requires elapsed configured threshold plus ops evidence review. Full replacement participant quote/accept/sign UI was **not verified**; setup checks used privileged fixture transitions for quote/accept.
- Configured client/artist cancellation and force-majeure cancellation produce status and policy-snapshotted refund/credit records. Final pricing must be ready; records remain `stripe_pending`, not usable money. Mock calculations passed; all policies restored.
- First ops response and resolution stop separate SLA clocks. The existing hourly reconciliation job dispatches idempotent ops escalation notifications when configured targets expire. Dedicated business-hour/severity/escalation-assignment policy is not implemented.
- Risk/reliability reviews now require a related booking case; audited corrections supersede earlier adjustments in score calculations. Own reviewed evidence is readable through RLS. Scores stay pending without weights. Complete automated evidence-factor ingestion, sanctions/holds, participant appeal UI and approved scoring lookbacks remain unfinished.
- Evidence exports now include contract versions/signature metadata and audit inspection, omitting raw IP and storage URLs.
- Populated confirmed-event timeline, participant updates, resolved amendment display, tip draft and ops reviewed-signal views passed on desktop 1280×1800 and phone 390×844 for four roles, with no page errors/overflow. Browser actions included real artist arrival readback. Full refreshed signature submission was tested through the verified database signing operation, not browser signature forms.
- 15 populated amendment/event-day/SLA/correction checks and 23 replacement/cancellation/credit/RLS checks passed. Regression suite: 198 tests; code lint: zero errors, 16 existing warnings. Database linter: one existing extension warning; basic security scan clean, not deep analysis.
- Cleanup: 112 artists, 226 packages, zero profiles/bookings/cases/outcomes/owned listings. Both listing owners restored. Approved 12%/6%/50% unchanged; attorney/travel/tax/Pro/instant/minimum remain null.

Phase 10 cannot honestly be marked DONE yet: remaining full-flow/support/scoring verification below is not equivalent to pending owner policies. Phase 11 preparation started in `PAYMENTS.md`; Stripe-dependent implementation is blocked on editor payment enablement.

## Verified this turn

| Scenario | Result |
|---|---|
| Private support ticket create/read-back | All four roles, desktop 1280×1800 and phone 390×844 passed |
| Late, no-show, client cancellation, weather, venue/time change, reschedule, overtime, damage, safety | Client submitted and read reports at both sizes; reports do not silently change bookings |
| Artist cancellation | Artist submitted/read reports at both sizes |
| Reschedule consent | Client and artist consent saved; unrelated attorney refused |
| Pending legal reschedule | Ops apply refused; date, booking status and prices preserved |
| Pending cancellation policy | Ops apply refused |
| Block/unblock | Participant block and unblock succeeded; new booking denied while blocked |
| RLS and direct writes | 36 actual role checks passed: unrelated case/event access and mutations denied; direct table writes refused |
| Combined consent/safety/pricing rules | 10 real-operation checks passed |
| Approved $1,500 quote basis | $180 client fee / $90 artist fee verified; 12%/6%/50% production policy untouched |
| Board/safety/policy screen navigation | All roles, both sizes, no page errors or horizontal overflow |
| Unit/regression suite | 196 tests passed, 35 files |
| Code lint | Zero errors, 16 existing fast-refresh warnings |
| Database lint | One existing public-extension warning, no new issues |
| Basic security scan | No issues; this does not include a fresh deep code scan |
| Preview | Latest build OK |

Cleanup verified: **112 artists, 226 packages, zero profiles, bookings, operations cases/events and owned listings**. Original listing ownership restored. Temporary credentials removed. No production policy changed by scenarios.

## Implemented controls and boundaries

- Cases distinguish late/no-show/cancellations/force-majeure/change/overtime/damage/reschedule/safety/support/tips. Typed proposed dates, venues, minutes and tip amounts are bounded.
- Atomic private operations enforce actor roles and append audit/history; direct RPC calls also consume database quotas.
- Ops/participants receive fixed-content notification events through existing preference guards; email stays deferred.
- Existing contract versions/signatures remain historical. Unsigned change execution checks both consents, artist locking/overlap, legal configuration; signed-booking amendments deliberately fail closed until the dedicated workflow is completed.
- Existing disputes/private uploads remain the evidence-file surface. New evidence export contains accessible case, timeline, booking snapshot, contract status and dispute metadata, not public storage links.
- Support AI calls the server NVIDIA helper, strips obvious contacts/links, and produces a reviewable draft only. Live drafting was not exercised in this turn.
- Blocked participants cannot send new messages or create new bookings; existing obligations and evidence remain.
- Reviewed signal adjustments are append-only and audited, with scores pending until explicit weights. Raw allegations do not automatically penalize the reporter or artist. Automatic fraud detection is not claimed.

## Remaining implementation / verification

- Signed amendment implementation and operation tests completed; browser attorney review/signature E2E and race/conflict/terminal-guard regression coverage remain.
- Replacement selection → fresh request → quote/contract → participant approval → safe original cancellation, tested end to end. Current no-show path links to artist discovery only.
- Overtime amendment implemented and operation-tested; full browser review/signature E2E remains, settlement waits for Stripe.
- Full force-majeure guided reschedule/cancellation and configured cancellation tiers/refund calculations, not merely case records.
- Completed-booking tip UI E2E; tips remain inactive, with 100%/zero-fee rule unit-tested.
- Populated confirmed-event timeline E2E, arrival proof/client code, ETA, today/time-zone filters, structured emergency contacts, dedicated ops alert escalation, comprehensive accessibility audit.
- Searchable support knowledge articles, response/resolution SLA clocks based on first response/closure and configured targets, safe independent ticket reply drafts, and complete account-specific fraud/velocity/evidence-driven reliability workflows. Current support cases/notes and initial SLA display are not a full support center.
- Evidence pack expanded to versions/signatures and audited inspection; browser download/readback verification remains.
- Review-hold enforcement, duplicate-account detection with privacy-safe evidence, appeals/corrections, fair reliability outcomes and audited adjustments actually feeding approved scoring rules.
- Main-flow Spanish/pagination polish; support lists currently cap at 100 cases/bookings and 500 events. Thirty-second foreground refresh is not a production realtime guarantee.
- Phase 11 starts after Phase 10 completion, as requested; it has not been started or falsely marked complete.

## Every pending owner policy decision identified

1. Late grace period, late threshold and escalation stages.
2. No-show threshold, evidence requirements and dispute decision process.
3. Client cancellation tiers, timing basis, refunds, exceptions and notice terms.
4. Artist cancellation penalties, exceptions, replacement obligations and appeals.
5. Replacement eligibility, authority, additional-price consent, availability and original-booking settlement.
6. Weather/force-majeure definitions, evidence, deadline, waiver, reschedule/cancellation and deposit treatment.
7. Venue/date/time changes, travel/distance implications and contract/amendment review requirements.
8. Overtime rate, increment, maximum, consent requirements, availability buffer and collection timing.
9. Damage/incident evidence, responsibility, insurance, liability limits and claims/escalation process.
10. Emergency contact consent/access/retention and safety escalation owners/hours.
11. Support first-response/resolution SLA by severity, timezone/business hours, escalation and assignment targets.
12. Arrival verification/client confirmation rules and optional geofence radius/location consent/retention.
13. Fraud categories, velocity windows, weights, thresholds, evidence review, review holds, appeal and retention rules; no automatic penalties before approval.
14. Reliability/client-score factors, weighting, sample minimums, lookback/decay, exclusions, publication, manual adjustment boundaries and appeals.
15. Duplicate-account signals, privacy/legal review and permitted actions; no automatic merging.
16. Reschedule deposit/refund transfer treatment and counsel-approved signed-contract amendment/signature workflow.
17. Existing pending attorney fee/structure, travel rule, tax, cancellation/rider/liability/template sign-off, Pro/instant/minimum fees. Client 12%, artist 6%, deposit 50% remain approved and unchanged.
18. Stripe test-mode enablement, payment method/provider eligibility, refund/payout policies, wallets/corporate terms; no live keys or money movement inferred.