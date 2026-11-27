import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { deviceSchema, deletionSchema, bookingCalendar } from "./mobile";

export const getMobileSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const result = await context.supabase
      .from("mobile_devices")
      .select("id,installation_id,platform,enabled,preferences,updated_at")
      .eq("user_id", context.userId);
    if (result.error) throw new Error("Device settings could not load.");
    return { devices: result.data, pushStatus: "credentials_pending" as const };
  });
export const registerMobileDevice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(deviceSchema)
  .handler(async ({ context, data }) => {
    const result = await context.supabase.from("mobile_devices").upsert(
      {
        user_id: context.userId,
        installation_id: data.installationId,
        platform: data.platform,
        token: data.token,
        enabled: data.enabled,
        preferences: data.preferences,
      },
      { onConflict: "user_id,installation_id" },
    );
    if (result.error)
      throw new Error(
        result.error.message.includes("Slow down")
          ? "Slow down. Please wait before updating push settings."
          : "Device registration could not be saved.",
      );
    return { ok: true };
  });
export const revokeMobileDevice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ installationId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const result = await context.supabase
      .from("mobile_devices")
      .delete()
      .eq("user_id", context.userId)
      .eq("installation_id", data.installationId);
    if (result.error) throw new Error("Device could not be disconnected.");
    return { ok: true };
  });
export const exportBookingCalendar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const result = await context.supabase
      .from("bookings")
      .select("id,status,event_date,event_time,event_type,venue,packages(duration)")
      .eq("id", data.id)
      .single();
    if (result.error || !result.data) throw new Error("Booking unavailable.");
    const b = result.data;
    if (!b.event_date || !b.event_time || !b.packages?.duration)
      throw new Error("Booking details are not confirmed.");
    return {
      ics: bookingCalendar({
        id: b.id,
        status: b.status,
        date: b.event_date.slice(0, 10),
        time: b.event_time.slice(0, 5),
        durationHours: Number(b.packages.duration),
        title: `Encore · ${b.event_type}`,
        venue: b.venue,
      }),
    };
  });
export const closeEncoreAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(deletionSchema)
  .handler(async ({ context, data }) => {
    const { enforceRateLimit } = await import("../rate-limit.server");
    await enforceRateLimit("auth", context.userId);
    const { data: current, error } = await context.supabase.auth.getUser();
    if (error || current.user?.id !== context.userId || !current.user.email)
      throw new Error("Please sign in again before deleting your account.");
    const { publicCatalogClient } = await import("./public-catalog.server");
    const verifier = publicCatalogClient();
    const verify = await verifier.auth.signInWithPassword({
      email: current.user.email,
      password: data.password,
    });
    if (verify.error || verify.data.user?.id !== context.userId)
      throw new Error("Password was not accepted. Reset your password if you use magic links.");
    // Reauthentication only verifies ownership; do not leave its fresh session active.
    await verifier.auth.signOut({ scope: "local" });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Idempotent database closure denies old access tokens via restrictive RLS.
    // Keep the auth tombstone because profile/auth cascade would destroy retained evidence.
    const closed = await supabaseAdmin.rpc("encore_close_account", { _user: context.userId });
    if (closed.error) throw new Error("Account deletion could not start. Please try again.");
    const auth = await supabaseAdmin.auth.admin.updateUserById(context.userId, {
      email: `${context.userId}@deleted.invalid`,
      phone: "",
      password: crypto.randomUUID() + crypto.randomUUID(),
      ban_duration: "876000h",
      user_metadata: { account_deleted: true },
      app_metadata: { account_deleted: true },
    });
    if (auth.error)
      return {
        ok: false,
        closed: true,
        message:
          "Your Encore access is closed. Identity removal needs another attempt; contact Encore using the account deletion page.",
      };
    await supabaseAdmin
      .from("account_closures")
      .update({ auth_closed_at: new Date().toISOString() })
      .eq("user_id", context.userId);
    // Delete private onboarding objects through Storage API, never system-table writes.
    let storageComplete = true;
    for (const bucket of ["encore-private-documents", "encore-artist-media"]) {
      for (;;) {
        const files = await supabaseAdmin.storage.from(bucket).list(context.userId, { limit: 100 });
        if (files.error) {
          storageComplete = false;
          break;
        }
        const paths = files.data.filter((f) => f.id).map((f) => `${context.userId}/${f.name}`);
        if (!paths.length) break;
        const removed = await supabaseAdmin.storage.from(bucket).remove(paths);
        if (removed.error) {
          storageComplete = false;
          break;
        }
      }
    }
    if (storageComplete)
      await supabaseAdmin
        .from("account_closures")
        .update({ storage_closed_at: new Date().toISOString() })
        .eq("user_id", context.userId);
    return {
      ok: storageComplete,
      closed: true,
      message: storageComplete
        ? "Account closed and profile anonymized. Booking, contract and dispute evidence is retained pending the approved retention policy."
        : "Account closed. Some private files need follow-up removal; use the account deletion page to contact Encore.",
    };
  });
