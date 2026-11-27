# Encore store listing kit — DRAFT, not submission-ready

## Proposed copy

- **App name:** Encore
- **Apple subtitle (27 characters):** New Orleans artists & events
- **Android short description:** Find New Orleans artists and plan live event bookings with Encore.
- **Primary category:** Lifestyle. Entertainment is an owner-review alternative.
- **Keywords (draft):** New Orleans,event,talent,artists,DJ,band,chef,mixologist,wedding,jazz,booking
- **Description:** Encore brings New Orleans event artists and clients together. Explore artist profiles and packages, save favorites, organize a multi-artist event, request quotes and keep conversations in one place. Artists can complete verification, manage availability and respond to opportunities. Clients and artists can follow contract review and booking progress. Founding Artists recruitment includes the first 100 approved numbered places; any reduced artist fee is announced when the owner configures it. Payments and email are coming at launch. Contract signing is unavailable until Encore’s approved legal and pricing terms are configured.

Do not advertise delivered push, Face ID, Apple Pay, Google Pay, offline access, live payments or guaranteed protection until actually enabled and device-verified. Rewrite launch-pending copy before the real launch, based on evidence.

## URLs

- Marketing: https://zipseed-project-maker.lovable.app/founding-artists
- Public app: https://zipseed-project-maker.lovable.app/app
- Privacy draft: https://zipseed-project-maker.lovable.app/app/legal/privacy
- Terms draft: https://zipseed-project-maker.lovable.app/app/legal/terms
- Deletion resource: https://zipseed-project-maker.lovable.app/account-deletion
- **Support URL/contact:** owner must provide a monitored support resource and contact. The deletion page is not a substitute for configured human follow-up. Do not submit with this pending.

Use the final owned production domain consistently in binary config, listings and associations after it is connected.

## Age/content questionnaire worksheet

Owner must complete the latest Apple and Google/IARC questionnaires truthfully; no age rating is assigned here.

- Artist media/listings, reviews and messages contain user-generated content; report/block/moderation behavior must be demonstrated.
- Burlesque artists may involve mature/suggestive themes; inspect actual images and apply accurate frequency/rating answers. Do not declare “none” from an empty test account.
- Mixologists/alcohol-related event services require review of alcohol references and any regional restrictions.
- No gambling or fictional violence feature is intentionally added, but actual catalog/Journal/UGC moderation must be reviewed.
- Digital purchases: Artist Pro purchase is hidden in native pending an IAP/Play Billing decision. Real-world payments not active yet.
- Confirm minimum user age, parental requirements and content filters with counsel; do not invent an age policy.

## Privacy/data inventory — owner and native SDK audit required

The draft `native-handoff/PrivacyInfo.xcprivacy` has empty collected/API entries **as a non-submittable skeleton**, not a declaration that nothing is collected. Replace these after final native SDK review; required-reason APIs need actual valid reasons from the current Apple list. Include all SDK manifests and inspect Xcode’s privacy report. Do not guess UserDefaults/file timestamp/API reason codes.

| Data                                              | Purpose/location                        | Disclosure review                                                  |
| ------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------ |
| Email, display name, auth identity                | Sign-in/profile; hosted auth            | Linked identity/contact info; anonymized on closure                |
| Artist bio, stage name, area, social links, media | Catalog and verification                | Public when published; artist-owned personal content               |
| Private ID/insurance documents                    | Artist verification, private storage    | Sensitive/user content, ops inspection, retention review           |
| Bookings, quotes, dates, venue, prices            | Real-world service transaction          | Purchases/user content; retained evidence                          |
| Contracts, signatures, typed name, trusted IP     | Agreement evidence                      | Sensitive legal/identifier data; counsel-approved retention needed |
| Messages, reviews, disputes, attachments          | Participant communication/moderation    | User content; never private lock-screen push text                  |
| Saved artists, preferences, reminders             | Personalization and opted-in reminders  | Usage/user preferences, some removed on closure                    |
| Device installation UUID and APNs/FCM token       | Optional device push                    | Identifiers linked to account; owner-scoped, revoked on closure    |
| Anonymous rate-limit hashes and diagnostics       | Safety/reliability                      | Operational identifiers; existing limited telemetry                |
| NVIDIA/AI Gateway prompt content                  | User-requested drafts                   | Third-party processing; user content and provider policies         |
| Payments/payout identity (future)                 | Stripe once connected                   | Future processor disclosures; no live payment collection claim     |
| Biometrics (future)                               | Local native authentication result only | Never collect templates; audit chosen SDK/session storage          |

No tracking SDK is intentionally introduced in Phase 8. This is not a blanket “no tracking/sharing” certification: audit hosting, map tile traffic, fonts, AI processors, SDKs and cookies before answering. Complete Apple privacy labels and Google Data safety separately; privacy manifests do not replace them. Review encryption/export compliance, geographic availability and permission wording.

## Reviewer notes and demo-account plan

**Do not submit now.** Hosted app/contract/legal/push/native-build prerequisites remain incomplete.

Before submission create stable, owner-controlled review accounts for client and artist; ops access only if explicitly needed for review, never a privileged public demo. Include prearranged nonfinancial demo bookings/messages/profile content and describe which flows are simulated versus live. Disable email/MFA dependence for reviewer access only through a reviewed limited account workflow, never by changing production auth security globally. Supply credentials in the store’s private review fields or approved secure channel—not this document or app source. Keep reviewer accounts during review, revoke afterwards and never reuse temporary development fixtures.

Explain real-world service payments, hidden Artist Pro purchase, optional permissions, deletion, account switching, hosted service dependence and the native features reviewers can exercise. Do not use pending payment/signing flows as purported working evidence. Attorney workspace is internal and not a “for attorneys” marketplace entry.

## Screenshot shot lists

Capture from actual **signed native builds**, current official required sizes, no browser chrome, no personal data or invented transactions. Match the release features and localization. Temporary web viewport captures below are layout evidence only, not native screenshots or submission assets.

### iPhone 6.9-inch

Verify current App Store Connect specs (typically 1320×2868 or accepted equivalent at submission): public catalog, artist/package profile with Founding badge only when real, multi-artist event summary, client booking timeline, messages, artist availability, optional notifications. Do not show active payments/signatures that are pending.

### iPad 13-inch

Verify current specs (typically 2064×2752 or accepted equivalent): spacious catalog/map, artist profile, event workspace, artist calendar. Only include iPad if the native binary supports it and layout/device testing passes. Do not stretch phone screenshots.

### Android phone

Capture 1080×2400 portrait (validate current Play size/aspect rules): catalog, artist profile, event cart, bookings/messages and artist workspace. Provide required high-resolution icon and feature graphic from brand assets after owner approval. No device frames or misleading claims.

Current real test-account viewport captures: `native-handoff/screenshots/`, marked web-only in their names. Development test accounts are removed after verification; these are not the review-account credentials.

## Official verification references

- Apple review rules: https://developer.apple.com/app-store/review/guidelines/
- Apple deletion: https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/
- Google deletion: https://support.google.com/googleplay/android-developer/answer/13327111
- Apple screenshots: https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/
- Google preview assets: https://support.google.com/googleplay/android-developer/answer/9866151
- Apple privacy labels: https://developer.apple.com/app-store/app-privacy-details/
- Google Data safety: https://support.google.com/googleplay/android-developer/answer/10787469

Owner must recheck these at submission; platform policy/requirements can change. No store acceptance guarantee is made.
