import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
export const verifyMyPhone = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      phone: z.string().regex(/^\+[1-9][0-9]{7,14}$/),
      code: z
        .string()
        .regex(/^\d{4,10}$/)
        .optional(),
    }),
  )
  .handler(async ({ context, data }) => {
    const active = await context.supabase.rpc("encore_account_active");
    if (active.error || !active.data) throw new Error("Account unavailable.");
    const { enforceRateLimit } = await import("@/lib/rate-limit.server");
    await enforceRateLimit("auth", context.userId);
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    if (data.code) {
      const challenge = await db
        .from("encore_phone_verifications")
        .select("phone_e164,expires_at")
        .eq("user_id", context.userId)
        .maybeSingle();
      if (
        challenge.error ||
        challenge.data?.phone_e164 !== data.phone ||
        Date.parse(challenge.data.expires_at) <= Date.now()
      )
        throw new Error("Request a fresh code first.");
    }
    const { twilioVerify } = await import("./phone-verification.server");
    const result = await twilioVerify(data.phone, data.code);
    if (result.status === "code_sent") {
      const saved = await db.from("encore_phone_verifications").upsert({
        user_id: context.userId,
        phone_e164: data.phone,
        expires_at: new Date(Date.now() + 600000).toISOString(),
      });
      if (saved.error) throw new Error("Verification could not start.");
    }
    if (result.status === "verified") {
      const saved = await db.rpc("encore_confirm_phone", {
        _user: context.userId,
        _phone: data.phone,
      });
      if (saved.error) throw new Error("Phone verification could not save.");
    }
    return result;
  });
