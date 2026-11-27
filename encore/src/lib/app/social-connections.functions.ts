import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
const connector = z.enum(["tiktok", "google_calendar"]);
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
export const startSocialConnection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ connectorId: connector }))
  .handler(async ({ context, data }) => {
    await active(context);
    const request = getRequest();
    const origin = new URL(request.url).origin;
    const { startConnector } = await import("./connector-runtime.server");
    return startConnector(
      context.userId,
      data.connectorId,
      origin + "/api/public/connector-return",
    );
  });
export const completeSocialConnection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ connectorId: connector, code: z.string().min(1).max(4096) }))
  .handler(async ({ context, data }) => {
    await active(context);
    const workspace = process.env["LOVABLE_API_KEY"];
    if (!workspace) throw new Error("Connect in settings.");
    const r = await fetch(
      "https://connector-gateway.lovable.dev/api/v1/app-users/oauth2/exchange",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${workspace}`, "Content-Type": "application/json" },
        body: JSON.stringify({ code: data.code }),
        signal: AbortSignal.timeout(15000),
      },
    );
    if (!r.ok) throw new Error(`Connection failed (${r.status}).`);
    const body = z
      .object({ connector_id: connector, api_key: z.string().startsWith("lovack_") })
      .parse(await r.json());
    if (body.connector_id !== data.connectorId) throw new Error("Wrong connection returned.");
    const { encryptConnectionKey } = await import("./connection-key.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const saved = await supabaseAdmin.from("app_user_connections").upsert(
      {
        user_id: context.userId,
        connector_id: data.connectorId,
        connection_key_ciphertext: await encryptConnectionKey(body.api_key),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,connector_id" },
    );
    if (saved.error) throw new Error("Connection could not save.");
    if (data.connectorId === "google_calendar") {
      const reset = await supabaseAdmin
        .from("encore_calendar_sync")
        .upsert({ user_id: context.userId, reconnect_required: false, sync_token: null });
      if (reset.error) throw new Error("Calendar connection status could not save.");
    }
    return { ok: true };
  });
export const listTikTokVideos = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ cursor: z.number().int().min(0).optional() }))
  .handler(async ({ context, data }) => {
    await active(context);
    const { callUserConnector } = await import("./connector-runtime.server");
    const r = await callUserConnector(
      context.userId,
      "tiktok",
      "/video/list/?fields=id,title,share_url",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ max_count: 20, cursor: data.cursor }),
      },
    );
    if (!r) return { status: "setup_needed" as const, videos: [], cursor: 0, hasMore: false };
    if (!r.ok) throw new Error(`TikTok unavailable (${r.status}).`);
    const body = z
      .object({
        data: z.object({
          videos: z.array(
            z.object({ id: z.string(), title: z.string().optional(), share_url: z.string().url() }),
          ),
          cursor: z.number(),
          has_more: z.boolean(),
        }),
      })
      .parse(await r.json());
    return {
      status: "connected" as const,
      videos: body.data.videos,
      cursor: body.data.cursor,
      hasMore: body.data.has_more,
    };
  });
export const importTikTokVideos = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      ids: z
        .array(z.string().regex(/^\d{1,100}$/))
        .min(1)
        .max(20),
      cursor: z.number().int().min(0).optional(),
    }),
  )
  .handler(async ({ context, data }) => {
    await active(context);
    const artist = await context.supabase
      .from("artists")
      .select("id")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (artist.error || !artist.data) throw new Error("An owned artist listing is required.");
    const artistId = artist.data.id;
    const { callUserConnector } = await import("./connector-runtime.server");
    const r = await callUserConnector(
      context.userId,
      "tiktok",
      "/video/list/?fields=id,title,share_url",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ max_count: 20, cursor: data.cursor }),
      },
    );
    if (!r) throw new Error("Connect TikTok first.");
    if (!r.ok) throw new Error(`TikTok unavailable (${r.status}).`);
    const body = z
      .object({ data: z.object({ videos: z.array(z.unknown()) }) })
      .parse(await r.json());
    const { selectedTikTokVideos } = await import("./provider-protocols.server");
    const selected = selectedTikTokVideos(body.data.videos, data.ids);
    if (selected.length !== data.ids.length)
      throw new Error("Choose videos from the current page.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const saved = await supabaseAdmin.from("encore_external_media").upsert(
      selected.map((v) => ({
        user_id: context.userId,
        artist_id: artistId,
        connector_id: "tiktok",
        external_id: v.externalId,
        source_url: v.url,
        title: v.title,
        status: "pending",
      })),
      { onConflict: "artist_id,connector_id,external_id", ignoreDuplicates: true },
    );
    if (saved.error) throw new Error("Media could not save.");
    return { count: selected.length, status: "pending_review" as const };
  });
export const disconnectSocialConnection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ connectorId: connector }))
  .handler(async ({ context, data }) => {
    await active(context);
    const { getUserConnection } = await import("./connection-key.server");
    const key = await getUserConnection(context.userId, data.connectorId);
    if (key) {
      const workspace = process.env["LOVABLE_API_KEY"];
      if (!workspace) throw new Error("Connection unavailable.");
      const r = await fetch("https://connector-gateway.lovable.dev/api/v1/app-users/connection", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${workspace}`,
          "X-Connection-Api-Key": key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ connector_id: data.connectorId }),
        signal: AbortSignal.timeout(15000),
      });
      if (!r.ok) throw new Error(`Disconnect failed (${r.status}).`);
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.connectorId === "google_calendar") {
      const clear = await supabaseAdmin.rpc("encore_clear_calendar_blocks", {
        _user: context.userId,
      });
      if (clear.error) throw new Error("Calendar blocks could not disconnect.");
      const state = await supabaseAdmin
        .from("encore_calendar_sync")
        .delete()
        .eq("user_id", context.userId);
      if (state.error) throw new Error("Calendar state could not disconnect.");
    }
    const media = await supabaseAdmin
      .from("encore_external_media")
      .delete()
      .eq("user_id", context.userId)
      .eq("connector_id", data.connectorId);
    if (media.error) throw new Error("Media removal failed.");
    const deleted = await supabaseAdmin
      .from("app_user_connections")
      .delete()
      .eq("user_id", context.userId)
      .eq("connector_id", data.connectorId);
    if (deleted.error) throw new Error("Connection removal failed.");
    return { ok: true };
  });
