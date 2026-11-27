import { describe, expect, it } from "vitest";
import {
  commercialMapStyle,
  consentAllows,
  integrationPreferenceSchema,
  localeMoney,
} from "./integrations";
import { mapResourcePath, rewriteMaptilerValue } from "./map-proxy.server";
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
  it("keeps the map key off the style the browser receives", () => {
    const key = "map-secret-value";
    const style = rewriteMaptilerValue({
      glyphs: `https://api.maptiler.com/fonts/{fontstack}/{range}.pbf?key=${key}`,
      sources: { base: { url: `https://api.maptiler.com/tiles/v3/tiles.json?key=${key}` } },
    });
    const body = JSON.stringify(style);
    expect(body).not.toContain(key);
    expect(body).toContain("/api/map/fonts/{fontstack}/{range}.pbf");
    expect(mapResourcePath("/tiles/v3/0/1/2.pbf")).toBe("/tiles/v3/0/1/2.pbf");
    expect(mapResourcePath("/../secrets")).toBeNull();
  });
});
