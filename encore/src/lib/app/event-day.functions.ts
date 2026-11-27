import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { eventDaySchema } from "./event-day";
export const getEventDay = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ bookingId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const r = await context.supabase
      .from("encore_event_day_updates")
      .select("id,kind,note,created_at")
      .eq("booking_id", data.bookingId)
      .order("created_at")
      .order("id");
    if (r.error) throw new Error("Event timeline unavailable.");
    return r.data;
  });
export const recordEventDay = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(eventDaySchema)
  .handler(async ({ context, data }) => {
    const { enforceRateLimit } = await import("@/lib/rate-limit.server");
    await enforceRateLimit("messaging", context.userId);
    const r = await context.supabase.rpc("encore_event_day_update", {
      _booking: data.bookingId,
      _kind: data.kind,
      _note: data.note,
    });
    if (r.error) throw new Error("This update requires the confirmed booking’s participant.");
    return { id: r.data };
  });
