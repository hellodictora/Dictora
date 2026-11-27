import { describe, expect, it } from "vitest";
import {
  commercialMapStyle,
  consentAllows,
  integrationPreferenceSchema,
  localeMoney,
} from "./integrations";
describe("integration safeguards", () => {
  const none = {
    locale: "en" as const,
    analytics_consent: false,
    marketing_consent: false,
    sms_opt_in: false,
  };
  it("never enables tracking or SMS without consent", () => {
    for (const channel of ["analytics", "marketing", "sms"] as const)
      expect(consentAllows(channel, none)).toBe(false);
  });
  it("requires separate marketing permission", () =>
    expect(consentAllows("marketing", { ...none, analytics_consent: true })).toBe(false));
  it("has no heavy-use OSM tile fallback without a commercial key", () =>
    expect(commercialMapStyle()).toBeNull());
  it("keeps active currency USD in both locales", () => {
    expect(localeMoney(1680, "en")).toBe("$1,680.00");
    expect(localeMoney(1680, "es")).toContain("1,680.00");
  });
  it("limits supported locale values", () =>
    expect(integrationPreferenceSchema.safeParse({ ...none, locale: "fr" }).success).toBe(false));
});
