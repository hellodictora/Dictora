import { describe, expect, it } from "vitest";
import { policyEstimate } from "./pricing";
import {
  eventSchema,
  maskContact,
  paidOnEncore,
  profitEconomics,
  profitPolicySchema,
  hasActivePro,
} from "./profit";
const input = {
  rate: 1200,
  clientPercent: 10,
  artistPercent: 5,
  minimum: 25,
  attorney: 75,
  total: 1386,
  processingPercent: 2.9,
  processingFlat: 0.3,
};
describe("Encore profit rules", () => {
  const approved = {
    fee_percent: null,
    flat_fee: null,
    tax_percent: null,
    deposit_percent: 50,
    travel_rule: null,
    confirmed: false,
    profit_enabled: true,
    client_service_percent: 12,
    artist_fee_percent: 6,
    minimum_fee: null,
  };
  it("charges the owner-approved 12 percent even with pending minimum", () => {
    expect(policyEstimate(1500, approved).fee).toBe(180);
  });
  it("shows the approved provisional client subtotal", () => {
    expect(policyEstimate(1500, approved).subtotal).toBe(1680);
  });
  it("deducts the approved 6 percent artist fee", () => {
    expect(policyEstimate(1500, approved).artistFee).toBe(90);
  });
  it("shows provisional artist payout before pending legal fee", () => {
    expect(policyEstimate(1500, approved).provisionalPayout).toBe(1410);
  });
  it("calculates the 50 percent provisional signing deposit", () => {
    expect(policyEstimate(1500, approved).provisionalDeposit).toBe(840);
  });
  it("never finalizes pending tax and travel", () => {
    expect(policyEstimate(1500, approved)).toMatchObject({
      tax: null,
      travel: null,
      total: null,
      deposit: null,
    });
  });
  it("taxes only the client fee under profit pricing", () => {
    expect(policyEstimate(1500, { ...approved, tax_percent: 10 }).tax).toBe(18);
  });
  it("keeps VIP outside the client price calculation", () => {
    expect(policyEstimate(1500, { ...approved, ...{ vip: "Premier" } }).fee).toBe(180);
  });
  it("rejects expired or disabled Pro eligibility", () => {
    const now = Date.parse("2026-10-30");
    expect(hasActivePro([{ active: true, expires_at: "2026-10-29" }], now)).toBe(false);
    expect(hasActivePro([{ active: false, expires_at: "2027-10-30" }], now)).toBe(false);
    expect(hasActivePro([{ active: true, expires_at: "2027-10-30" }], now)).toBe(true);
  });
  it("uses new client fee in estimates without legacy fee defaults", () => {
    expect(
      policyEstimate(1200, {
        fee_percent: null,
        flat_fee: null,
        tax_percent: 5,
        deposit_percent: 30,
        travel_rule: "none",
        confirmed: true,
        profit_enabled: true,
        client_service_percent: 10,
        minimum_fee: 25,
      }),
    ).toMatchObject({ fee: 120, total: 1326, deposit: 397.8 });
  });
  it("separates client and artist fees", () => {
    expect(profitEconomics(input)).toMatchObject({
      clientFee: 120,
      artistFee: 60,
      revenue: 180,
      payout: 1065,
    });
  });
  it("does not retain a share of attorney fees", () => {
    expect(profitEconomics({ ...input, attorney: 900 }).revenue).toBe(180);
  });
  it("keeps unset fee policy pending", () => {
    expect(profitEconomics({ ...input, clientPercent: null }).revenue).toBeNull();
  });
  it("enforces the configured minimum", () => {
    expect(profitEconomics({ ...input, rate: 100 }).clientFee).toBe(25);
  });
  it("rounds processing costs to cents", () => {
    expect(profitEconomics(input).processing).toBe(40.49);
  });
  it("does not admit VIP discounts in policy input", () => {
    expect(
      profitPolicySchema.parse({
        clientServicePercent: 10,
        artistFeePercent: 5,
        proArtistFeePercent: null,
        instantPayoutPercent: null,
        minimumFee: 25,
        processingPercent: null,
        processingFlat: null,
        enabled: false,
        attorneyBilling: "deduct",
        counselConfirmed: false,
        vipDiscount: 99,
      }),
    ).not.toHaveProperty("vipDiscount");
  });
  it("masks email before payment", () => {
    expect(maskContact("Write jane@example.org")).toBe("Write [contact hidden]");
  });
  it("masks phone before payment", () => {
    expect(maskContact("Call (504) 555-0123")).not.toContain("555");
  });
  it("masks payment handles but not dollar amounts", () => {
    expect(maskContact("Venmo @jane and $PayJane or paypal.me/jane; $1200 quote")).not.toContain(
      "PayJane",
    );
    expect(maskContact("$1200 quote")).toBe("$1200 quote");
  });
  it("does not unlock contacts for signed contracts", () => {
    expect(paidOnEncore("signed")).toBe(false);
    expect(paidOnEncore("paid_deposit")).toBe(true);
  });
  it("requires at least one cart line", () => {
    expect(
      eventSchema.safeParse({
        name: "Jazz brunch",
        date: "2027-04-01",
        time: "12:00",
        venue: "Venue",
        guests: 20,
        preferences: "",
        packageIds: [],
        rentalIds: [],
        companyId: null,
        insurance: false,
        referralCode: "",
      }).success,
    ).toBe(false);
  });
});
