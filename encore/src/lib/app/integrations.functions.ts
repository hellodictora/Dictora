import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { integrationIds, integrationPreferenceSchema } from "./integrations";

export const getIntegrationWorkspace = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabasePublicConfigured } = await import("./sample-catalog");
    if (!supabasePublicConfigured()) {
      const { integrationPreferenceSchema } = await import("./integrations");
      return {
        ops: false,
        markets: [],
        preferences: integrationPreferenceSchema.parse({
          locale: "en",
          analytics_consent: false,
          marketing_consent: false,
          sms_opt_in: false,
        }),
        connections: [],
      };
    }
    const db = context.supabase;
    const [roles, prefs] = await Promise.all([
      db.from("user_roles").select("role").eq("user_id", context.userId),
      db
        .from("integration_preferences")
        .select("locale,analytics_consent,marketing_consent,sms_opt_in")
        .eq("user_id", context.userId)
        .maybeSingle(),
    ]);
    if (roles.error || prefs.error) throw new Error("Connection settings could not load.");
    const ops = roles.data.some((r) => r.role === "ops");
    const settings = ops ? await db.from("integration_settings").select("provider,enabled") : null;
    if (settings?.error) throw new Error("Connection settings could not load.");
    const markets = ops
      ? await db
          .from("encore_markets")
          .select("id,city,currency,time_zone,active")
          .order("city")
          .limit(100)
      : null;
    if (markets?.error) throw new Error("Markets could not load.");
    // Presence is not verification; never expose values, key fragments or raw errors.
    const configured: Record<string, boolean> = {
      instagram: Boolean(
        process.env["INSTAGRAM_APP_ID"] &&
        process.env["INSTAGRAM_APP_SECRET"] &&
        process.env["APP_USER_CONNECTION_KEY_SECRET"],
      ),
      tiktok: Boolean(process.env["TIKTOK_APP_USER_CONNECTOR_CLIENT_API_KEY"]),
      google_calendar: Boolean(process.env["GOOGLE_CALENDAR_APP_USER_CONNECTOR_CLIENT_API_KEY"]),
      twilio: Boolean(process.env["TWILIO_API_KEY"]),
      maptiler: Boolean(import.meta.env["VITE_MAPTILER_KEY"]),
      sentry: Boolean(process.env["SENTRY_DSN"]),
      posthog: Boolean(process.env["POSTHOG_API_KEY"]),
      meta_pixel: Boolean(import.meta.env["VITE_META_PIXEL_ID"]),
      tiktok_pixel: Boolean(import.meta.env["VITE_TIKTOK_PIXEL_ID"]),
      checkr: false,
      stripe_identity: false,
      stripe_tax: false,
    };
    return {
      ops,
      markets: markets?.data ?? [],
      preferences: integrationPreferenceSchema.parse(
        prefs.data ?? {
          locale: "en" as const,
          analytics_consent: false,
          marketing_consent: false,
          sms_opt_in: false,
        },
      ),
      connections: integrationIds.map((id) => ({
        id,
        configured: ops ? configured[id] : false,
        enabled: settings?.data?.some((s) => s.provider === id && s.enabled) ?? false,
        status: "setup_needed" as const,
      })),
    };
  });
export const saveMarket = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      city: z.string().trim().min(1).max(100),
      timeZone: z.string().min(1).max(100),
      active: z.boolean(),
    }),
  )
  .handler(async ({ context, data }) => {
    const { enforceRateLimit } = await import("@/lib/rate-limit.server");
    await enforceRateLimit("auth", context.userId);
    const r = await context.supabase.rpc("encore_set_market", {
      _city: data.city,
      _zone: data.timeZone,
      _active: data.active,
    });
    if (r.error)
      throw new Error(
        "Ops access is required. New cities must remain drafts and use a valid time zone.",
      );
    return { ok: true };
  });
export const saveIntegrationPreferences = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(integrationPreferenceSchema)
  .handler(async ({ context, data }) => {
    const r = await context.supabase
      .from("integration_preferences")
      .upsert({ ...data, user_id: context.userId, updated_at: new Date().toISOString() });
    if (r.error) throw new Error("Your preferences could not save.");
    return { ok: true };
  });
export const saveIntegrationSetting = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ provider: z.enum(integrationIds), enabled: z.boolean() }))
  .handler(async ({ context, data }) => {
    const r = await context.supabase.rpc("encore_integration_setting", {
      _provider: data.provider,
      _enabled: data.enabled,
    });
    if (r.error) throw new Error("Ops access and current legal acknowledgment are required.");
    return { ok: true };
  });
