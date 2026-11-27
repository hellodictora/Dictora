import { describe, it, expect } from "vitest";
import { policyEstimate, availableOnDate } from "./pricing";
import { trustedSignatureIP } from "./signature-provenance";
import { applicationSchema } from "./phase-three";
import { collectSitemapRows } from "../sitemap-pagination";
describe("Phase 3 completion safeguards", () => {
  it("unset pricing shows pending totals and deposit", () => {
    expect(policyEstimate(1200, null)).toMatchObject({
      rate: 1200,
      fee: null,
      travel: null,
      tax: null,
      total: null,
      deposit: null,
    });
  });
  it("configured charges apply identically to every client", () => {
    const p = {
      fee_percent: 10,
      flat_fee: 25,
      tax_percent: 5,
      travel_rule: "flat:20",
      deposit_percent: 25,
      confirmed: true,
    };
    expect(policyEstimate(1200, p)).toMatchObject({
      rate: 1200,
      fee: 145,
      travel: 20,
      tax: 68.25,
      total: 1433.25,
      deposit: 358.31,
    });
  });
  it("unstructured travel policy cannot invent a monetary charge", () => {
    expect(
      policyEstimate(1200, {
        fee_percent: 0,
        flat_fee: 0,
        tax_percent: 0,
        deposit_percent: 0,
        travel_rule: "ask artist",
        confirmed: true,
      }).total,
    ).toBeNull();
  });
  it("incomplete onboarding drafts retain empty names and package fields", () => {
    expect(
      applicationSchema.parse({
        stageName: "",
        category: "music",
        bio: "",
        neighborhood: "",
        travelRadius: 0,
        bufferMinutes: 0,
        media: [],
        packages: [
          { name: "", price: 0, duration: 1, priceUnit: "event", inclusions: [], addOns: [] },
        ],
        step: 2,
        submit: false,
      }).step,
    ).toBe(2);
  });
  it("calendar excludes the next day at the exact Chicago midnight boundary", () => {
    const slot = {
      starts_at: "2027-05-10T05:00:00Z",
      ends_at: "2027-05-11T05:00:00Z",
      state: "available",
    };
    expect(availableOnDate([slot], "2027-05-10")).toBe(true);
    expect(availableOnDate([slot], "2027-05-11")).toBe(false);
  });
  it("a reservation overrides recurring availability", () => {
    const slots = [
      { starts_at: "2027-05-10T05:00:00Z", ends_at: "2027-05-11T05:00:00Z", state: "available" },
      { starts_at: "2027-05-10T20:00:00Z", ends_at: "2027-05-10T22:00:00Z", state: "booked" },
    ];
    expect(availableOnDate(slots, "2027-05-10")).toBe(false);
  });
  it("signature provenance never guesses from forwarded header lists", () => {
    expect(trustedSignatureIP("198.51.100.2")).toEqual({
      ip: "198.51.100.2",
      source: "cf-connecting-ip",
    });
    expect(trustedSignatureIP("198.51.100.2, 1.1.1.1").source).toBe("unavailable");
    expect(trustedSignatureIP(undefined).ip).toBe("unavailable");
  });
  it("sitemap collects every page including a final partial page", async () => {
    const offsets: number[] = [];
    const rows = await collectSitemapRows(async (offset) => {
      offsets.push(offset);
      return { data: offset === 0 ? [1, 2] : [3], error: null };
    }, 2);
    expect(rows).toEqual([1, 2, 3]);
    expect(offsets).toEqual([0, 2]);
  });
  it("a later sitemap page failure rejects the whole result", async () => {
    await expect(
      collectSitemapRows(
        async (offset) =>
          offset === 0
            ? { data: [1, 2], error: null }
            : { data: null, error: new Error("offline") },
        2,
      ),
    ).rejects.toThrow("Catalog unavailable");
  });
});
