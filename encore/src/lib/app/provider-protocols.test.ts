import { expect, it } from "vitest";
import {
  externalCalendarBlock,
  inboundSmsAction,
  selectedTikTokVideos,
  verifyMetaDeletion,
  verifyTwilioWebhook,
} from "./provider-protocols.server";
it("STOP and alternate stop words suppress SMS but not arbitrary sentences", () => {
  for (const word of ["STOP", "STOPALL", "UNSUBSCRIBE", "QUIT", "REVOKE", " optout "])
    expect(inboundSmsAction(word)).toBe("stop");
  expect(inboundSmsAction("help")).toBe("help");
  expect(inboundSmsAction("Please stop by the venue")).toBe("message");
});
it("preserves Google's exclusive all-day end date", () => {
  expect(
    externalCalendarBlock({ id: "a", start: { date: "2026-10-21" }, end: { date: "2026-10-24" } }),
  ).toEqual({ externalId: "a", startDate: "2026-10-21", endDateExclusive: "2026-10-24" });
});
it("does not import Encore's own calendar events as duplicate blocks", () => {
  expect(
    externalCalendarBlock({
      id: "a",
      start: { date: "2026-10-21" },
      end: { date: "2026-10-24" },
      extendedProperties: { private: { encore_booking: "booking" } },
    }),
  ).toBeNull();
});
it("imports only selected TikTok video IDs on official origins", () => {
  expect(
    selectedTikTokVideos(
      [
        { id: "123", share_url: "https://www.tiktok.com/@artist/video/123" },
        { id: "456", share_url: "https://www.tiktok.com/@artist/video/456" },
      ],
      ["123"],
    ),
  ).toHaveLength(1);
  expect(() =>
    selectedTikTokVideos([{ id: "123", share_url: "https://evil.test/123" }], ["123"]),
  ).toThrow();
});
it("rejects unverified Meta deletion and Twilio callbacks", async () => {
  await expect(verifyMetaDeletion("invalid.signature", "test-secret")).rejects.toThrow();
  expect(
    await verifyTwilioWebhook(
      "https://encore.example/webhook",
      new URLSearchParams({ Body: "STOP" }),
      "bad",
      "test-secret",
    ),
  ).toBe(false);
});
it("validates signed Meta payloads and rejects tampering", async () => {
  const payload = btoa(JSON.stringify({ algorithm: "HMAC-SHA256", user_id: "123" }))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode("test-secret"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = btoa(
    String.fromCharCode(
      ...new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload))),
    ),
  )
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
  expect(await verifyMetaDeletion(sig + "." + payload, "test-secret")).toBe("123");
  await expect(verifyMetaDeletion(sig + "." + payload, "wrong-secret")).rejects.toThrow();
});
