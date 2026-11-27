import { expect, it } from "vitest";
import { safeFunnelPath, scrubMonitoringEvent } from "./telemetry";
it("removes all personal error context", () => {
  const result = scrubMonitoringEvent({
    message: "email person@test.com",
    request: { headers: { Authorization: "secret" } },
    user: { email: "person@test.com" },
    extra: { body: "private" },
    exception: { values: [{ value: "private" }] },
  });
  expect(result.message).toBe("Encore application error");
  expect(result.request).toBeUndefined();
  expect(result.user).toBeUndefined();
  expect(result.extra).toBeUndefined();
  expect(result.exception).toBeUndefined();
});
it("records fixed funnel categories without artist IDs or queries", () => {
  expect(safeFunnelPath("/app/artists/private-name")).toBe("artist_profile");
  expect(safeFunnelPath("/app/messages")).toBeNull();
});
