# Encore Phase 1 foundation

## Owner access

Public signup never creates an ops or attorney account. This prevents an unknown first visitor from becoming Encore's owner.

1. Open `/app`, create your real account, and confirm the email.
2. Sign in and open Account. Copy the displayed account ID.
3. Ask Lovable to promote that exact account ID to the first ops account. The initial promotion is a trusted maintenance action, not a public signup option.
4. Once promoted, the Home role selector exposes the ops console. Ops can grant client, artist, ops and attorney roles to an existing account. Every console grant is audited.

No real owner account existed when Phase 1 was tested. Both temporary test accounts and their records were removed after verification.

## Added tables

`profiles`, `user_roles`, `artists`, `packages`, `availability`, `wishlists`, `wishlist_items`, `gigs`, `bids`, `bookings`, `contracts`, `contract_versions`, `message_threads`, `thread_members`, `messages`, `reviews`, `notifications`, `vip_memberships`, `audit_log`.

All nineteen tables have row-level security and explicit grants. The catalog contains 112 artists and 226 packages from `public/encore/encore-data.js`; artist names, neighborhoods, bios and resolved media match the source exactly. Catalog verification flags begin false, since archived sample badges are not real-world verification.

The archive uses `aerial` for two different artists. The import keeps Sol Aveline at `aerial` and Vertigo Aerial at `aerial-2`, each with their original packages; final full artist/package comparison has zero mismatches.

Security-definer helpers live in the unexposed `private` schema. Public invoker wrappers are the typed API surface. Roles remain separate from editable profiles; signup accepts only client or artist. Authenticated booking and contract writes are intentionally withheld until later phases add verified actions, signatures and payments.

## Added files

- `drizzle/migrations/0000_encore_phase_one_foundation.sql`
- `drizzle/migrations/0001_isolate_encore_security_helpers.sql`
- `drizzle/migrations/0002_enforce_terminal_booking_states.sql`
- `scripts/seed-encore-catalog.mjs`
- `src/lib/app/{schemas.ts,data.functions.ts,queries.ts,rules.test.ts}`
- `src/components/app/{brand.tsx,states.tsx,shell.tsx,artist-grid.tsx,ops-console.tsx,activity-page.tsx}`
- `src/routes/{auth.tsx,reset-password.tsx}`
- `src/routes/_authenticated/route.tsx`
- `src/routes/_authenticated/app/{route.tsx,index.tsx,artists.tsx,artists.index.tsx,artists.$slug.tsx,bookings.tsx,gigs.tsx,messages.tsx,account.tsx}`
- Integration-generated `src/integrations/lovable/index.ts` and refreshed account types.

Updated `src/routes/index.tsx` only to add the requested live-app link; updated `src/routes/__root.tsx`, `src/styles.css`, `src/test/app-routing.test.tsx`, `AGENTS.md`, and `roadmap.md`. No archived design file or catalog asset changed.

## Verified

- Database security linter: zero warnings after hardening.
- Exact catalog comparison: zero name, neighborhood, bio or media mismatches.
- Real client and artist fixture accounts receive the appropriate role from the signup lifecycle trigger.
- Both accounts sign in through the UI, load role-aware homes, browse the catalog and original packages, save a display name and read it after reload.
- All `/app` pages redirect signed-out users to `/auth`; sign-out clears cached private data and Back cannot restore the protected page.
- Mobile 390px and desktop 1280px layouts checked, with screenshots; no mobile horizontal overflow.
- Ops console loads real counts; a role grant through the UI is stored and audited; switching client/ops views works.
- Cross-user profile, wishlist and draft gig reads return zero rows. Cross-user profile updates and gig deletes affect zero rows; forged wishlist inserts are denied.
- Private messages, thread membership, notifications and VIP memberships are not readable by another account.
- Booking/contract participants can read their own records; ordinary accounts cannot directly mutate booking status.
- Direct role inserts and non-ops role grant RPCs are denied; an ops role grant succeeds and creates an audit entry.
- Database trigger rejects skipped booking states and cancellation of completed bookings.
- Stored sample total is 1210 and artist payout is 950 for artist rate 1000, Encore fee 100, attorney deduction 50, tax 90 and travel 20; VIP changes do not alter those amounts. These are test values, not business rates.
- Existing NVIDIA/checklist regression tests and foundation rule tests pass.
- The canvas still renders its iframe; Open the live app leads to `/app` and then sign-in when signed out.

## Remaining verification limitation

Public signup was exercised for both selected roles, but the hosted email validator rejected reserved test addresses before creating an account. Production email confirmation and magic-link email delivery therefore remain unverified with a deliverable mailbox. Confirmation was never disabled. Signed-in checks used two isolated administratively confirmed test accounts, and their trigger-assigned roles were verified with real queries. No test account or elevated test role remains.

This is a foundation, not a complete booking product: gig posting/bidding screens, booking checkout, payment processing, contract editing/signing and artist listing claims belong to later phases. Existing AI tools remain draft-only.
