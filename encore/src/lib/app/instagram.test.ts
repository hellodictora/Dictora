import { expect, it, vi } from "vitest";
import {
  instagramAuthorization,
  exchangeInstagram,
  refreshInstagram,
  instagramMedia,
  hashOAuthState,
} from "./instagram.server";
const config = {
  clientId: "mock-client",
  secret: "mock-secret",
  redirect: "https://encore.example/api/public/instagram-return",
};
it("Instagram authorization binds state and the registered return URL", () => {
  const u = new URL(instagramAuthorization(config, "mock-state"));
  expect(u.searchParams.get("state")).toBe("mock-state");
  expect(u.searchParams.get("redirect_uri")).toBe(config.redirect);
  expect(u.searchParams.get("scope")).toBe("instagram_business_basic");
});
it("exchanges short-lived authorization for a long-lived server token", async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ access_token: "mock-short", user_id: "123" }))
    .mockResolvedValueOnce(Response.json({ access_token: "mock-long", expires_in: 5184000 }));
  expect(await exchangeInstagram(config, "mock-code", request)).toEqual({
    access_token: "mock-long",
    providerId: "123",
    expires_in: 5184000,
  });
  expect(request).toHaveBeenCalledTimes(2);
});
it("refreshes credentials with the provider-supported grant", async () => {
  const request = vi
    .fn()
    .mockResolvedValue(Response.json({ access_token: "mock-renewed", expires_in: 5184000 }));
  expect((await refreshInstagram("mock-old", request)).access_token).toBe("mock-renewed");
  expect(new URL(request.mock.calls[0]?.[0]).searchParams.get("grant_type")).toBe(
    "ig_refresh_token",
  );
});
it("refresh authentication failures require reconnect and never invent success", async () => {
  await expect(
    refreshInstagram("mock", vi.fn().mockResolvedValue(new Response(null, { status: 401 }))),
  ).rejects.toThrow("Reconnect");
});
it("media pagination returns source attribution without provider bodies", async () => {
  const request = vi.fn().mockResolvedValue(
    Response.json({
      data: [
        {
          id: "1",
          caption: "Jazz",
          permalink: "https://www.instagram.com/p/example/",
          media_type: "VIDEO",
        },
      ],
      paging: { cursors: { after: "next" }, next: "https://graph.instagram.com/next" },
    }),
  );
  expect(await instagramMedia("mock", undefined, request)).toEqual({
    media: [{ id: "1", title: "Jazz", url: "https://www.instagram.com/p/example/" }],
    cursor: "next",
  });
});
it("rejects untrusted media hosts", async () =>
  await expect(
    instagramMedia(
      "mock",
      undefined,
      vi.fn().mockResolvedValue(
        Response.json({
          data: [{ id: "1", permalink: "https://evil.example/p/1", media_type: "VIDEO" }],
        }),
      ),
    ),
  ).rejects.toThrow("Invalid"));
it("authorization state is stored as a deterministic irreversible hash", async () => {
  const state = "a".repeat(64);
  expect(await hashOAuthState(state)).not.toBe(state);
  expect(await hashOAuthState(state)).toHaveLength(64);
});
