import { describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  signedIn: false,
  limited: false,
  provider: vi.fn(),
  quota: vi.fn(),
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: "auth" }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let protectedFn = false;
    const builder = {
      middleware: () => {
        protectedFn = true;
        return builder;
      },
      inputValidator: () => builder,
      handler:
        (fn: (args: { data: unknown; context: { userId: string } }) => unknown) =>
        async (data: unknown) => {
          if (protectedFn && !state.signedIn) throw new Error("Unauthorized");
          return fn({ data, context: { userId: "verified-account" } });
        },
    };
    return builder;
  },
}));
vi.mock("./rate-limit.server", () => ({
  enforceRateLimit: async (...args: unknown[]) => {
    state.quota(...args);
    if (state.limited) throw new Error("Slow down");
  },
}));
vi.mock("./nvidia.server", () => ({ callNvidia: state.provider, NVIDIA_CONFIG: {} }));
vi.mock("./ai/responses.server", () => ({ createResponsesCall: state.provider }));
import { generateEncoreDraft, getNvidiaConfiguration } from "./encore-ai.functions";
import { generateEventChecklist } from "./event-planning.functions";

describe("AI cost access", () => {
  it("hides NVIDIA configuration from signed-out visitors", async () => {
    state.signedIn = false;
    await expect(getNvidiaConfiguration()).rejects.toThrow("Unauthorized");
  });
  for (const [name, fn] of [
    ["NVIDIA", generateEncoreDraft],
    ["checklists", generateEventChecklist],
  ] as const) {
    it(`${name} rejects signed-out calls before spending credits`, async () => {
      state.signedIn = false;
      state.provider.mockClear();
      state.quota.mockClear();
      await expect(fn({ data: { task: "booking", prompt: "Event" } } as never)).rejects.toThrow(
        "Unauthorized",
      );
      expect(state.provider).not.toHaveBeenCalled();
      expect(state.quota).not.toHaveBeenCalled();
    });
    it(`${name} applies the existing account quota and fails closed`, async () => {
      state.signedIn = true;
      state.limited = true;
      state.provider.mockClear();
      state.quota.mockClear();
      await expect(fn({ data: {} } as never)).rejects.toThrow("Slow down");
      expect(state.quota).toHaveBeenCalledWith("ai", "verified-account");
      expect(state.provider).not.toHaveBeenCalled();
      state.limited = false;
    });
  }
});
