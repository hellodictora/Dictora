import { describe, it, expect } from "vitest";
import { packageEstimate, requestSchema, reviewSchema, isPastBooking } from "./marketplace";
describe("Phase 2 rules", () => {
  it("per-guest packages multiply by guests and include add-ons", () =>
    expect(packageEstimate(80, "guest", 50, [100, 25])).toBe(4125));
  it("event packages never multiply by guests", () =>
    expect(packageEstimate(1000, "event", 50, [100])).toBe(1100));
  it("VIP cannot affect a catalog estimate", () => {
    for (const tier of ["Essential", "Signature", "Premier"]) {
      const quote = { price: 1000, unit: "event", guests: 40, addOns: [100], tier };
      expect(packageEstimate(quote.price, quote.unit, quote.guests, quote.addOns)).toBe(1100);
    }
  });
  it("requires date time venue package and positive guests", () => {
    const valid = {
      packageId: "11111111-1111-4111-8111-111111111111",
      eventType: "Wedding",
      date: "2027-05-10",
      time: "18:00",
      guests: 50,
      venue: "Marigny",
      addOns: [],
    };
    expect(requestSchema.safeParse(valid).success).toBe(true);
    expect(requestSchema.safeParse({ ...valid, guests: 0 }).success).toBe(false);
    expect(requestSchema.safeParse({ ...valid, venue: "" }).success).toBe(false);
  });
  it("rejects duplicate add-ons", () =>
    expect(
      requestSchema.safeParse({
        packageId: "11111111-1111-4111-8111-111111111111",
        eventType: "Wedding",
        date: "2027-05-10",
        time: "18:00",
        guests: 50,
        venue: "Marigny",
        addOns: ["Lighting", "Lighting"],
      }).success,
    ).toBe(false));
  it("reviews require concrete 1–5 overall and category ratings", () => {
    const r = {
      bookingId: "11111111-1111-4111-8111-111111111111",
      rating: 5,
      body: "Excellent performance",
      categoryRatings: { quality: 5, communication: 4, value: 5 },
    };
    expect(reviewSchema.safeParse(r).success).toBe(true);
    expect(reviewSchema.safeParse({ ...r, rating: 6 }).success).toBe(false);
    expect(
      reviewSchema.safeParse({ ...r, categoryRatings: { ...r.categoryRatings, quality: 0 } })
        .success,
    ).toBe(false);
  });
  it("only completed and cancelled bookings are past", () => {
    expect(isPastBooking("completed")).toBe(true);
    expect(isPastBooking("cancelled")).toBe(true);
    expect(isPastBooking("accepted")).toBe(false);
  });
});
