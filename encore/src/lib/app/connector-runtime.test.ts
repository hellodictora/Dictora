import { afterEach, expect, it, vi } from "vitest";
import { startConnector } from "./connector-runtime.server";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it("never starts consent without configured credentials", async () => {
  vi.stubEnv("TIKTOK_APP_USER_CONNECTOR_CLIENT_API_KEY", "");
  const mock = vi.fn();
  vi.stubGlobal("fetch", mock);
  expect(
    await startConnector(
      "opaque-user",
      "tiktok",
      "https://encore.example/api/public/connector-return",
    ),
  ).toEqual({ status: "setup_needed" });
  expect(mock).not.toHaveBeenCalled();
});
it("sends opaque authenticated identity and nested scopes to connector gateway", async () => {
  vi.stubEnv("TIKTOK_APP_USER_CONNECTOR_CLIENT_API_KEY", "test-client");
  vi.stubEnv("LOVABLE_API_KEY", "test-workspace");
  const mock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify({ authorization_url: "https://www.tiktok.com/auth" }), {
      status: 200,
    }),
  );
  vi.stubGlobal("fetch", mock);
  expect(
    (
      await startConnector(
        "opaque-user",
        "tiktok",
        "https://encore.example/api/public/connector-return",
      )
    ).status,
  ).toBe("authorize");
  const call = mock.mock.calls[0];
  if (!call?.[1]?.body) throw new Error("Gateway call missing.");
  const body = JSON.parse(call[1].body);
  expect(body.app_user_id).toBe("opaque-user");
  expect(body.credentials_configuration.scopes).toContain("video.list");
  expect(body.return_url).toBe("https://encore.example/api/public/connector-return");
});
