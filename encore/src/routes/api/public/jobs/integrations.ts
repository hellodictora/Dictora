import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
export const Route = createFileRoute("/api/public/jobs/integrations")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        const body = await request.json().catch(() => null);
        if (!body || body.kind !== "reconcile")
          return Response.json({ ok: false }, { status: 400 });
        const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
        const { syncGoogleCalendar } = await import("@/lib/app/calendar-sync.server");
        const { sendBookingSms } = await import("@/lib/app/sms.server");
        const escalated = await db.rpc("encore_escalate_support");
        if (escalated.error) return Response.json({ ok: false }, { status: 503 });
        const scores = await db.rpc("encore_refresh_scores");
        if (scores.error) return Response.json({ ok: false }, { status: 503 });
        const now = new Date();
        const seeded = await db
          .from("encore_integration_job_state")
          .upsert({ name: "reconcile" }, { onConflict: "name", ignoreDuplicates: true });
        if (seeded.error) return Response.json({ ok: false }, { status: 503 });
        const lease = await db
          .from("encore_integration_job_state")
          .update({ lease_until: new Date(now.getTime() + 180000).toISOString() })
          .eq("name", "reconcile")
          .or(`lease_until.is.null,lease_until.lt.${now.toISOString()}`)
          .select("calendar_cursor,sms_cursor,sms_id")
          .maybeSingle();
        if (lease.error) return Response.json({ ok: false }, { status: 503 });
        if (!lease.data) return Response.json({ ok: true, busy: true });
        try {
          let query = db
            .from("app_user_connections")
            .select("user_id")
            .eq("connector_id", "google_calendar")
            .order("user_id")
            .limit(10);
          if (lease.data.calendar_cursor) query = query.gt("user_id", lease.data.calendar_cursor);
          const connections = await query;
          if (connections.error) return Response.json({ ok: false }, { status: 503 });
          let calendars = 0,
            sms = 0;
          for (const c of connections.data) {
            const active = await db
              .from("profiles")
              .select("deleted_at")
              .eq("id", c.user_id)
              .maybeSingle();
            if (!active.data || active.data.deleted_at) continue;
            try {
              const result = await syncGoogleCalendar(c.user_id);
              if (result.status === "synced" || result.status === "conflicts") calendars++;
            } catch {
              /* Status-only response, no personal error context. */
            }
          }
          const calendarCursor =
            connections.data.length === 10 ? (connections.data.at(-1)?.user_id ?? null) : null;
          let smsCursor = lease.data.sms_cursor;
          let smsId = lease.data.sms_id;
          if (process.env["TWILIO_API_KEY"] && process.env["TWILIO_SMS_FROM"]) {
            let scan = db
              .from("notifications")
              .select("id,user_id,created_at")
              .in("kind", ["bookings", "contracts", "disputes"])
              .lte("created_at", now.toISOString())
              .order("created_at")
              .order("id")
              .limit(50);
            if (smsCursor && smsId)
              scan = scan.or(
                `created_at.gt.${smsCursor},and(created_at.eq.${smsCursor},id.gt.${smsId})`,
              );
            else scan = scan.gt("created_at", smsCursor ?? now.toISOString());
            const rows = await scan;
            if (rows.error) return Response.json({ ok: false }, { status: 503 });
            for (const n of rows.data) {
              try {
                if ((await sendBookingSms(n.user_id, n.id)).status === "sent") sms++;
              } catch {
                /* No private provider bodies in diagnostics. */
              }
            }
            const last = rows.data.at(-1);
            smsCursor = last?.created_at ?? now.toISOString();
            smsId = last?.id ?? null;
          }
          const saved = await db
            .from("encore_integration_job_state")
            .update({ calendar_cursor: calendarCursor, sms_cursor: smsCursor, sms_id: smsId })
            .eq("name", "reconcile");
          if (saved.error) return Response.json({ ok: false }, { status: 503 });
          return Response.json({ ok: true, calendars, sms, escalated: escalated.data });
        } finally {
          await db
            .from("encore_integration_job_state")
            .update({ lease_until: null })
            .eq("name", "reconcile");
        }
      },
    },
  },
});
