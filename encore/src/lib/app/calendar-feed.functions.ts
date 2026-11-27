import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
export const rotateCalendarFeed = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ revoke: z.boolean() }))
  .handler(async ({ context, data }) => {
    const { enforceRateLimit } = await import("@/lib/rate-limit.server");
    await enforceRateLimit("auth", context.userId);
    const active = await context.supabase.rpc("encore_account_active");
    if (active.error || !active.data) throw new Error("Account unavailable.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.revoke) {
      const r = await supabaseAdmin
        .from("calendar_feed_keys")
        .delete()
        .eq("user_id", context.userId);
      if (r.error) throw new Error("Calendar access could not be revoked.");
      return { path: null };
    }
    const { hashCalendarToken, newCalendarToken } = await import("./calendar-feed.server");
    const token = newCalendarToken();
    const r = await supabaseAdmin.from("calendar_feed_keys").upsert({
      user_id: context.userId,
      token_hash: await hashCalendarToken(token),
      created_at: new Date().toISOString(),
    });
    if (r.error) throw new Error("Calendar link could not be created.");
    return { path: `/api/public/calendar?token=${token}` };
  });
