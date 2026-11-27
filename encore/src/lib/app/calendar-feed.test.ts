import { describe, expect, it } from "vitest";
import { hashCalendarToken, newCalendarToken } from "./calendar-feed.server";
describe("private calendar tokens", () => {
  it("uses unpredictable separate 256-bit tokens", () => {
    const a = newCalendarToken();
    expect(a).toMatch(/^[a-f0-9]{64}$/);
    expect(newCalendarToken()).not.toBe(a);
  });
  it("stores only one-way hashes", async () => {
    const token = newCalendarToken();
    const hash = await hashCalendarToken(token);
    expect(hash).not.toBe(token);
    expect(hash).toHaveLength(64);
    expect(await hashCalendarToken(token)).toBe(hash);
  });
});
