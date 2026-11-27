import { expect, it } from "vitest";
import { growthLink, shareDestination, attributionSchema } from "./growth";
it("adds attribution without dropping a founding invitation", () => {
  const u = new URL(
    growthLink("https://encore.example", "/founding-artists?invite=ABC", "whatsapp"),
  );
  expect(u.searchParams.get("invite")).toBe("ABC");
  expect(u.searchParams.get("utm_source")).toBe("whatsapp");
});
it("never shares private bookings or external destinations", () => {
  expect(() => growthLink("https://encore.example", "/app/bookings/123", "x")).toThrow();
  expect(() =>
    growthLink("https://encore.example", "https://evil.test/app/artists/test", "x"),
  ).toThrow();
});
it("uses deep links without automated WhatsApp sending", () => {
  expect(shareDestination("whatsapp", "https://encore.example/app/artists/a", "Artist")).toMatch(
    /^https:\/\/wa.me\//,
  );
  expect(shareDestination("instagram", "https://encore.example", "Artist")).toBeNull();
});
it("rejects personal data in attribution source", () => {
  expect(
    attributionSchema.safeParse({
      source: "someone@example.com",
      medium: "share",
      campaign: "encore",
      path: "/app/artists/jazz",
    }).success,
  ).toBe(false);
});
