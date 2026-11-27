import { afterEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  calls: [] as { path: string; method: string | undefined }[],
  rpc: [] as { name: string; data: unknown }[],
  conflict: false,
}));
vi.mock("./connector-runtime.server", () => ({
  callUserConnector: async (
    _user: string,
    _connector: string,
    path: string,
    init?: RequestInit,
  ) => {
    mocks.calls.push({ path, method: init?.method });
    if (!init?.method)
      return Response.json({
        items: [
          {
            id: "outside",
            start: { dateTime: "2026-11-08T10:00:00-06:00" },
            end: { dateTime: "2026-11-08T11:00:00-06:00" },
          },
        ],
        nextSyncToken: "fresh",
      });
    if (init.method === "PUT") return new Response(null, { status: 404 });
    return new Response(null, { status: 204 });
  },
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    rpc: async (name: string, data: unknown) => {
      mocks.rpc.push({ name, data });
      return { error: null, data: mocks.conflict ? "conflict" : "saved" };
    },
    from: (table: string) => {
      let action = "select";
      const q = {
        select: () => q,
        eq: () => q,
        not: () => q,
        or: () => q,
        order: () => q,
        delete: () => q,
        upsert: () => {
          action = "upsert";
          return q;
        },
        update: () => {
          action = "update";
          return q;
        },
        maybeSingle: async () => ({
          error: null,
          data:
            table === "encore_calendar_sync"
              ? action === "update"
                ? { sync_token: "old" }
                : { reconnect_required: false }
              : null,
        }),
        single: async () => ({ error: null, data: { id: "artist-one" } }),
        range: async () => ({
          error: null,
          data:
            table === "availability"
              ? [
                  {
                    booking_id: "00000000-0000-4000-8000-000000000001",
                    starts_at: "2026-11-08T16:00:00Z",
                    ends_at: "2026-11-08T17:00:00Z",
                    bookings: { status: "confirmed" },
                  },
                ]
              : table === "encore_calendar_exports"
                ? [
                    {
                      booking_id: "cancelled-booking",
                      external_id: "encorecancelled",
                      bookings: { status: "cancelled" },
                    },
                  ]
                : [],
        }),
        then: (resolve: (v: unknown) => unknown) => Promise.resolve({ error: null }).then(resolve),
      };
      return q;
    },
  },
}));
import { syncGoogleCalendar } from "./calendar-sync.server";
afterEach(() => {
  mocks.calls = [];
  mocks.rpc = [];
  mocks.conflict = false;
});
it("two-way calendar imports blocks exports confirmed bookings and removes cancelled mappings", async () => {
  expect(await syncGoogleCalendar("user-one")).toEqual({
    status: "synced",
    imported: 1,
    exported: 1,
    conflicts: 0,
  });
  expect(mocks.rpc[0]?.name).toBe("encore_apply_calendar_block");
  expect(mocks.calls.map((c) => c.method)).toEqual([undefined, "PUT", "POST", "DELETE"]);
});
it("reserved-booking conflicts are preserved rather than overwritten", async () => {
  mocks.conflict = true;
  expect((await syncGoogleCalendar("user-one")).status).toBe("conflicts");
  expect(mocks.rpc).toHaveLength(1);
});
