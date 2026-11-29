import { describe, expect, it } from "vitest";
import {
  agreementDocument,
  agreementFacts,
  agreementFromAcceptedQuote,
  agreementToOpen,
  changeRequestBody,
  proposeRevision,
} from "./agreement-review";
import { composeQuote, decideQuoteAcceptance, draftFromQuote, type SavedInquiry } from "./availability-inquiry";

describe("agreement review", () => {
  it("keeps the accepted quote and sends an older link to the version awaiting approval", () => {
    const now = new Date("2026-11-29T18:00:00.000Z");
    const quote = composeQuote(
      {
        ...draftFromQuote(null),
        service: "Ceremony strings",
        start: "18:00",
        end: "20:00",
        timeZone: "America/Chicago",
        included: "Live string quartet",
        price: "2400",
        currency: "USD",
      },
      1,
      "quote-1",
      now,
    );
    expect(quote.ok).toBe(true);
    if (!quote.ok) return;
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
          body: "Quote",
          quote: quote.quote,
        },
      ],
    };
    const accepted = decideQuoteAcceptance([inquiry], inquiry.inquiryKey, "quote-1", now);
    const saved = accepted.records[0];
    expect(saved?.acceptedQuote?.price).toBe(2400);
    expect(saved?.acceptedQuote?.end).toBe("20:00");
    const first = saved?.agreements?.[0];
    expect(first?.version).toBe(1);
    expect(first?.sample).toBe(true);
    expect(first?.price).toBe(2400);
    expect(agreementFacts(first!).find((fact) => fact.label === "Deposit")?.value).toBe(
      "The agreement does not list this.",
    );
    expect(agreementFacts(first!).find((fact) => fact.label === "Cancellation")?.value).toBe(
      "The agreement does not list this.",
    );
    expect(agreementDocument(first!, "Harbor Light Quartet", "Guest")).toContain("SAMPLE");
    const request = changeRequestBody("Service hours", "Could we add one extra performance hour?");
    expect(request).toEqual({ body: "Service hours: Could we add one extra performance hour?" });
    const revised = proposeRevision(first!, inquiry.inquiryKey, "21:00", 3000, new Date("2026-11-29T19:00:00.000Z"));
    expect(revised.ok).toBe(true);
    if (!revised.ok) return;
    expect(saved?.acceptedQuote?.end).toBe("20:00");
    expect(revised.version.reviewer).toBe("guest");
    expect(revised.version.changes).toEqual([
      { field: "End time", from: "8:00 PM", to: "9:00 PM" },
      { field: "Price", from: "$2,400.00", to: "$3,000.00" },
    ]);
    expect(revised.version.signatures).toEqual([]);
    expect(first?.signatures).toEqual([]);
    const opened = agreementToOpen([first!, revised.version], first!.id);
    expect(opened.notice).toBe("You opened an earlier agreement. This is the version awaiting approval.");
    expect(opened.agreement?.id).toBe(revised.version.id);
    const signed = {
      ...revised.version,
      signatures: [
        { role: "guest" as const, name: "Guest", at: "2026-11-29T20:00:00.000Z" },
        { role: "artist" as const, name: "Harbor Light Quartet", at: "2026-11-29T20:05:00.000Z" },
      ],
    };
    expect(agreementToOpen([first!, signed], first!.id).agreement?.id).toBe(first!.id);
  });
});
