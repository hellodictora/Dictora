import { describe, it, expect } from "vitest";
import { safeReturnTo, policySchema, completeness, phaseThreeSchemas } from "./phase-three";
import { bookingPrice } from "./schemas";
describe("Phase 3 rules", () => {
  it("unknown policy stays nullable rather than inventing rates", () => {
    const p = policySchema.parse({
      feePercent: null,
      flatFee: null,
      taxPercent: null,
      attorneyFee: null,
      depositPercent: null,
      travelRule: "",
      cancellation: "",
      rider: "",
      liability: "",
      confirmed: false,
    });
    expect(p.feePercent).toBeNull();
    expect(p.depositPercent).toBeNull();
  });
  it("attorney fee is deducted from payout and never client total", () => {
    expect(
      bookingPrice({ artistRate: 1200, encoreFee: 100, attorneyFee: 75, tax: 90, travel: 20 }),
    ).toEqual({ total: 1410, artistPayout: 1125 });
  });
  it("electronic signature requires consent", () => {
    expect(
      phaseThreeSchemas.sign.safeParse({
        id: "11111111-1111-4111-8111-111111111111",
        version: 1,
        typedName: "Test Client",
        consent: false,
      }).success,
    ).toBe(false);
  });
  it("return destinations reject external URLs", () => {
    expect(safeReturnTo("https://evil.example/app")).toBe("/app");
    expect(safeReturnTo("//evil.example")).toBe("/app");
    expect(safeReturnTo("/app/artists/marlo?guests=50")).toBe("/app/artists/marlo?guests=50");
  });
  it("profile completeness reflects six concrete requirements", () => {
    expect(
      completeness({
        stageName: "Test Artist",
        bio: "a".repeat(50),
        category: "music",
        neighborhood: "Treme",
        media: [{}],
        packages: [{}],
      }),
    ).toBe(100);
    expect(completeness({})).toBe(0);
  });
});
