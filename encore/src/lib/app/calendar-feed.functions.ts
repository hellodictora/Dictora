import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { bookingCalendar } from "./mobile";

export const rotateCalendarFeed = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ revoke: z.literal(true) }))
  .handler(async ({ context }) => {
    const { supabasePublicConfigured } = await import("./sample-catalog");
    if (!supabasePublicConfigured()) throw new Error("Account unavailable.");
    const { enforceRateLimit } = await import("@/lib/rate-limit.server");
    await enforceRateLimit("auth", context.userId);
    const active = await context.supabase.rpc("encore_account_active");
    if (active.error || !active.data) throw new Error("Account unavailable.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const r = await supabaseAdmin
      .from("calendar_feed_keys")
      .delete()
      .eq("user_id", context.userId);
    if (r.error) throw new Error("Calendar access could not be revoked.");
    return { path: null };
  });

export const exportConfirmedCalendar = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabasePublicConfigured } = await import("./sample-catalog");
    if (!supabasePublicConfigured()) throw new Error("Calendar download is available once your account is connected.");
    const { enforceRateLimit } = await import("@/lib/rate-limit.server");
    await enforceRateLimit("auth", context.userId);
    const result = await context.supabase
      .from("bookings")
      .select("id,status,event_date,event_time,event_type,venue,packages(duration)")
      .eq("status", "confirmed")
      .order("event_date")
      .limit(200);
    if (result.error) throw new Error("Calendar could not be prepared.");
    const events = (result.data || []).flatMap((booking) => {
      const duration =
        booking.packages && !Array.isArray(booking.packages) ? Number(booking.packages.duration) : NaN;
      if (!booking.event_date || !booking.event_time || !Number.isFinite(duration)) return [];
      try {
        const ics = bookingCalendar({
          id: booking.id,
          status: booking.status,
          date: booking.event_date.slice(0, 10),
          time: booking.event_time.slice(0, 5),
          durationHours: duration,
          title: `Encore · ${booking.event_type}`,
          venue: booking.venue,
        });
        return [ics.slice(ics.indexOf("BEGIN:VEVENT"), ics.indexOf("END:VEVENT") + "END:VEVENT".length)];
      } catch {
        return [];
      }
    });
    return {
      ics: ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Encore//Confirmed bookings//EN", ...events, "END:VCALENDAR", ""].join(
        "\r\n",
      ),
    };
  });
