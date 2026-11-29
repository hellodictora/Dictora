import { beforeEach, describe, expect, it } from "vitest";
import { correctEventProgress, saveEventProgress, readInquiryRequests, type SavedInquiry } from "./availability-inquiry";
import { eventProgressView, formatProgressTime } from "./event-progress";

const harbor: SavedInquiry = {
  inquiryKey: "harbor-progress",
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
  acceptedQuote: {
    id: "quote-harbor",
    version: 1,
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
  },
  agreements: [
    {
      id: "agreement-harbor-1",
      version: 1,
      issuedAt: "2026-11-29T18:00:00.000Z",
      issuedBy: "system",
      reviewer: "guest",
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
      deposit: null,
      balance: null,
      cancellation: null,
      payment: null,
      changes: [],
      signatures: [],
      sample: true,
    },
  ],
  agreedAgreementId: "agreement-harbor-1",
};

function stored() {
  return readInquiryRequests().find((item) => item.inquiryKey === harbor.inquiryKey);
}

describe("event progress", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem("encore-inquiry-requests", JSON.stringify([harbor]));
  });

  it("keeps one arrival when the phone retries the same attempt", () => {
    const offline = saveEventProgress("harbor-progress", "attempt-1", "arrived", new Date("2026-11-29T23:00:00.000Z"), false);
    expect(offline).toMatchObject({ saved: false, unsent: true, error: "This update is unsent.", settled: false, payoutReleased: false });
    expect(stored()?.progress).toBeUndefined();
    const saved = saveEventProgress("harbor-progress", "attempt-1", "arrived", new Date("2026-11-29T23:05:00.000Z"), true);
    const again = saveEventProgress("harbor-progress", "attempt-1", "arrived", new Date("2026-11-29T23:09:00.000Z"), true);
    const otherTap = saveEventProgress("harbor-progress", "attempt-2", "arrived", new Date("2026-11-29T23:10:00.000Z"), true);
    expect(saved.saved && again.saved && otherTap.saved).toBe(true);
    expect(stored()?.progress).toHaveLength(1);
    expect(stored()?.progress?.[0]).toMatchObject({ id: "attempt-1", step: "arrived", at: "2026-11-29T23:05:00.000Z" });
    expect(again.entry?.at).toBe("2026-11-29T23:05:00.000Z");
    expect(otherTap.entry?.at).toBe("2026-11-29T23:05:00.000Z");
    const time = formatProgressTime("2026-11-29T23:05:00.000Z", "America/Chicago");
    const artist = eventProgressView({
      service: "Ceremony strings",
      entries: stored()?.progress ?? [],
      viewer: "artist",
      timeZone: "America/Chicago",
    });
    const organizer = eventProgressView({
      service: "Ceremony strings",
      entries: stored()?.progress ?? [],
      viewer: "guest",
      timeZone: "America/Chicago",
    });
    expect(artist.action).toBe("Mark ready");
    expect(artist.latestTime).toBe(time);
    expect(organizer.latestStatus).toBe("Arrived");
    expect(organizer.latestTime).toBe(time);
    expect(organizer.action).toBeNull();
    expect(organizer.history.filter((item) => item.step === "arrived")).toHaveLength(1);
  });

  it("records completion without changing the agreed price or payment terms", () => {
    saveEventProgress("harbor-progress", "a", "arrived", new Date("2026-11-29T23:05:00.000Z"), true);
    saveEventProgress("harbor-progress", "b", "ready", new Date("2026-11-29T23:20:00.000Z"), true);
    const done = saveEventProgress("harbor-progress", "c", "complete", new Date("2026-11-29T23:40:00.000Z"), true);
    expect(done).toMatchObject({ saved: true, notice: "Performance saved.", settled: false, payoutReleased: false });
    const inquiry = stored();
    expect(inquiry?.acceptedQuote?.price).toBe(2400);
    expect(inquiry?.agreements?.[0]?.payment).toBeNull();
    expect(inquiry?.agreements?.[0]?.price).toBe(2400);
    expect(inquiry?.status).toBe("confirmed");
    expect(eventProgressView({
      service: "Photo & video",
      entries: [],
      viewer: "artist",
      timeZone: "America/Chicago",
    }).action).toBe("Mark arrived");
    expect(eventProgressView({
      service: "Photo & video",
      entries: [
        { id: "a", step: "arrived", at: "2026-11-29T23:05:00.000Z", actor: "Artist", correctedAt: null },
      ],
      viewer: "artist",
      timeZone: "America/Chicago",
    }).action).toBe("Mark ready to photograph");
  });

  it("keeps a corrected arrival in the history and asks for arrival again", () => {
    saveEventProgress("harbor-progress", "attempt-1", "arrived", new Date("2026-11-29T23:05:00.000Z"), true);
    const corrected = correctEventProgress("harbor-progress", "attempt-1", new Date("2026-11-29T23:06:00.000Z"), true);
    expect(corrected.saved).toBe(true);
    expect(stored()?.progress).toMatchObject([
      { id: "attempt-1", step: "arrived", at: "2026-11-29T23:05:00.000Z", correctedAt: "2026-11-29T23:06:00.000Z" },
    ]);
    const again = correctEventProgress("harbor-progress", "attempt-1", new Date("2026-11-29T23:07:00.000Z"), true);
    expect(again.entry?.correctedAt).toBe("2026-11-29T23:06:00.000Z");
    expect(eventProgressView({
      service: "Ceremony strings",
      entries: stored()?.progress ?? [],
      viewer: "artist",
      timeZone: "America/Chicago",
    })).toMatchObject({ latestStatus: null, action: "Mark arrived" });
    expect(saveEventProgress("harbor-progress", "ready-too-soon", "ready", new Date("2026-11-29T23:08:00.000Z"), true).error).toBe(
      "Save the current step first.",
    );
  });

  it("does not open progress before the booking is confirmed", () => {
    localStorage.setItem(
      "encore-inquiry-requests",
      JSON.stringify([{ ...harbor, status: "accepted", calendarSecured: false }]),
    );
    expect(saveEventProgress("harbor-progress", "attempt-1", "arrived", new Date(), true).error).toBe(
      "Event progress opens when the booking is confirmed.",
    );
  });
});
