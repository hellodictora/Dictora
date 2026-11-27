# Phase 7 — Founding Artists

## Build
- Add an editorial New Orleans recruitment page at `/founding-artists`, with a live remaining-spots count, FAQ, application and existing-listing claim paths, SEO and a branded share image.
- Reuse Encore’s artist onboarding and ops verification queues. Assign numbered slots 1–100 atomically on approval, then waitlist applicants. Preserve catalog ownership safeguards.
- Add a nullable ops-controlled founding artist fee, lasting 12 months from approval. An unset fee never overrides the standard 6%; client fees and accepted booking snapshots stay unchanged.
- Add attributed, limited-use invitations, three personal codes per approved artist, prioritized ops review, recruitment metrics/category gaps and CSV export.
- Add the profile/search badge, public-home collection/search filter, artist welcome checklist and shared canvas entry point without changing archived designs.
- Add received/approved/waitlisted in-app notifications and prepared, unsent emails.

## Assumptions
- Applications require sign-in so applicants can track status safely; the recruitment pitch and remaining count are public.
- The perk expires at the 12-month anniversary of approval; the badge remains afterward.
- Invite redemption prioritizes review but never bypasses verification or guarantees a slot.
- Payments/email remain coming at launch, and attorney review still depends on approved legal terms.

## Technical details
Use additive Cloud tables with explicit grants/RLS, validated authenticated server functions and private atomic operations. Keep account-scoped queries and safe public projections. Generate an editorial photograph plus an absolute HTTPS share image hosted through the existing project media flow.

## Verify
Test new applications, existing claims, invitation limits, owner/ops isolation, approval concurrency and the 100-slot boundary; verify badge/filter, pending fee, checklist and notifications. Run tests, code/database linters and security scan, then remove all fixtures and confirm the 112 artists, 226 packages and approved production rates remain.