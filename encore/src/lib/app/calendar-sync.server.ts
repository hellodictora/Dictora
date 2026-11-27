import { z } from "zod";
import { externalCalendarBlock } from "./provider-protocols.server";
type Call = (path: string, init?: RequestInit) => Promise<Response | null>;
export async function readGoogleChanges(call: Call, token?: string | null) {
  let page: string | undefined;
  let nextToken: string | undefined;
  const events: unknown[] = [];
  let reset = false;
  for (let n = 0; n < 100; n++) {
    const params = new URLSearchParams({
      maxResults: "100",
      singleEvents: "true",
      showDeleted: "true",
    });
    if (token && !reset) params.set("syncToken", token);
    if (page) params.set("pageToken", page);
    const r = await call(`/calendar/v3/calendars/primary/events?${params}`);
    if (!r) return { status: "setup_needed" as const, events: [], token: null, reset: false };
    if (r.status === 410 && !reset) {
      reset = true;
      page = undefined;
      events.length = 0;
      continue;
    }
    if (r.status === 401) {
      const body = (await r
        .clone()
        .json()
        .catch(() => null)) as { type?: unknown } | null;
      if (typeof body?.type === "string" && body.type.startsWith("credential_"))
        return { status: "reconnect_required" as const, events: [], token: null, reset: false };
      throw new Error("Calendar configuration unavailable (401).");
    }
    if (!r.ok) throw new Error(`Calendar unavailable (${r.status}).`);
    const body = z
      .object({
        items: z.array(z.unknown()).default([]),
        nextPageToken: z.string().optional(),
        nextSyncToken: z.string().optional(),
      })
      .parse(await r.json());
    events.push(...body.items);
    page = body.nextPageToken;
    nextToken = body.nextSyncToken;
    if (!page) return { status: "connected" as const, events, token: nextToken ?? null, reset };
  }
  throw new Error("Calendar has too many pages. Please narrow the calendar.");
}
export function calendarChange(value: unknown) {
  const deletion = z
    .object({ id: z.string().min(1).max(1024), status: z.literal("cancelled") })
    .safeParse(value);
  if (deletion.success) return { id: deletion.data.id, start: null, end: null };
  const block = externalCalendarBlock(value);
  if (!block) return null;
  if ("startsAt" in block)
    return { id: block.externalId, start: block.startsAt, end: block.endsAt };
  // All-day values remain dates until PostgreSQL converts local Chicago midnight.
  return {
    id: block.externalId,
    start: `${block.startDate} 00:00:00 America/Chicago`,
    end: `${block.endDateExclusive} 00:00:00 America/Chicago`,
  };
}
export async function syncGoogleCalendar(userId: string) {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const { callUserConnector } = await import("./connector-runtime.server");
  const existing = await db
    .from("encore_calendar_sync")
    .select("reconnect_required")
    .eq("user_id", userId)
    .maybeSingle();
  if (existing.error) throw new Error("Calendar unavailable.");
  if (existing.data?.reconnect_required)
    return { status: "reconnect_required" as const, imported: 0, exported: 0, conflicts: 0 };
  const now = new Date();
  const seeded = await db
    .from("encore_calendar_sync")
    .upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: true });
  if (seeded.error) throw new Error("Calendar unavailable.");
  const leased = await db
    .from("encore_calendar_sync")
    .update({ lease_until: new Date(now.getTime() + 180000).toISOString() })
    .eq("user_id", userId)
    .or(`lease_until.is.null,lease_until.lt.${now.toISOString()}`)
    .select("sync_token")
    .maybeSingle();
  if (leased.error) throw new Error("Calendar unavailable.");
  if (!leased.data) return { status: "busy" as const, imported: 0, exported: 0, conflicts: 0 };
  let imported = 0;
  let exported = 0;
  let conflicts = 0;
  try {
    const call: Call = (path, init) => callUserConnector(userId, "google_calendar", path, init);
    const changes = await readGoogleChanges(call, leased.data.sync_token);
    if (changes.status !== "connected") {
      await db
        .from("encore_calendar_sync")
        .update({ reconnect_required: changes.status === "reconnect_required" })
        .eq("user_id", userId);
      return { status: changes.status, imported, exported, conflicts };
    }
    if (changes.reset) {
      const cleared = await db.rpc("encore_clear_calendar_blocks", { _user: userId });
      if (cleared.error) throw new Error("Calendar reset unavailable.");
    }
    for (const value of changes.events) {
      const change = calendarChange(value);
      if (!change) continue;
      const r = await db.rpc("encore_apply_calendar_block", {
        _user: userId,
        _external: change.id,
        _start: change.start as string,
        _end: change.end as string,
      });
      if (r.error) throw new Error("Calendar block could not save.");
      if (r.data === "conflict") conflicts++;
      else imported++;
    }
    // Never advance past conflicts: retain the old token so conflicts are retried after resolution.
    const { allQueryRows } = await import("./pagination.server");
    const owned = await db.from("artists").select("id").eq("user_id", userId).single();
    if (!owned.data) throw new Error("Owned artist listing required.");
    const slots = await allQueryRows(
      db
        .from("availability")
        .select("booking_id,starts_at,ends_at,bookings(status)")
        .eq("artist_id", owned.data.id)
        .not("booking_id", "is", null)
        .order("id"),
    );
    if (slots.error) throw new Error("Booking calendar unavailable.");
    for (const slot of slots.data || []) {
      if (!slot.booking_id || slot.bookings?.status !== "confirmed") continue;
      const externalId = "encore" + slot.booking_id.replaceAll("-", "");
      const body = JSON.stringify({
        id: externalId,
        summary: "Encore booking",
        start: { dateTime: slot.starts_at },
        end: { dateTime: slot.ends_at },
        extendedProperties: { private: { encore_booking: slot.booking_id } },
      });
      let r = await call(`/calendar/v3/calendars/primary/events/${externalId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body,
      });
      if (r?.status === 404)
        r = await call("/calendar/v3/calendars/primary/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
        });
      if (!r?.ok && r?.status !== 409) throw new Error("Booking export unavailable.");
      const saved = await db
        .from("encore_calendar_exports")
        .upsert({ user_id: userId, booking_id: slot.booking_id, external_id: externalId });
      if (saved.error) throw new Error("Calendar mapping unavailable.");
      exported++;
    }
    const mappings = await allQueryRows(
      db
        .from("encore_calendar_exports")
        .select("booking_id,external_id,bookings(status)")
        .eq("user_id", userId)
        .order("booking_id"),
    );
    if (mappings.error) throw new Error("Calendar mapping unavailable.");
    for (const m of mappings.data || []) {
      if (m.bookings?.status === "confirmed") continue;
      const r = await call(
        `/calendar/v3/calendars/primary/events/${encodeURIComponent(m.external_id)}`,
        { method: "DELETE" },
      );
      if (!r?.ok && r?.status !== 404 && r?.status !== 410)
        throw new Error("Calendar removal unavailable.");
      await db
        .from("encore_calendar_exports")
        .delete()
        .eq("user_id", userId)
        .eq("booking_id", m.booking_id);
    }
    const saved = await db
      .from("encore_calendar_sync")
      .update({
        sync_token: conflicts ? leased.data.sync_token : changes.token,
        reconnect_required: false,
        last_synced_at: now.toISOString(),
      })
      .eq("user_id", userId);
    if (saved.error) throw new Error("Calendar status unavailable.");
    return {
      status: conflicts ? ("conflicts" as const) : ("synced" as const),
      imported,
      exported,
      conflicts,
    };
  } finally {
    await db.from("encore_calendar_sync").update({ lease_until: null }).eq("user_id", userId);
  }
}
