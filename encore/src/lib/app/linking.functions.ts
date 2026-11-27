import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
/** Managed broker currently has no identity-link API. Never substitute sign-in or email matching. */
export const prepareIdentityLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({ provider: z.enum(["google", "apple"]), password: z.string().min(1).max(256) }),
  )
  .handler(async ({ context, data }) => {
    const active = await context.supabase.rpc("encore_account_active");
    if (active.error || !active.data) throw new Error("Account unavailable.");
    const { enforceRateLimit } = await import("@/lib/rate-limit.server");
    await enforceRateLimit("auth", context.userId);
    const verified = await context.supabase.auth.getUser();
    const user = verified.data.user;
    if (verified.error || !user?.email || !user.email_confirmed_at || user.id !== context.userId)
      throw new Error("A verified session is required.");
    const { createClient } = await import("@supabase/supabase-js");
    const url = process.env["SUPABASE_URL"],
      key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Account verification unavailable.");
    const auth = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
            headers.delete("Authorization");
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
    });
    const fresh = await auth.auth.signInWithPassword({
      email: user.email,
      password: data.password,
    });
    const now = Date.now();
    const { requireLinkSession } = await import("./linking-policy");
    try {
      requireLinkSession(
        {
          userId: context.userId,
          verifiedUserId: user.id,
          emailVerified: Boolean(user.email_confirmed_at),
          reauthenticatedUserId: fresh.error ? null : (fresh.data.user?.id ?? null),
          reauthenticatedAt: fresh.error ? null : now,
        },
        now,
      );
    } finally {
      if (fresh.data.session) await auth.auth.signOut({ scope: "local" });
    }
    return {
      status: "unsupported" as const,
      provider: data.provider,
      autoMergeByEmail: false as const,
    };
  });
