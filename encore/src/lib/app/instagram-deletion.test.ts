import { expect, it, vi } from "vitest";
import { instagramDeletionRequest } from "./instagram-deletion.server";
async function signedRequest() {
  const payload = btoa(JSON.stringify({ algorithm: "HMAC-SHA256", user_id: "123456" }))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode("mock-secret"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = btoa(
    String.fromCharCode(
      ...new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload))),
    ),
  )
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
  return new Request("https://encore.example/api/public/instagram-deletion", {
    method: "POST",
    body: new URLSearchParams({ signed_request: `${signature}.${payload}` }),
  });
}
it("signed deletion removes provider-scoped data and returns an opaque status receipt", async () => {
  const remove = vi.fn().mockResolvedValue(undefined);
  const response = await instagramDeletionRequest(await signedRequest(), "mock-secret", remove);
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(remove).toHaveBeenCalledWith("123456", body.confirmation_code);
  expect(body.url).toBe(
    `https://encore.example/api/public/instagram-deletion?code=${body.confirmation_code}`,
  );
  expect(JSON.stringify(body)).not.toContain("123456");
});
it("invalid provider signatures never delete data", async () => {
  const remove = vi.fn();
  expect(
    (await instagramDeletionRequest(await signedRequest(), "wrong-secret", remove)).status,
  ).toBe(403);
  expect(remove).not.toHaveBeenCalled();
});
it("missing credentials fail closed", async () => {
  const remove = vi.fn();
  expect((await instagramDeletionRequest(await signedRequest(), undefined, remove)).status).toBe(
    503,
  );
  expect(remove).not.toHaveBeenCalled();
});
it("failed deletion never returns a successful receipt", async () => {
  expect(
    (
      await instagramDeletionRequest(await signedRequest(), "mock-secret", async () => {
        throw new Error("offline");
      })
    ).status,
  ).toBe(503);
});
