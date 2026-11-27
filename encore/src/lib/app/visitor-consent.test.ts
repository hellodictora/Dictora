import { afterEach, expect, it, vi } from "vitest";
import { readVisitorConsent, writeVisitorConsent } from "./visitor-consent";
afterEach(() => vi.unstubAllGlobals());
it("never grants visitor tracking without explicit valid saved consent", () => {
  vi.stubGlobal("localStorage", { getItem: () => '{"analytics":true,"marketing":true}' });
  expect(readVisitorConsent()).toBeNull();
});
it("withdrawal stores both optional channels disabled", () => {
  const setItem = vi.fn();
  vi.stubGlobal("localStorage", { setItem });
  writeVisitorConsent({ version: 1, analytics: false, marketing: false });
  expect(JSON.parse(setItem.mock.calls[0]?.[1])).toEqual({
    version: 1,
    analytics: false,
    marketing: false,
  });
});
it("storage denial remains non-consent", () => {
  vi.stubGlobal("localStorage", {
    getItem: () => {
      throw new Error("Denied");
    },
  });
  expect(readVisitorConsent()).toBeNull();
});
