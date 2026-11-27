import { afterEach, describe, expect, it, vi } from "vitest";
import { callNvidia, NVIDIA_CONFIG } from "./nvidia.server";
import { defaultTask, roleForDesign } from "./encore-ai";

afterEach(() => vi.useRealTimers());
describe("Encore NVIDIA integration", () => {
  it("uses the requested NVIDIA endpoint and model for every task", async () => {
    const fetcher = vi.fn(
      async () =>
        new Response(JSON.stringify({ choices: [{ message: { content: "A grounded draft" } }] }), {
          status: 200,
        }),
    );
    for (const task of ["booking", "bio", "bid", "bookings", "contract", "attorney"] as const) {
      const result = await callNvidia(
        { task, prompt: "Prepare a draft" },
        "test-only-credential",
        fetcher,
      );
      expect(result).toEqual({ ok: true, text: "A grounded draft" });
    }
    expect(fetcher).toHaveBeenCalledTimes(6);
    for (const [url, init] of fetcher.mock.calls as unknown as [string, RequestInit][]) {
      expect(url).toBe("https://integrate.api.nvidia.com/v1/chat/completions");
      expect(JSON.parse(String(init.body)).model).toBe("nvidia/nemotron-3.5-lightning-30b-a3b");
      expect(JSON.parse(String(init.body)).chat_template_kwargs.enable_thinking).toBe(false);
    }
  });
  it("does not call NVIDIA when the key is missing", async () => {
    const fetcher = vi.fn();
    expect((await callNvidia({ task: "booking", prompt: "Wedding" }, undefined, fetcher)).ok).toBe(
      false,
    );
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("retries a transient rate limit once with bounded backoff", async () => {
    vi.useFakeTimers();
    const fetcher = vi.fn(async () => new Response("", { status: 429 }));
    const pending = callNvidia(
      { task: "booking", prompt: "Wedding" },
      "test-only-credential",
      fetcher,
    );
    await vi.advanceTimersByTimeAsync(600);
    expect(await pending).toEqual({
      ok: false,
      status: "rate_limited",
      error: "NVIDIA is receiving too many requests. Please wait a moment before trying again.",
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("never retries authentication failures", async () => {
    const fetcher = vi.fn(async () => new Response("", { status: 401 }));
    expect((await callNvidia({ task: "bio", prompt: "Bio" }, "test-only", fetcher)).ok).toBe(false);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("recovers from a transient service error", async () => {
    vi.useFakeTimers();
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(
        Response.json({ choices: [{ message: { content: "Recovered draft" } }] }),
      );
    const result = callNvidia({ task: "bio", prompt: "Bio" }, "test-only", fetcher);
    await vi.advanceTimersByTimeAsync(600);
    expect(await result).toEqual({ ok: true, text: "Recovered draft" });
  });
  it("clears timed-out requests with a friendly error", async () => {
    vi.useFakeTimers();
    const fetcher: typeof fetch = async (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
      });
    const pending = callNvidia(
      { task: "contract", prompt: "Summarize" },
      "test-only-credential",
      fetcher,
    );
    await vi.advanceTimersByTimeAsync(NVIDIA_CONFIG.timeoutMs);
    expect(await pending).toEqual({
      ok: false,
      status: "timeout",
      error: "NVIDIA took too long to respond. Please try again with a shorter request.",
    });
  });
  it("selects the artist helper in artist designs", () => {
    expect(defaultTask(roleForDesign("Encore Artist Portal"))).toBe("bio");
    expect(defaultTask(roleForDesign("Encore Artist Onboarding"))).toBe("bio");
  });
  it("selects operations summaries in ops designs", () => {
    expect(defaultTask(roleForDesign("Encore Ops Console"))).toBe("bookings");
    expect(defaultTask(roleForDesign("Encore Partner Console"))).toBe("bookings");
  });
});
