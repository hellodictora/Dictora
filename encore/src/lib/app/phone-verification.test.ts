import { afterEach, expect, it, vi } from "vitest";
import { twilioVerify } from "./phone-verification.server";
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
function configure() {
  vi.stubEnv("TWILIO_API_KEY", "mock-key");
  vi.stubEnv("LOVABLE_API_KEY", "mock-workspace");
  vi.stubEnv("TWILIO_VERIFY_SERVICE_SID", "VA" + "a".repeat(32));
}
it("missing Verify setup sends no SMS", async () => {
  vi.stubEnv("TWILIO_VERIFY_SERVICE_SID", "");
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  expect((await twilioVerify("+15045550123")).status).toBe("setup_needed");
  expect(fetch).not.toHaveBeenCalled();
});
it("approval must match the challenged number", async () => {
  configure();
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(Response.json({ status: "approved", to: "+15045550999" })),
  );
  expect((await twilioVerify("+15045550123", "123456")).status).toBe("invalid_code");
});
it("provider-approved matching challenge verifies ownership", async () => {
  configure();
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(Response.json({ status: "approved", to: "+15045550123" })),
  );
  expect((await twilioVerify("+15045550123", "123456")).status).toBe("verified");
});
it("provider failures never verify a phone", async () => {
  configure();
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 429 })));
  await expect(twilioVerify("+15045550123", "123456")).rejects.toThrow("429");
});
