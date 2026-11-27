import { describe, it, expect } from "vitest";
import { foundingFee, foundingSchemas, foundingChecklist } from "./founding";
describe("founding fee rules", () => {
  it("keeps the approved 6% when the founding fee is unset", () =>
    expect(foundingFee(6, null, "2027-11-07", new Date("2026-11-07"))).toBe(6));
  it("applies a configured reduced fee before expiry", () =>
    expect(foundingFee(6, 3, "2027-11-07", new Date("2026-11-07"))).toBe(3));
  it("returns to 6% at the 12-month anniversary", () =>
    expect(foundingFee(6, 3, "2027-11-07", new Date("2027-11-07"))).toBe(6));
  it("cannot raise an artist fee", () =>
    expect(foundingFee(6, 9, "2027-11-07", new Date("2026-11-07"))).toBe(6));
  it("limits invite use counts to 100", () =>
    expect(foundingSchemas.invite.safeParse({ label: "Venue", maxUses: 101 }).success).toBe(false));
  it("keeps payouts incomplete before Stripe", () =>
    expect(
      foundingChecklist({ bio: "A biography", media: [{}], packages: [{}] }, 1).filter(
        (v) => v.done,
      ).length,
    ).toBe(3));
});
