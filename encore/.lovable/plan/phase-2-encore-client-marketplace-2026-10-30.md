# Phase 2 — Encore client marketplace

## Preserve the foundation
Keep `/`, all sixteen archived designs, existing AI tools, account features and catalog records intact. Extend the authenticated `/app` experience in Encore’s existing ink, brass and ivory styling.

## Discovery and artist profiles
- Create editorial New Orleans collections: **Everything for your wedding**, **Second-line ready**, **Late-night DJs**, and **Private chefs**, plus category rails.
- Add Where, When, Guests and Category search; URL-synced price, neighborhood, tier, rating, verified and date-availability filters; sorting and pagination.
- Add grid/map views using MapLibre and OpenStreetMap, with neighborhood clusters. Neighborhood pins represent approximate areas, not private addresses.
- Expand artist pages with media galleries, biography, packages/inclusions/add-ons, availability calendar, category-rated reviews, verified badges, similar artists, share actions and artist-specific metadata.
- Show response time only where recorded. Unpublished availability remains **unconfirmed**, never falsely available.

## Saved artists and bookings
- Heart artists into named wishlists, with optimistic changes and rollback on errors.
- Add a sticky booking card with package/add-on selection, date, time, guests, venue and notes, and an itemized quote.
- Connect request → artist quote → client acceptance using the existing status machine. Store the quoted breakdown and show a status timeline.
- Add Upcoming/Past views, recorded change/cancellation requests and a clearly labeled **Payments coming in Phase 4** state. Do not simulate signatures, payment or confirmation.
- VIP displays perks only and never changes a price.

## Gigs, messaging and reviews
- Clients post gigs with event details, budget, categories and description. Artists with an authorized linked listing browse open gigs and submit package/price/message bids.
- Clients compare bids side by side. Accepting one atomically creates a booking, closes the gig and resolves competing bids, without skipping booking-state transitions.
- Create participant-only conversations tied to bookings and gig bids, with realtime updates, unread counts, notifications and optimistic sends that preserve newly typed text and prevent duplicate submissions.
- Allow one review per participant after a completed booking: clients review artists with category ratings; artists review clients. Do not publish private client reviews as catalog content.

## Connected views and Concierge
- Artist views show incoming requests, quoting actions and submitted bids. Unlinked artist accounts receive an honest empty state rather than automatically claiming catalog listings.
- Ops can inspect bookings, gigs, bids and conversations without marketplace mutation controls. Preserve the existing authorized account-administration tools.
- Ground `/app` NVIDIA Concierge in a live catalog projection and return links only to verified existing Encore profile records. Keep canvas Concierge behavior and AI Gateway checklists intact; AI remains draft-only.

## Pricing assumptions needing confirmation
The foundation has stored price fields but no published Encore fee, tax or travel policy. **Do not invent rates.** Package/add-on amounts come from the catalog; artist quotes must explicitly itemize applicable fees, taxes and travel. Until the owner supplies a fee/tax policy, label the initial breakdown as an estimate requiring the artist’s quote, not a final checkout price. Attorney fees remain deducted from the artist payout, not added to the client’s total.

## Technical implementation
- Use additive migrations for booking details, bid-package linkage, gig categories, message read markers/idempotency, review category ratings and change requests. Preserve all existing records and historical migrations.
- Keep financial and booking mutation tables service-only. Expose narrow authenticated, Zod-validated operations with server-side role/participant checks; use atomic database operations for multi-record acceptance and conversation creation. Isolate privileged database helpers in the existing unexposed private schema behind caller-bound invoker wrappers.
- Retain explicit grants and RLS on every table. Prevent direct status/price escalation, forged participants, invalid package ownership and competing bid acceptance.
- Use account-scoped Query keys, suspense loaders, URL search validation, scoped realtime subscriptions with cleanup, and narrow cache invalidation.
- Add focused rule/security tests alongside existing tests; retain accessible loading, empty and error states throughout.

## Verification and completion
- Use isolated confirmed client and artist test accounts with an explicitly authorized temporary listing association.
- Exercise request → quote → accept and gig → bid → accept through the UI, then exchange messages and verify unread/readback behavior.
- Verify both review directions using a separate completed-booking fixture; never advance an unpaid real booking to completed merely to test reviews.
- Test unauthorized cross-account reads/writes on every new path, role escalation, quote tampering and duplicate acceptance; run the database security linter and focused tests.
- Check phone and desktop layouts, keyboard focus, contrast and map rendering. Recheck the canvas and existing features.
- Remove test users, associations and fixture records; record observed results and any remaining blockers in the roadmap.

Existing Phase 1 email-confirmation/magic-link delivery verification still requires a deliverable mailbox and is not silently considered complete by Phase 2 tests.