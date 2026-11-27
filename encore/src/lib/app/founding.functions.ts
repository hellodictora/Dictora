import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import type { Json } from "@/integrations/supabase/types";
import { foundingSchemas, foundingPublicSchema } from "./founding";
export const getFoundingPublic = createServerFn({ method: "GET" }).handler(async () => {
  const { supabasePublicConfigured } = await import("./sample-catalog");
  if (!supabasePublicConfigured())
    return foundingPublicSchema.parse({
      filled: 0,
      remaining: 100,
      feePercent: null,
      artists: [],
    });
  const { enforceRateLimit } = await import("../rate-limit.server");
  await enforceRateLimit("anonymous");
  const { publicCatalogClient } = await import("./public-catalog.server");
  const r = await publicCatalogClient().rpc("encore_founding_public");
  if (r.error) throw new Error("Founding Artist spots could not load. Please try again.");
  return foundingPublicSchema.parse(r.data);
});
export const getRecruitment = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [applications, invites, summary, roles, artists, availability] = await Promise.all([
      context.supabase.from("founding_applications").select("*").order("created_at"),
      context.supabase.from("founding_invites").select("*").order("created_at"),
      context.supabase.rpc("encore_founding_public"),
      context.supabase.from("user_roles").select("role").eq("user_id", context.userId),
      context.supabase
        .from("artists")
        .select("id,stage_name,category,bio,media,packages(id)")
        .eq("user_id", context.userId),
      context.supabase.from("availability").select("id,artist_id").eq("state", "available"),
    ]);
    if ([applications, invites, summary, roles, artists, availability].some((r) => r.error))
      throw new Error("Recruitment could not load. Please try again.");
    return {
      userId: context.userId,
      applications: applications.data || [],
      invites: invites.data || [],
      summary: foundingPublicSchema.parse(summary.data),
      ops: roles.data?.some((r) => r.role === "ops") || false,
      artist: artists.data?.[0],
      availability: (availability.data || []).filter((v) =>
        artists.data?.some((a) => a.id === v.artist_id),
      ).length,
    };
  });
export const recruitmentAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const b = z
      .object({
        action: z.enum(["apply", "decide", "invite", "invite_disable", "fee"]),
        payload: z.unknown(),
      })
      .parse(input);
    return { action: b.action, payload: foundingSchemas[b.action].parse(b.payload) };
  })
  .handler(async ({ context, data }) => {
    const r = await context.supabase.rpc("encore_founding_action", {
      _action: data.action,
      _data: data.payload as Json,
    });
    if (r.error) throw new Error(r.error.message);
    return r.data;
  });
