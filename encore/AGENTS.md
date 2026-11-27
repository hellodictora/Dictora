<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

- Keep archived Encore designs intact; shared additive AI tools belong in the React canvas shell so all sixteen designs use the same service and session drafts.
- Route existing Concierge generative AI through `generateEncoreDraft` and the server-only NVIDIA helper; keep endpoint/model configuration centralized and credentials inside handlers to prevent browser exposure.
- Keep event checklist generation separate through the server-only Lovable AI Gateway Responses helper; this preserves NVIDIA Concierge while allowing client-requested planning via AI Gateway.
- Show NVIDIA configuration presence and session request status only; never expose secrets, key fragments or raw provider bodies in connection diagnostics.
- Ground artist suggestions in an extracted projection of the existing Encore catalog; regenerate that projection when catalog records change, rather than inventing or replacing data.
- Bridge existing mockup Concierge actions to the parent canvas service through same-origin `window.EncoreAI`; never embed credentials or provider calls in archived designs.
- Keep `/app` catalog/home/collections public and SSR; private workspaces remain under `_authenticated/app/_workspace`, with protected actions and safe return destinations. The canvas at `/` and archived assets stay unchanged.
- Use Zod-validated authenticated server functions and account-scoped Query keys for production data; clear protected cache before sign-out.
- Keep application tables in public with explicit grants and RLS; isolate security-definer policy helpers in an unexposed private schema behind invoker wrappers to avoid exposed privileged RPCs and recursive RLS.
- Signup triggers assign only client or artist; privileged role additions use an ops-checked, audited database operation, never profile metadata or automatic first-signup ownership.
- Catalog import is a reproducible maintenance script using resolved catalog media, preserving existing records; artist listing ownership requires an authorized later workflow.
- Preserve duplicate archived catalog IDs as separate records using stable occurrence suffixes, and map each package to its own source artist rather than collapsing shared IDs.
- Booking, gig and bid mutations use caller-validated atomic private marketplace operations behind authenticated invoker wrappers; direct financial writes and contract transitions remain service-only, and VIP never changes financial columns.
- Phase 2 marketplace views share an account-scoped suspense cache with cleaned-up participant-filtered realtime subscriptions; message sends use unique client tokens and preserve concurrently typed drafts.
- Free map pins aggregate approximate catalog neighborhoods and never expose artist addresses.

- Phase 3 decisions, contracts and signatures use caller-validated private operations behind authenticated invoker wrappers; approved-version signatures and contract terms are append-only.
- Pricing policy remains nullable until explicitly configured; attorney fees reduce payout only and unknown legal terms prevent signing.
- Artist uploads use private buckets; only media explicitly attached to published listings is publicly readable through storage policies.
- Resolve approved uploaded catalog media to expiring signed URLs on the browser storage origin; private buckets do not support public-object URLs.
- Calculate estimates and booking charges from the configured policy with matching cent rounding; unparseable travel rules remain pending, and accepted prices are immutable.
- Reserve package-duration slots plus buffers atomically at acceptance under an artist lock; calendar edits and cancellations use validated operations, not direct writes.
- Signatures use an authenticated server-validated service-only operation capturing only the platform IP header atomically; retain prior-version signatures as history, never current consent.
- Start one leased NVIDIA attorney draft after successful client acceptance without awaiting it in the booking mutation; save provider failures without rolling back acceptance.
- Persist incomplete onboarding drafts separately from final submission; remove unreferenced uploads after failed attachment and audit ops document inspection.

- Phase 4 notifications originate in restricted source-event triggers with unique recipient/event keys; preferences and read state are account-scoped, and private messages notify thread members only to preserve isolation.
- Prepared app-email rendering has no sender or send calls until domain setup; register with managed sending later, never replay deferred notifications or introduce an email queue.
- Journal author grants are ops-audited in a separate editorial-access table; own drafts plus ops reads stay distinct from timestamp-gated public articles, preserving marketplace role invariants.
- Journal examples are immutable private drafts; published cover access follows attached public articles, and uploads are compressed with orphan cleanup through Storage API.
- Payment placeholders contain no Stripe code or invented financial events before integration enablement; public performance observations are local diagnostics, not production field guarantees.
- Legal drafts stay noindex; append-only versioned acknowledgments gate workspaces and mutations after changes, never imply attorney sign-off.
- Final app HTML uses strict nonce scripts; archives keep a separate compatible policy. Disable shared HTML caching and hide public booking IDs.
- Ops health and telemetry expose fixed event/status and derived draft-job states only, never personal data or raw errors.
- NVIDIA retries transient HTTP errors once within the existing overall deadline; authentication and retired models never retry.

- Atomic database rate windows protect server identity hashes and direct writes/uploads; quotas must fail closed.
- Subdirectories have scoped AGENTS.md rules; read them before changing files there.
- Growth attribution stores validated public paths only after analytics consent with own-account RLS; optional SDKs use fixed event categories and strip error context, never identifying profiles. Markets change through ops-audited operations and unapproved cities remain drafts.
- Calendar imports use artist-locked, service-only mapped blocks and never overwrite reserved bookings; exports keep Encore bookings authoritative. Persist opaque deletion receipts and provider-approved phone challenges separately from browser settings so credentials and verification cannot be forged.
- Main-flow localization uses a shared locale context with account preferences and hydration-safe visitor defaults; archived designs and catalog prose remain unchanged.

- Instagram custom Professional OAuth stores one-use hashed state and encrypted server tokens; imports preserve source attribution and remain moderated, and deletion uses provider-ID mapping.
- Consolidate calendar/SMS reconciliation in one leased managed callback with durable account/time-ID cursors; never replay deferred email or uncertain SMS sends.
- Managed identity linking must fail closed until the broker supports explicit linking; reauthenticate the verified current identity without revoking its existing session, never merge by email.
- Event-day updates are append-only participant-scoped records separate from financial booking states; private operations enforce actor permissions and audit fixed categories.

- Event support cases, consent, blocks and reviewed signals use private atomic audited operations with account RLS and database quotas; no case status silently moves money or overrides contract/availability guards.
- Event-support risk/reliability inputs use audited reviews, not unverified reports against their authors; pending weights and sanctions stay inert.
