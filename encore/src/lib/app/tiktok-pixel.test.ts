import { expect, it } from "vitest";
import { startTikTokPixel } from "./tiktok-pixel";
it("never loads a pixel on private or identifying paths", () => {
  for (const path of ["/app/messages", "/app/bookings", "/app/artists/a-person"]) {
    const doc = document.implementation.createHTMLDocument();
    startTikTokPixel("MOCKPIXEL", path, { location: { search: "", hash: "" } } as Window, doc);
    expect(doc.querySelector("script")).toBeNull();
  }
});
it("grant loads once and withdrawal revokes rather than issuing events", () => {
  const doc = document.implementation.createHTMLDocument();
  const win = { location: { search: "", hash: "" } } as Window;
  const stop = startTikTokPixel("MOCKPIXEL", "/app/artists", win, doc);
  expect(doc.querySelectorAll("script")).toHaveLength(1);
  stop();
  const queue = (win as Window & { ttq: unknown[] }).ttq;
  expect(Array.from(queue)).toEqual([["holdConsent"], ["grantConsent"], ["revokeConsent"]]);
});
it("query strings prevent SDK activation", () => {
  const doc = document.implementation.createHTMLDocument();
  startTikTokPixel(
    "MOCKPIXEL",
    "/app",
    { location: { search: "?email=private", hash: "" } } as Window,
    doc,
  );
  expect(doc.querySelector("script")).toBeNull();
});
