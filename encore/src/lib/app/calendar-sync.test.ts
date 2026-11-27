import { expect, it, vi } from "vitest";
import { calendarChange, readGoogleChanges } from "./calendar-sync.server";
it("collects every Google event page before advancing the sync token", async () => {
  const call = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ items: [{ id: "one" }], nextPageToken: "page2" }))
    .mockResolvedValueOnce(Response.json({ items: [{ id: "two" }], nextSyncToken: "next" }));
  const result = await readGoogleChanges(call, "old");
  expect(result.events).toEqual([{ id: "one" }, { id: "two" }]);
  expect(result.token).toBe("next");
  expect(call.mock.calls[1]?.[0]).toContain("pageToken=page2");
});
it("expired sync tokens restart a full import", async () => {
  const call = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 410 }))
    .mockResolvedValueOnce(Response.json({ items: [], nextSyncToken: "fresh" }));
  expect((await readGoogleChanges(call, "expired")).reset).toBe(true);
  expect(call.mock.calls[1]?.[0]).not.toContain("syncToken");
});
it("cancelled events remove only their mapped block", () => {
  expect(calendarChange({ id: "deleted", status: "cancelled" })).toEqual({
    id: "deleted",
    start: null,
    end: null,
  });
});
it("all-day boundaries preserve Chicago calendar dates and exclusive end", () => {
  expect(
    calendarChange({ id: "all-day", start: { date: "2026-10-21" }, end: { date: "2026-10-24" } }),
  ).toEqual({
    id: "all-day",
    start: "2026-10-21 00:00:00 America/Chicago",
    end: "2026-10-24 00:00:00 America/Chicago",
  });
});
it("missing connections make no invented sync success", async () => {
  expect((await readGoogleChanges(async () => null)).status).toBe("setup_needed");
});
it("only per-user credential errors request reconnect", async () => {
  expect(
    (
      await readGoogleChanges(async () =>
        Response.json({ type: "credential_scopes_stale" }, { status: 401 }),
      )
    ).status,
  ).toBe("reconnect_required");
  await expect(
    readGoogleChanges(async () => Response.json({ type: "unauthorized" }, { status: 401 })),
  ).rejects.toThrow("401");
});
it("later provider failures never return a new sync token", async () => {
  const call = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ items: [], nextPageToken: "next" }))
    .mockResolvedValueOnce(new Response(null, { status: 503 }));
  await expect(readGoogleChanges(call)).rejects.toThrow("503");
});
