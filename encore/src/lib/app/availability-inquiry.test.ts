import { describe, expect, it } from "vitest";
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
  eventTimeLabel,
  mergeInquiryRequests,
  needsArtistReply,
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
});
