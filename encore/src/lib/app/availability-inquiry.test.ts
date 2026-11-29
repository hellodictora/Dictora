import { describe, expect, it } from "vitest";
import { agreementFromAcceptedQuote, proposeRevision } from "./agreement-review";
import { emptyOperations } from "./event-details";
import { directorySearchSchema } from "./artist-directory";
import {
  createInquiryInbox,
  editInquiry,
  inquiryReturnPath,
  returnPathCarriesDraft,
  rosterEvent,
  seedInquiry,
  startInquiry,
  appendInquiryMessage,
  artistNextStep,
  artistQueue,
  bookingStatusLabel,
  acceptPendingRevision,
  bookingSummary,
  bookingTurn,
  readInquiryRequests,
  saveInquiryEventDetails,
  composeQuote,
  currentQuote,
  decideQuoteAcceptance,
  draftFromQuote,
  eventTimeLabel,
  mergeInquiryRequests,
  needsArtistReply,
  openedQuoteNotice,
  quoteActionCopy,
  quoteState,
  quoteTotal,
  unknownTerms,
  validateInquiry,
  type SavedInquiry,
  type InquiryRecord,
} from "./availability-inquiry";

const harbor = {
  id: "11111111-1111-4111-8111-111111111111",
  slug: "quartet",
  stage_name: "Harbor Light Quartet",
  packageId: "22222222-2222-4222-8222-222222222222",
};

const rosterHref =
  "/app/artists?date=2027-06-12&where=Garden%20District&guests=75&guestsSet=true";

function harborRecord(guests = 80): InquiryRecord {
  const draft = editInquiry(startInquiry(harbor, rosterEvent(rosterHref), "key-harbor"), {
    guests,
    message: "Candlelit processional, please.",
  });
  const parsed = validateInquiry(draft);
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.record;
}

describe("availability inquiry", () => {
  it("treats the directory default of 1 guest as unknown and an entered count as chosen", () => {
    expect(rosterEvent("/app/artists?guests=1").guests).toBeNull();
    expect(rosterEvent("/app/artists?guests=1&guestsSet=true").guests).toBe(1);
    expect(rosterEvent(rosterHref)).toEqual({
      date: "2027-06-12",
      location: "Garden District",
      guests: 75,
    });
    expect(directorySearchSchema.parse({}).guestsSet).toBe(false);
    expect(directorySearchSchema.parse({ guests: 75, guestsSet: true }).guestsSet).toBe(true);
  });

  it("saves the edited count of 80 for Harbor Light Quartet from a signed-out preview", async () => {
    const inbox = createInquiryInbox();
    const record = harborRecord(80);
    const path = inquiryReturnPath(record.artistSlug);
    expect(path).toBe("/app/artists/quartet");
    expect(returnPathCarriesDraft(path, record)).toBe(false);
    expect(path.includes(record.message)).toBe(false);

    let deliveries = 0;
    const first = await inbox.submit(record, "sample", async () => {
      deliveries += 1;
      return { error: "sample mode has no recipient" };
    });
    const second = await inbox.submit(record, "sample", async () => {
      deliveries += 1;
      return { error: "sample mode has no recipient" };
    });

    expect(deliveries).toBe(0);
    expect(first.preview).toBe(true);
    expect(first.contacted).toBe(false);
    expect(first.notified).toBe(false);
    expect(first.accepted).toBe(false);
    expect(inbox.saved()).toEqual([
      expect.objectContaining({
        artistName: "Harbor Light Quartet",
        date: "2027-06-12",
        guests: 80,
        inquiryKey: "key-harbor",
      }),
    ]);
    expect(second.duplicate).toBe(true);
    expect(second.guests).toBe(80);
    expect(inbox.saved()).toHaveLength(1);
  });

  it("restores the edited draft after sign-in and starts over when the roster changes", () => {
    const roster = rosterEvent(rosterHref);
    const seeded = seedInquiry(harbor, roster, { resume: false, existing: null });
    const edited = editInquiry(seeded, { guests: 80, message: "ada@example.com" });
    const restored = seedInquiry(harbor, roster, { resume: true, existing: edited });
    expect(restored.guests).toBe(80);
    expect(restored.message).toContain("ada@");
    expect(restored.inquiryKey).toBe(edited.inquiryKey);
    expect(inquiryReturnPath(restored.artistSlug)).not.toContain("ada@");
    const reopened = seedInquiry(harbor, roster, { resume: false, existing: edited });
    expect(reopened.guests).toBe(80);
    const changed = seedInquiry(harbor, rosterEvent("/app/artists?guests=1"), {
      resume: false,
      existing: edited,
    });
    expect(changed.guests).toBeNull();
    expect(changed.inquiryKey).not.toBe(edited.inquiryKey);
  });

  it("asks for a guest count before it will save an unknown party", () => {
    const draft = startInquiry(
      harbor,
      rosterEvent("/app/artists?date=2027-06-12&where=Garden%20District&guests=1"),
    );
    const parsed = validateInquiry(draft);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toMatch(/guests/i);
  });

  it("keeps the draft when the recipient rejects it and accepts only a confirmed save", async () => {
    const inbox = createInquiryInbox();
    const record = harborRecord(80);
    const rejected = await inbox.submit(record, "connected", async () => ({
      error: "The network dropped the request.",
    }));
    expect(rejected.accepted).toBe(false);
    expect(rejected.error).toMatch(/network/i);
    expect(inbox.saved()).toHaveLength(0);

    const saved = await inbox.submit(record, "connected", async () => ({
      id: "booking-harbor",
      artistName: "Harbor Light Quartet",
      date: "2027-06-12",
      guests: 80,
      notified: false,
    }));
    expect(saved.accepted).toBe(true);
    expect(saved.notified).toBe(false);
    expect(saved.contacted).toBe(false);
    expect(saved.href).toBe("/app/bookings");
    expect(saved).toMatchObject({
      artistName: "Harbor Light Quartet",
      date: "2027-06-12",
      guests: 80,
    });

    const retry = await inbox.submit(record, "connected", async () => {
      throw new Error("deliver should not run again");
    });
    expect(retry.duplicate).toBe(true);
    expect(inbox.saved()).toHaveLength(1);
  });

  it("keeps one request with a request status, and reserves Confirmed for a confirmation", () => {
    const entry: SavedInquiry = {
      inquiryKey: "key-harbor",
      artistId: harbor.id,
      artistName: "Harbor Light Quartet",
      artistSlug: "quartet",
      guestName: "Guest",
      date: "2027-06-12",
      time: null,
      location: "Garden District",
      guests: 80,
      status: "requested",
      preview: true,
      messages: [],
    };
    const once = mergeInquiryRequests([], entry);
    const twice = mergeInquiryRequests(once, { ...entry, guests: 80 });
    expect(twice).toEqual([entry]);
    expect(bookingStatusLabel("requested")).toBe("Request");
    expect(bookingStatusLabel("confirmed")).toBe("Confirmed");
    expect(bookingStatusLabel("requested")).not.toBe("Confirmed");
  });

  it("shows each artist only their own request and keeps one reply on that inquiry", () => {
    const harborRequest: SavedInquiry = {
      inquiryKey: "key-harbor",
      artistId: harbor.id,
      artistName: "Harbor Light Quartet",
      artistSlug: "quartet",
      guestName: "Guest",
      date: "2027-06-12",
      time: null,
      location: "Garden District",
      guests: 80,
      status: "requested",
      preview: true,
      messages: [],
    };
    const celesteRequest: SavedInquiry = {
      ...harborRequest,
      inquiryKey: "key-celeste",
      artistId: "33333333-3333-4333-8333-333333333333",
      artistName: "Celeste Moreau",
      artistSlug: "celeste",
      date: "2027-07-04",
      guests: null,
    };
    const queue = artistQueue([harborRequest, celesteRequest], harbor.id);
    expect(queue.map((item) => item.inquiryKey)).toEqual(["key-harbor"]);
    expect(eventTimeLabel(queue[0]?.time ?? null)).toBe("Time to be confirmed");
    expect(queue[0]?.guests).toBe(80);
    expect(celesteRequest.guests).toBeNull();
    expect(artistNextStep(harborRequest)).toBe("Reply");

    const question = {
      id: "msg-1",
      at: "2026-11-29T18:00:00.000Z",
      from: "artist" as const,
      kind: "question" as const,
      body: "Does 6pm work?",
    };
    const once = appendInquiryMessage([harborRequest], "key-harbor", question);
    const twice = appendInquiryMessage(once, "key-harbor", question);
    expect(twice[0]?.messages).toEqual([question]);
    expect(needsArtistReply(twice[0]!)).toBe(false);
    expect(artistNextStep(twice[0]!)).toBe("Waiting on guest");

    const unavailable = appendInquiryMessage([harborRequest, celesteRequest], "key-celeste", {
      id: "msg-2",
      at: "2026-11-29T18:05:00.000Z",
      from: "artist",
      kind: "unavailable",
      body: "Booked that evening.",
    }, "unavailable");
    expect(artistQueue(unavailable, harbor.id)[0]?.messages).toEqual([]);
    expect(unavailable.find((item) => item.inquiryKey === "key-celeste")).toMatchObject({
      status: "unavailable",
      messages: [{ body: "Booked that evening." }],
    });
    expect(bookingStatusLabel("unavailable")).toBe("Unavailable");
    expect(bookingStatusLabel("unavailable")).not.toBe("Confirmed");
  });

  it("says the artist was notified only when delivery confirms it", async () => {
    const inbox = createInquiryInbox();
    const record = harborRecord(80);
    const told = await inbox.submit(
      { ...record, inquiryKey: "key-delivered" },
      "connected",
      async () => ({
        id: "booking-delivered",
        artistName: "Harbor Light Quartet",
        date: "2027-06-12",
        guests: 80,
        notified: true,
      }),
    );
    expect(told.notified).toBe(true);
    expect(told.accepted).toBe(true);
  });

  it("keeps the directory price out of the quote and blocks an older or expired version", () => {
    const now = new Date("2026-11-29T18:00:00.000Z");
    const first = composeQuote(
      {
        ...draftFromQuote(null),
        service: "Two-hour performance",
        start: "18:00",
        end: "20:00",
        timeZone: "America/Chicago",
        included: "Live string quartet",
        price: "2200",
        currency: "USD",
        overtimeNote: "After 8pm",
      },
      1,
      "quote-1",
      now,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.quote.setup).toBeNull();
    expect(first.quote.travel).toBeNull();
    expect(unknownTerms(first.quote).map((term) => term.label)).toEqual(["Overtime"]);
    expect(quoteTotal(first.quote)).toBe(2200);
    expect(quoteTotal(first.quote)).not.toBe(1100);

    const revised = composeQuote(
      {
        ...draftFromQuote(first.quote),
        overtimeNote: "",
        service: "Three-hour performance",
        end: "21:00",
        price: "3300",
      },
      2,
      "quote-2",
      now,
    );
    expect(revised.ok).toBe(true);
    if (!revised.ok) return;
    expect(revised.quote.overtime).toBeNull();
    const inquiry: SavedInquiry = {
      inquiryKey: "key-harbor",
      artistId: harbor.id,
      artistName: "Harbor Light Quartet",
      artistSlug: "quartet",
      guestName: "Guest",
      date: "2027-06-12",
      time: null,
      location: "New Orleans",
      guests: 75,
      status: "quoted",
      preview: true,
      directoryPrice: 1100,
      messages: [
        {
          id: "quote-1",
          at: "2026-11-29T18:00:00.000Z",
          from: "artist",
          kind: "quote",
          body: "Two-hour performance",
          quote: first.quote,
        },
        {
          id: "change",
          at: "2026-11-29T19:00:00.000Z",
          from: "guest",
          kind: "request",
          body: "Could we add an extra hour?",
        },
        {
          id: "quote-2",
          at: "2026-11-29T20:00:00.000Z",
          from: "artist",
          kind: "quote",
          body: "Three-hour performance",
          quote: revised.quote,
        },
      ],
    };
    expect(currentQuote(inquiry)?.id).toBe("quote-2");
    expect(quoteTotal(currentQuote(inquiry)!)).toBe(3300);
    expect(inquiry.directoryPrice).toBe(1100);
    expect(quoteState(inquiry, "quote-1", now)).toBe("superseded");
    expect(quoteState(inquiry, "quote-2", now)).toBe("current");
    expect(openedQuoteNotice(inquiry, "quote-1", now)).toBe(
      "You opened an earlier quote. This is the current quote.",
    );
    expect(needsArtistReply({ ...inquiry, messages: inquiry.messages.slice(0, 2) })).toBe(true);
    expect(artistNextStep({ ...inquiry, messages: inquiry.messages.slice(0, 2) })).toBe("Revise quote");
    const blocked = decideQuoteAcceptance([inquiry], inquiry.inquiryKey, "quote-1", now);
    expect(blocked.error).toBe("This quote was replaced. It cannot be accepted.");
    expect(blocked.records[0]?.status).toBe("quoted");
    const expired = {
      ...revised.quote,
      id: "quote-old",
      expiresAt: "2026-11-28T18:00:00.000Z",
    };
    const expiredInquiry = {
      ...inquiry,
      messages: [{ ...inquiry.messages[2]!, id: "quote-old", quote: expired }],
    };
    expect(quoteState(expiredInquiry, "quote-old", now)).toBe("expired");
    expect(decideQuoteAcceptance([expiredInquiry], inquiry.inquiryKey, "quote-old", now).error).toBe(
      "This quote expired. It cannot be accepted.",
    );
    const accepted = decideQuoteAcceptance([inquiry], inquiry.inquiryKey, "quote-2", now);
    expect(accepted.error).toBeNull();
    expect(accepted.records[0]?.acceptedQuoteId).toBe("quote-2");
    expect(accepted.records[0]?.acceptedQuote?.price).toBe(3300);
    expect(accepted.records[0]?.status).toBe("accepted");
    expect(bookingStatusLabel(accepted.records[0]!.status)).not.toBe("Confirmed");
    expect(quoteActionCopy()).toBe(
      "Accepting this quote does not take a payment and does not confirm the booking. The next step is the contract.",
    );
  });

  it("uses the accepted quote for the booking summary and names the pending step", () => {
    const now = new Date("2026-11-29T18:00:00.000Z");
    const first = composeQuote(
      {
        ...draftFromQuote(null),
        service: "Two-hour performance",
        start: "16:00",
        end: "18:00",
        timeZone: "America/Chicago",
        included: "Live string quartet",
        price: "1800",
        currency: "USD",
      },
      1,
      "quote-1",
      now,
    );
    const revised = composeQuote(
      {
        ...draftFromQuote(first.ok ? first.quote : null),
        service: "Ceremony strings",
        start: "18:00",
        end: "20:00",
        price: "2400",
      },
      2,
      "quote-2",
      now,
    );
    expect(first.ok && revised.ok).toBe(true);
    if (!first.ok || !revised.ok) return;
    const inquiry: SavedInquiry = {
      inquiryKey: "key-harbor",
      artistId: "artist-harbor",
      artistName: "Harbor Light Quartet",
      artistSlug: "quartet",
      guestName: "Guest",
      date: "2027-06-12",
      time: null,
      location: "The Roosevelt, New Orleans",
      guests: 75,
      status: "quoted",
      preview: true,
      messages: [
        {
          id: "quote-1",
          at: now.toISOString(),
          from: "artist",
          kind: "quote",
          body: "First",
          quote: first.quote,
        },
        {
          id: "quote-2",
          at: now.toISOString(),
          from: "artist",
          kind: "quote",
          body: "Revised",
          quote: revised.quote,
        },
      ],
    };
    const accepted = decideQuoteAcceptance([inquiry], inquiry.inquiryKey, "quote-2", now);
    const saved = accepted.records[0];
    expect(saved?.acceptedQuote?.id).toBe("quote-2");
    revised.quote.price = 1;
    expect(saved?.acceptedQuote?.price).toBe(2400);
    expect(saved).toBeTruthy();
    if (!saved) return;
    const guest = bookingSummary(saved, "guest");
    const artist = bookingSummary(saved, "artist");
    expect(guest?.artistName).toBe("Harbor Light Quartet");
    expect(guest?.dateLabel).toBe("Saturday, June 12, 2027");
    expect(guest?.timeLabel).toBe("6:00 PM–8:00 PM Central Time");
    expect(guest?.venue).toBe("The Roosevelt, New Orleans");
    expect(guest?.service).toBe("Ceremony strings");
    expect(guest?.total).toBe(2400);
    expect(guest?.turn.confirmed).toBe(false);
    expect(guest?.turn.step).toBe("Review agreement");
    expect(guest?.turn.sentence).toBe("You review the agreement next.");
    expect(guest?.turn.action).toBe("Review agreement");
    expect(artist?.turn.sentence).toBe("Waiting for guest review.");
    expect(artist?.turn.action).toBeNull();
    expect(artist?.turn.step).toBe("Review agreement");
    expect(artistNextStep(saved)).toBe("Waiting for guest review.");
    const later = appendInquiryMessage(
      [saved],
      saved.inquiryKey,
      {
        id: "quote-3",
        at: now.toISOString(),
        from: "artist",
        kind: "quote",
        body: "Later",
        quote: { ...revised.quote, id: "quote-3", version: 3, price: 9000 },
      },
      "quoted",
    );
    expect(later[0]?.status).toBe("accepted");
    expect(bookingSummary(later[0]!, "guest")?.total).toBe(2400);
    expect(bookingTurn("accepted", "guest", true).confirmed).toBe(false);
    expect(bookingTurn("paid_deposit", "artist", false).step).toBe("Confirm the time");
    expect(bookingTurn("confirmed", "guest", false).sentence).toBe("The time still needs to be confirmed.");
    expect(bookingTurn("confirmed", "artist", true)).toMatchObject({
      confirmed: true,
      step: "Booking confirmed.",
      sentence: "Booking confirmed.",
      action: null,
    });
  });

  it("keeps the agreed terms until a time change clears the calendar", () => {
    localStorage.clear();
    sessionStorage.clear();
    const now = new Date("2026-11-29T18:00:00.000Z");
    const agreed = agreementFromAcceptedQuote({
      inquiryKey: "key-harbor",
      service: "Ceremony strings",
      date: "2027-06-12",
      venue: "The Roosevelt, New Orleans",
      start: "18:00",
      end: "20:00",
      timeZone: "America/Chicago",
      setup: null,
      included: ["Live string quartet"],
      price: 2400,
      currency: "USD",
      now,
    });
    const pending = proposeRevision(agreed, "key-harbor", "21:00", 3000, now);
    const open = proposeRevision(agreed, "key-harbor", "19:00", 2400, now);
    expect(pending.ok && open.ok).toBe(true);
    if (!pending.ok || !open.ok) return;
    const quote = {
      id: "quote-2",
      version: 2,
      service: "Ceremony strings",
      start: "18:00",
      end: "20:00",
      timeZone: "America/Chicago",
      included: ["Live string quartet"],
      price: 2400,
      currency: "USD",
      expiresAt: null,
      setup: null,
      travel: null,
      overtime: null,
    };
    const harbor: SavedInquiry = {
      inquiryKey: "key-harbor",
      artistId: "artist-harbor",
      artistName: "Harbor Light Quartet",
      artistSlug: "quartet",
      guestName: "Guest",
      date: "2027-06-12",
      time: null,
      location: "The Roosevelt, New Orleans",
      guests: 75,
      status: "confirmed",
      preview: true,
      calendarSecured: true,
      messages: [],
      acceptedQuote: quote,
      agreements: [agreed, pending.version],
      agreedAgreementId: agreed.id,
      operations: emptyOperations(),
    };
    const otherAgreement = agreementFromAcceptedQuote({
      inquiryKey: "key-other",
      service: "Ceremony strings",
      date: "2027-06-12",
      venue: "The Roosevelt, New Orleans",
      start: "20:30",
      end: "22:00",
      timeZone: "America/Chicago",
      setup: null,
      included: ["Live string quartet"],
      price: 1800,
      currency: "USD",
      now,
    });
    const other: SavedInquiry = {
      ...harbor,
      inquiryKey: "key-other",
      guestName: "Bea",
      agreements: [otherAgreement],
      agreedAgreementId: otherAgreement.id,
      operations: emptyOperations(),
    };
    localStorage.setItem("encore-inquiry-requests", JSON.stringify([harbor, other]));
    expect(bookingSummary(readInquiryRequests()[0]!, "guest")).toMatchObject({
      timeLabel: "6:00 PM–8:00 PM Central Time",
      total: 2400,
    });
    const blocked = acceptPendingRevision("key-harbor");
    expect(blocked.error).toBe("This time is no longer open. Request another time.");
    expect(readInquiryRequests().find((item) => item.inquiryKey === "key-harbor")?.agreedAgreementId).toBe(agreed.id);
    const revised = readInquiryRequests().map((item) =>
      item.inquiryKey === "key-harbor" ? { ...item, agreements: [agreed, open.version] } : item,
    );
    localStorage.setItem("encore-inquiry-requests", JSON.stringify(revised));
    sessionStorage.removeItem("encore-inquiry-requests");
    expect(acceptPendingRevision("key-harbor").error).toBeNull();
    const confirmed = readInquiryRequests().find((item) => item.inquiryKey === "key-harbor");
    expect(confirmed?.agreedAgreementId).toBe(open.version.id);
    expect(bookingSummary(confirmed!, "guest")?.timeLabel).toBe("6:00 PM–7:00 PM Central Time");
    const parking = saveInquiryEventDetails("key-harbor", "guest", { parking: "Valet stays on Roosevelt Way." });
    expect(parking.error).toBeNull();
    expect(readInquiryRequests().find((item) => item.inquiryKey === "key-harbor")?.operations?.revisions).toEqual([]);
    const entrance = saveInquiryEventDetails("key-harbor", "guest", {
      entrance: "Service entrance C, 200 Girod Street, New Orleans, LA",
    });
    expect(entrance.error).toBeNull();
    expect(entrance.notice).toBe("This update is on the booking. Notifications are not connected.");
    expect(readInquiryRequests().find((item) => item.inquiryKey === "key-harbor")?.operations?.revisions).toMatchObject([
      { field: "Entrance", previous: "Not set", author: "Organizer", acknowledgedAt: null },
    ]);
  });
});
