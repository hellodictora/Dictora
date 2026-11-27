import { describe, it, expect } from "vitest";
import { bookingStates, canTransition, bookingPrice, signupSchema } from "./schemas";
describe("Encore foundation rules", () => {
  it("self signup permits client and artist but rejects ops and attorney", () => {
    for (const accountType of ["client", "artist"])
      expect(
        signupSchema.safeParse({
          email: "test@example.com",
          password: "long-test-password",
          displayName: "Test",
          accountType,
        }).success,
      ).toBe(true);
    for (const accountType of ["ops", "attorney"])
      expect(
        signupSchema.safeParse({
          email: "test@example.com",
          password: "long-test-password",
          displayName: "Test",
          accountType,
        }).success,
      ).toBe(false);
  });
  it("enforces the requested booking sequence", () => {
    const path = bookingStates.slice(0, -1);
    for (let i = 0; i < path.length - 1; i++) {
      const from = path[i],
        to = path[i + 1];
      if (from && to) expect(canTransition(from, to)).toBe(true);
    }
    expect(canTransition("requested", "confirmed")).toBe(false);
    expect(canTransition("completed", "cancelled")).toBe(false);
    expect(canTransition("cancelled", "quoted")).toBe(false);
    expect(canTransition("quoted", "cancelled")).toBe(true);
  });
  it("deducts attorney fees and has no VIP price modifier", () => {
    const price = { artistRate: 1000, encoreFee: 100, attorneyFee: 50, tax: 90, travel: 20 };
    for (const tier of ["Essential", "Signature", "Premier"])
      expect(bookingPrice({ ...price, ...{ tier } })).toEqual({ total: 1210, artistPayout: 950 });
    expect(() => bookingPrice({ ...price, attorneyFee: 1001 })).toThrow();
  });
});
