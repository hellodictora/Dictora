import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
export const syncMyGoogleCalendar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const active = await context.supabase.rpc("encore_account_active");
    const owned = await context.supabase
      .from("artists")
      .select("id")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (active.error || !active.data || owned.error || !owned.data)
      throw new Error("An active owned artist listing is required.");
    const { enforceRateLimit } = await import("@/lib/rate-limit.server");
    await enforceRateLimit("auth", context.userId);
    const { syncGoogleCalendar } = await import("./calendar-sync.server");
    return syncGoogleCalendar(context.userId);
  });
