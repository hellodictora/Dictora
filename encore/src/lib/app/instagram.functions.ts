import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
async function active(context: {
  userId: string;
  supabase: import("@supabase/supabase-js").SupabaseClient<
    import("@/integrations/supabase/types").Database
  >;
}) {
  const r = await context.supabase.rpc("encore_account_active");
  if (r.error || !r.data) throw new Error("Account unavailable.");
  const { enforceRateLimit } = await import("@/lib/rate-limit.server");
  await enforceRateLimit("auth", context.userId);
}
export const startInstagram = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await active(context);
    const clientId = process.env["INSTAGRAM_APP_ID"],
      secret = process.env["INSTAGRAM_APP_SECRET"];
    if (!clientId || !secret || !process.env["APP_USER_CONNECTION_KEY_SECRET"])
      return { status: "setup_needed" as const };
    const redirect = new URL("/api/public/instagram-return", getRequest().url).href;
    const state = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    const { instagramAuthorization, hashOAuthState } = await import("./instagram.server");
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const r = await db.from("encore_instagram_oauth").upsert({
      user_id: context.userId,
      state_hash: await hashOAuthState(state),
      expires_at: new Date(Date.now() + 600000).toISOString(),
      return_url: redirect,
    });
    if (r.error) throw new Error("Instagram connection unavailable.");
    return {
      status: "authorize" as const,
      authorizationUrl: instagramAuthorization({ clientId, secret, redirect }, state),
    };
  });
export const completeInstagram = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({ state: z.string().regex(/^[a-f0-9]{64}$/), code: z.string().min(1).max(4096) }),
  )
  .handler(async ({ context, data }) => {
    await active(context);
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { hashOAuthState, exchangeInstagram } = await import("./instagram.server");
    const consumed = await db
      .from("encore_instagram_oauth")
      .delete()
      .eq("user_id", context.userId)
      .eq("state_hash", await hashOAuthState(data.state))
      .gt("expires_at", new Date().toISOString())
      .select("return_url")
      .maybeSingle();
    if (consumed.error || !consumed.data) throw new Error("Connection expired. Start again.");
    const clientId = process.env["INSTAGRAM_APP_ID"],
      secret = process.env["INSTAGRAM_APP_SECRET"];
    if (!clientId || !secret) throw new Error("Owner credentials pending.");
    const token = await exchangeInstagram(
      { clientId, secret, redirect: consumed.data.return_url },
      data.code,
    );
    const { encryptConnectionKey } = await import("./connection-key.server");
    const saved = await db.from("app_user_connections").upsert(
      {
        user_id: context.userId,
        connector_id: "instagram",
        provider_user_id: token.providerId,
        connection_key_ciphertext: await encryptConnectionKey(token.access_token),
        provider_expires_at: new Date(Date.now() + token.expires_in * 1000).toISOString(),
      },
      { onConflict: "user_id,connector_id" },
    );
    if (saved.error) throw new Error("Instagram could not save.");
    return { ok: true };
  });
export const listInstagram = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ cursor: z.string().max(2048).optional() }))
  .handler(async ({ context, data }) => {
    await active(context);
    const { instagramToken, instagramMedia } = await import("./instagram.server");
    const token = await instagramToken(context.userId);
    return token
      ? { status: "connected" as const, ...(await instagramMedia(token, data.cursor)) }
      : { status: "setup_needed" as const, media: [], cursor: null };
  });
export const importInstagram = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      ids: z
        .array(z.string().regex(/^\d{1,100}$/))
        .min(1)
        .max(20),
      cursor: z.string().max(2048).optional(),
    }),
  )
  .handler(async ({ context, data }) => {
    await active(context);
    const artist = await context.supabase
      .from("artists")
      .select("id")
      .eq("user_id", context.userId)
      .single();
    if (artist.error || !artist.data) throw new Error("Owned artist listing required.");
    const { instagramToken, instagramMedia } = await import("./instagram.server");
    const token = await instagramToken(context.userId);
    if (!token) throw new Error("Connect Instagram first.");
    const page = await instagramMedia(token, data.cursor);
    const selected = page.media.filter((m) => data.ids.includes(m.id));
    if (selected.length !== new Set(data.ids).size)
      throw new Error("Choose media from the current page.");
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const saved = await db.from("encore_external_media").upsert(
      selected.map((m) => ({
        user_id: context.userId,
        artist_id: artist.data.id,
        connector_id: "instagram",
        external_id: m.id,
        source_url: m.url,
        title: m.title,
        status: "pending",
      })),
      { onConflict: "artist_id,connector_id,external_id", ignoreDuplicates: true },
    );
    if (saved.error) throw new Error("Import could not save.");
    return { count: selected.length };
  });
export const disconnectInstagram = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await active(context);
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const r = await db
      .from("app_user_connections")
      .select("provider_user_id")
      .eq("user_id", context.userId)
      .eq("connector_id", "instagram")
      .maybeSingle();
    if (r.error) throw new Error("Disconnect unavailable.");
    if (r.data?.provider_user_id) {
      const confirmation = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("");
      const removed = await db.rpc("encore_delete_instagram_data", {
        _provider_user_id: r.data.provider_user_id,
        _confirmation_code: confirmation,
      });
      if (removed.error) throw new Error("Disconnect unavailable.");
    }
    return { ok: true };
  });
