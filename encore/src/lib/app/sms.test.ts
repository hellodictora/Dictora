import { afterEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  phone: {
    phone_e164: "+15045550123",
    verified_at: "2026-11-07",
    stopped_at: null as string | null,
  },
  optIn: true,
  claim: null as { code: string } | null,
  updates: [] as unknown[],
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: (table: string) => {
      const q = {
        select: () => q,
        eq: () => q,
        maybeSingle: async () => ({
          error: null,
          data:
            table === "encore_phone_contacts"
              ? mocks.phone
              : table === "integration_preferences"
                ? { sms_opt_in: mocks.optIn }
                : { id: "notification", kind: "bookings" },
        }),
        insert: async () => ({ error: mocks.claim }),
        update: (value: unknown) => {
          mocks.updates.push(value);
          return q;
        },
        then: (resolve: (v: unknown) => unknown) => Promise.resolve({ error: null }).then(resolve),
      };
      return q;
    },
  },
}));
import { sendBookingSms } from "./sms.server";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  mocks.phone.stopped_at = null;
  mocks.optIn = true;
  mocks.claim = null;
  mocks.updates = [];
});
function setup() {
  vi.stubEnv("TWILIO_API_KEY", "mock-key");
  vi.stubEnv("LOVABLE_API_KEY", "mock-workspace");
  vi.stubEnv("TWILIO_SMS_FROM", "+15045550999");
}
it("no setup produces no outbound SMS", async () => {
  vi.stubEnv("TWILIO_API_KEY", "");
  const request = vi.fn();
  vi.stubGlobal("fetch", request);
  expect((await sendBookingSms("user", "notification")).status).toBe("setup_needed");
  expect(request).not.toHaveBeenCalled();
});
it("STOP suppression blocks automated SMS", async () => {
  setup();
  mocks.phone.stopped_at = "2026-11-07";
  const request = vi.fn();
  vi.stubGlobal("fetch", request);
  expect((await sendBookingSms("user", "notification")).status).toBe("suppressed");
  expect(request).not.toHaveBeenCalled();
});
it("SMS consent withdrawal blocks dispatch", async () => {
  setup();
  mocks.optIn = false;
  expect((await sendBookingSms("user", "notification")).status).toBe("suppressed");
});
it("duplicate notification delivery never sends twice", async () => {
  setup();
  mocks.claim = { code: "23505" };
  const request = vi.fn();
  vi.stubGlobal("fetch", request);
  expect((await sendBookingSms("user", "notification")).status).toBe("already_processed");
  expect(request).not.toHaveBeenCalled();
});
it("approved notification sends fixed text only", async () => {
  setup();
  const request = vi.fn().mockResolvedValue(new Response(null, { status: 201 }));
  vi.stubGlobal("fetch", request);
  expect((await sendBookingSms("user", "notification")).status).toBe("sent");
  expect(request.mock.calls[0]?.[1].body.get("Body")).toBe(
    "Encore: Your booking has an update. Open Encore to view it. Reply STOP to opt out.",
  );
  expect(mocks.updates).toContainEqual({ status: "sent" });
});
it("ambiguous timeout is recorded unknown and never automatically retried", async () => {
  setup();
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("timeout")));
  expect((await sendBookingSms("user", "notification")).status).toBe("unknown");
  expect(mocks.updates).toContainEqual({ status: "unknown" });
});
