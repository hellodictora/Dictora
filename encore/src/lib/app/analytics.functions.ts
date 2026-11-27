import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const captureConsentedScreen = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ screen: z.enum(["search", "artist_profile"]) }))
  .handler(async ({ context, data }) => {
    const { supabasePublicConfigured } = await import("./sample-catalog");
    if (!supabasePublicConfigured()) return { ok: false };
    const { enforceRateLimit } = await import("../rate-limit.server");
    await enforceRateLimit("anonymous", context.userId);
    const prefs = await context.supabase
      .from("integration_preferences")
      .select("analytics_consent")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (prefs.error || prefs.data?.analytics_consent !== true) return { ok: false };
    const { sendProductEvent } = await import("./product-analytics.server");
    await sendProductEvent(data.screen, context.userId);
    return { ok: true };
  });
