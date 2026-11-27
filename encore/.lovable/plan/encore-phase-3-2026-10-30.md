# Encore Phase 3

## Preserve existing work
- Keep `/`, all sixteen archived designs, catalog records, Concierge and Phase 1–2 marketplace features intact.
- Keep the existing `/app` URLs. Make home, search, map, collections and artist profiles public; keep account activity and all private actions protected.

## Public marketplace
- Server-render the editorial home, searchable catalog and artist pages using only approved public fields. Never expose listing ownership, verification documents, account details, private messages or booking terms anonymously.
- Reuse the existing discovery controls and galleries, with public availability and review projections. Signed-out visitors can browse; booking, saving, messaging, gig posting and bidding request sign-in and return to the original page.
- Add unique page metadata, canonical links, Open Graph tags, artist JSON-LD with package offers, a paginated catalog sitemap and robots.txt. Public collection pages get distinct URLs and metadata.

## Artist workspace
- Add a saved onboarding wizard for category, stage name, biography, neighborhood, compressed photos, packages/add-ons and travel radius. Store ID and insurance documents privately, with access limited to their owner and ops.
- Add existing-listing claims with evidence and an ops approval queue. Claim submission never grants ownership.
- Add date blocks, recurring weekly availability and booking buffers; use the same availability rules for discovery and booking validation.
- Connect a unified requests/quotes/bids inbox, profile completeness, views/saves/requests/conversion analytics and an earnings view. Actual payouts remain explicitly unavailable until Phase 4.

## Ops console
- Add verification and claim queues with approve/reject decisions and notes.
- Add audited cancel, reassign and participant-message actions for bookings, gigs and bids. Reassignment must not silently change accepted or signed contractual terms.
- Add participant disputes, private evidence, state transitions and resolutions. Refund requests can be recorded, but no money moves in Phase 3.
- Add review/media/message flags and moderation decisions, VIP perk management, audit history, metrics and secure ops/attorney role grants.
- Add a Pricing policy screen for fee percentage, flat fee, tax, attorney deduction, deposit percentage and travel rules. Leave every unknown value unset and display **Pending**.

## Contracts and attorney review
- On acceptance, create a contract from a versioned draft template and immutable booking terms: parties, date, venue, package, itemized price, deposit, cancellation, rider and liability.
- Add a server-side NVIDIA attorney brief as a draft, with retry/error states. AI never approves, signs or changes a booking.
- Ops assigns an attorney. Attorneys can read only their assigned contracts, approve, request changes or submit redlines; retain every version.
- Show `contract_pending → attorney_review` on the booking timeline. **Ready to sign** is an approved contract state; the booking becomes `signed` only after both parties sign the same approved version with typed names, consent, server timestamps and captured request IP metadata.
- Invalidate approval/signatures when terms change. Unset required legal/pricing terms remain visibly pending and prevent premature signing.
- Attorney fees reduce artist payout only; never increase the client total. Payments and refunds remain Phase 4 placeholders.

## Technical approach
- Lift public `/app` catalog routes out of the authenticated subtree without duplicating URLs. Keep a private workspace shell and protected server functions for account actions, with separate session-free public catalog queries.
- Use additive database changes, explicit grants and RLS on every new table. Restrict anonymous access by column grants or safe invoker projections, not just by selecting fewer fields in the UI.
- Extend the existing caller-validated atomic marketplace operations for ownership decisions, contract transitions, signatures and ops intervention. Retain private security-definer helpers behind authenticated invoker wrappers.
- Create storage buckets through the Storage API and owner/ops policies through migrations; signed links for private documents. Compress images in the browser before upload.
- Keep public caches separate from account-scoped private caches. Preserve sign-out cache cleanup, existing realtime and typing-safe messages.
- Record new architecture rules and maintain the roadmap throughout implementation.

## Verification and handoff
- Use isolated client, artist, ops and attorney accounts to verify listing claim → approval, request → quote → acceptance → contract → assigned attorney approval → both signatures, and dispute → resolution through the actual UI.
- Use explicit test-only pricing/template settings to exercise signing, then restore unset production policy. Never label test values as Encore’s pricing.
- Verify signed-out home/search/map/collection/profile rendering, raw server SEO, sitemap completeness and private-route exclusions.
- Test cross-user and cross-role reads/writes, anonymous field restrictions, claim escalation, document access, contract assignment, stale signatures, payout deductions and ops audit records. Add concrete business-rule tests and run the security linter.
- Check phone and desktop layouts and keyboard access. Remove temporary users, documents and records; restore catalog ownership and settings. Report verified results and any external blockers honestly.

## Assumptions
- Travel rules and legal template wording are configurable drafts, not invented final business policy or legal advice. Ops must confirm them before contracts can be signed.
- Reassignment of an accepted/signed booking requires a replacement workflow and renewed consent, rather than bypassing Phase 1 participant immutability.
- No live payouts, payment collection or refunds are added in this phase.