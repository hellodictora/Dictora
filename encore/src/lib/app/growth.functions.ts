import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { attributionSchema } from "./growth";
export const recordShareAttribution = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(attributionSchema)
  .handler(async ({ context, data }) => {
    const { enforceRateLimit } = await import("@/lib/rate-limit.server");
    await enforceRateLimit("auth", context.userId);
    const prefs = await context.supabase
      .from("integration_preferences")
      .select("analytics_consent")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (prefs.error) throw new Error("Preferences unavailable.");
    if (!prefs.data?.analytics_consent) return { recorded: false };
    const r = await context.supabase
      .from("encore_share_attribution")
      .insert({ ...data, user_id: context.userId });
    if (r.error) throw new Error("Attribution unavailable.");
    return { recorded: true };
  });
