# Phase 7 — Founding Artists

Implemented and checked in the editor preview on 2026-11-07.

## Delivered

- Public server-rendered `/founding-artists`: editorial photograph, FAQ, true launch-state copy, canonical/SEO/OG tags and matching share photograph. Included in sitemap.
- Signed-in `/app/recruitment`: short application, sample/social HTTPS links and contact, existing catalog claim path, status, checklist and invitation links. Shared shell and design canvas link added; archived designs untouched.
- Existing onboarding and claim queues remain authoritative. New applicants must complete the existing photos/packages/ID/insurance verification before approval. Claim approval preserves ownership checks.
- Locked slot allocation assigns unique numbers 1–100 after verification. Approval beyond capacity and new applications at capacity are waitlisted. Invitations prioritize ops review without skipping verification.
- Ops dashboard: status/category filters, category counts/gaps, invitation attribution/use/approval performance, code creation/deactivation and CSV export.
- Approved artists receive three single-use personal invites, badge and public search/home placement. Badge is independent of the expiring fee perk.
- Nullable Founding artist fee % setting, constrained below the standard artist fee. Discount eligibility expires 12 months after approval; quotes snapshot configured fees without changing accepted bookings or client charges.
- Received/approved/waitlisted notifications use existing preferences and account isolation. Prepared email templates remain unsent; no queue added. Recruitment views refresh every 30 seconds.

## Verification

- Five initial confirmed, isolated accounts: new artist, claimant, ops, client and outsider. Real browser application submission with invitation, spent-code rejection, catalog claim, ops approval and welcome/pending-fee readback passed.
- New artist completed existing private ID/insurance uploads, image attachment and package submission through authenticated operations; ops approved through the browser and assigned #2.
- 101 additional isolated boundary accounts: 97 sequential approvals brought filled slots to 99; two real concurrent authenticated approvals allocated #100 exactly once and waitlisted the other. No duplicate or out-of-range slots. A subsequent new applicant was immediately waitlisted.
- Account-scoped reads exposed only the caller’s applications/invites. Client, outsider and artists could not create ops invites. Public cohort projection contains only count, configured fee and published artist ID/slot pairs, never contact/application details.
- Live fee test temporarily set 3% through ops: $1,500 artist rate retained $180 client fee, $45 artist deduction and $1,455 provisional payout. Reset to null; another live test retained $180 client fee, $90 artist deduction and $1,410 provisional payout. Both booking fixtures removed.
- Ten populated/public role/viewport axe WCAG 2.2 AA checks: no automated violations. Public phone navigation overflow was found and corrected; focused recheck found no overflowing elements. Profile/search badges, public founding filter, collection, canvas entry, sitemap and share image verified. Manual assistive-technology testing is not represented as complete.
- All 86 tests passed. Code linter: zero errors, 13 pre-existing fast-refresh warnings. Preview build OK. Basic security scan: no issues. Database linter: one existing public-extension warning, retained for existing scheduled-job functionality. Deep scan started and remains pending; its current snapshot may not include final edits made in this turn.

## Cleanup and retained settings

Removed all 106 test auth accounts, recruitment records/codes, application/claim/document records, uploaded test media/documents, notifications, temporary bookings/packages/listing and test audit/rate records. Restored catalog listing ownership.
Final counts read back through privileged Data API: **112 artists, 226 packages, zero profiles**. Founding artist fee remains **null**; production client fee **12%**, artist fee **6%**, deposit **50%** retained. Existing attorney/tax/travel and legal approval gates remain pending. Payments and email remain coming at launch.

## Remaining launch conditions

Owner must set the founding fee before any reduction applies. Stripe, sender-domain setup and reviewed legal/tax/travel terms remain separate launch prerequisites. Publish to make recruitment and share metadata available on the live URL; the editor preview is verified, not a deployed crawl/field-performance result. Deep scan findings will be reviewed when it completes.
