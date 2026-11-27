# Encore Phase 1 — production foundation

## Preserve the existing work
- Keep `/` as the design canvas, all sixteen archived designs, existing catalog assets, and all AI features intact.
- Make the requested **Open the live app** toolbar link the only canvas presentation change.
- Build the production experience at `/app`; no payments, live booking transactions, or later-phase workflows are implied by this foundation.

## Accounts and access
- Store user-facing account details in `profiles`, as explicitly requested.
- Add email/password signup and sign-in, magic-link sign-in, email confirmation, password recovery, and sign-out with protected data cleared.
- Signup asks **Are you booking talent or are you an artist?** A server-side signup handler assigns only `client` or `artist`; user-editable information can never grant `ops` or `attorney`.
- Keep email confirmation enabled. Magic-link sign-in does not silently create accounts or bypass role onboarding.
- Provide a secure owner promotion procedure for your existing account rather than allowing an arbitrary public signup to claim ownership. Subsequent ops and attorney grants require an authenticated ops account and are audited.

## Marketplace storage
Create the requested tables with row-level security and explicit access grants:

- `profiles`, `user_roles`, `artists`, `packages`, `availability`
- `wishlists`, `wishlist_items`, `gigs`, `bids`, `bookings`
- `contracts`, `contract_versions`, `message_threads`, `thread_members`, `messages`
- `reviews`, `notifications`, `vip_memberships`, `audit_log`

Preserve the existing catalog's artist names, neighborhoods, bios, photos and package details when seeding. Catalog artists remain unclaimed until linked through an authorized process; nobody may claim an existing artist by supplying an ID.

Public catalog reads expose artist and package information only. Private accounts, wishlists, bids, bookings, messages and notifications are limited to their owners or authorized participants. Ops have explicitly scoped oversight; attorney access is limited to assigned contract reviews. Audit entries cannot be edited by ordinary users.

Booking storage enforces the requested sequence:

`requested → quoted → accepted → contract_pending → attorney_review → signed → paid_deposit → confirmed → completed`

Cancellation is supported before completion. Role and participant checks protect transitions. Store artist rate, Encore fee, attorney fee deducted from the booking, tax and travel separately; VIP membership never changes the price. Do not invent fee rates, tax rates, or deposit percentages.

## The real app
- Use Encore's Curtain Call logo, DM Serif display type, ink, brass and ivory styling with accessible contrast.
- Desktop top navigation and mobile bottom tabs, plus a canvas return link.
- Client home: real catalog discovery and account-specific activity summaries.
- Artist dashboard: own artist/profile details and activity summaries with honest empty states.
- Ops console stub: actual foundation counts and secure role administration. An attorney home shows assigned review activity where relevant.
- Role switcher appears only for roles returned by the server; switching views never changes permissions.
- Real `/app` pages for artist discovery/details, bookings, gigs, messages and account; later-phase actions remain clearly unavailable rather than pretending to save.
- Preserve access to the existing NVIDIA assistant, event checklist and connection status where relevant across app views.
- Include loading, empty and error states, accessible controls, mobile checks and unique page metadata.

## Technical approach
- Add a protected `/app` subtree using the existing Lovable Cloud session integration; public auth and recovery pages remain outside the protected subtree.
- Add Zod-validated server functions and shared query definitions for account context, catalog reads, participant-scoped lists and ops role grants. Every private handler authenticates independently of the page guard.
- Add a fixed-search-path, security-definer `has_role()` helper; protected role storage remains separate from profiles.
- Add validation for booking transitions and financial invariants at the database boundary, with small regression tests for roles, transitions and VIP price independence.
- Record the production structure and security boundaries in `AGENTS.md`.

## Verification and delivery
- Check the applied schema and seeded catalog through real database queries.
- Run the database security linter and resolve warnings within project control; report any hosted setting that requires owner action rather than claiming it was fixed.
- Exercise signup for client and artist through the UI, verify assigned roles, test sign-in/out and the protected app using real sessions. If email confirmation cannot be completed during testing, report that limitation explicitly.
- Use two separate real test users to verify cross-user reads return no private rows and writes are denied; also verify role escalation is denied and ops grants are authorized.
- Verify `/` still shows the original designs, the toolbar link opens `/app`, and desktop/mobile layouts work.
- Update the roadmap with verified results and any concrete blocker; report added files and tables, plus the owner promotion procedure.