import { createFileRoute } from "@tanstack/react-router";
import { bookingCalendar } from "@/lib/app/mobile";
export const Route = createFileRoute("/api/public/calendar")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const headers = {
          "cache-control": "private, no-store",
          "referrer-policy": "no-referrer",
          "x-content-type-options": "nosniff",
        };
        const token = new URL(request.url).searchParams.get("token");
        if (!token || !/^[a-f0-9]{64}$/.test(token))
          return new Response("Calendar unavailable", { status: 404, headers });
        const { enforceRateLimit } = await import("@/lib/rate-limit.server");
        try {
          await enforceRateLimit("anonymous");
        } catch {
          return new Response("Please wait", { status: 429, headers });
        }
        const { hashCalendarToken } = await import("@/lib/app/calendar-feed.server");
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const feed = await supabaseAdmin
          .from("calendar_feed_keys")
          .select("user_id")
          .eq("token_hash", await hashCalendarToken(token))
          .maybeSingle();
        if (feed.error || !feed.data)
          return new Response("Calendar unavailable", { status: 404, headers });
        const profile = await supabaseAdmin
          .from("profiles")
          .select("deleted_at")
          .eq("id", feed.data.user_id)
          .maybeSingle();
        if (!profile.data || profile.data.deleted_at)
          return new Response("Calendar unavailable", { status: 404, headers });
        const owned = await supabaseAdmin
          .from("artists")
          .select("id")
          .eq("user_id", feed.data.user_id);
        if (owned.error) return new Response("Calendar unavailable", { status: 503, headers });
        const { allQueryRows } = await import("@/lib/app/pagination.server");
        const r = await allQueryRows(
          supabaseAdmin
            .from("bookings")
            .select("id,status,event_date,event_time,packages(duration)")
            .eq("status", "confirmed")
            .or(
              `client_id.eq.${feed.data.user_id}${owned.data.length ? `,artist_id.in.(${owned.data.map((a) => a.id).join(",")})` : ""}`,
            )
            .order("event_date")
            .order("id"),
        );
        if (r.error) return new Response("Calendar unavailable", { status: 503, headers });
        const events = (r.data || []).flatMap((b) => {
          if (!b.event_date || !b.event_time || !b.packages?.duration) return [];
          try {
            const ics = bookingCalendar({
              id: b.id,
              status: b.status,
              date: b.event_date.slice(0, 10),
              time: b.event_time.slice(0, 5),
              durationHours: b.packages.duration,
              title: "Encore booking",
              venue: "",
            });
            return [ics.slice(ics.indexOf("BEGIN:VEVENT"), ics.indexOf("END:VEVENT") + 10)];
          } catch {
            return [];
          }
        });
        return new Response(
          [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//Encore//Private availability//EN",
            ...events,
            "END:VCALENDAR",
            "",
          ].join("\r\n"),
          { headers: { ...headers, "content-type": "text/calendar; charset=utf-8" } },
        );
      },
    },
  },
});
