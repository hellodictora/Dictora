import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { grantRoleSchema, profileSchema } from "./schemas";
import { z } from "zod";
export const getAppContext = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabasePublicConfigured, sampleAccount } = await import("./sample-catalog");
    if (!supabasePublicConfigured()) return sampleAccount();
    const [profile, roles, artist] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("id,display_name,avatar_url,preferences")
        .eq("id", context.userId)
        .single(),
      context.supabase.from("user_roles").select("role").eq("user_id", context.userId),
      context.supabase
        .from("artists")
        .select("id,stage_name,slug")
        .eq("user_id", context.userId)
        .maybeSingle(),
    ]);
    if (profile.error || roles.error || artist.error)
      throw new Error("Your Encore account could not load. Please try again.");
    const [documents, acceptances] = await Promise.all([
      context.supabase.from("legal_document_versions").select("slug,version,draft"),
      context.supabase
        .from("legal_acceptances")
        .select("document_slug,version")
        .eq("user_id", context.userId),
    ]);
    if (documents.error || acceptances.error || documents.data.length !== 5)
      throw new Error("Legal records could not load. Please try again.");
    const applicable = documents.data.filter(
      (d) => d.slug !== "artist-agreement" || roles.data?.some((r) => r.role === "artist"),
    );
    const legalPending = applicable.some(
      (d) => !acceptances.data.some((a) => a.document_slug === d.slug && a.version === d.version),
    );
    return {
      profile: profile.data,
      roles: (roles.data || []).map((r) => r.role),
      artist: artist.data,
      userId: context.userId,
      legalVersions: applicable,
      legalPending,
    };
  });
export const getCatalog = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabasePublicConfigured, sampleBrowse } = await import("./sample-catalog");
    if (!supabasePublicConfigured()) return sampleBrowse().artists;
    const { allQueryRows } = await import("./pagination.server");
    const result = await allQueryRows(
      context.supabase
        .from("artists")
        .select(
          "id,slug,stage_name,category,neighborhood,bio,headline,verified,tier,rating,media,packages(id,name,duration,price,price_unit,inclusions,add_ons)",
        )
        .order("stage_name")
        .order("id"),
    );
    if (result.error || !result.data) throw new Error("Artists could not load. Please try again.");
    const featured = await context.supabase.rpc("encore_featured_artists");
    if (featured.error) throw new Error("Artist placement could not load.");
    const { resolveCatalogMedia } = await import("./catalog-media.server");
    return resolveCatalogMedia(
      context.supabase,
      result.data.map((a) => ({
        ...a,
        featured: featured.data?.some((v) => v.artist_id === a.id) || false,
      })),
    );
  });
export const getArtist = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ slug: z.string().min(1).max(100) }))
  .handler(async ({ context, data }) => {
    const result = await context.supabase
      .from("artists")
      .select(
        "id,slug,stage_name,category,neighborhood,bio,headline,verified,tier,rating,media,packages(id,name,duration,price,price_unit,inclusions,add_ons)",
      )
      .eq("slug", data.slug)
      .maybeSingle();
    if (result.error) throw new Error("Artist could not load.");
    return result.data;
  });
export const getActivity = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabasePublicConfigured, sampleActivity } = await import("./sample-catalog");
    if (!supabasePublicConfigured()) return sampleActivity();
    const [bookings, gigs, bids, threads, notifications, contracts, wishlists, vip] =
      await Promise.all([
        context.supabase
          .from("bookings")
          .select("id,event_type,event_date,venue,status,total,artists(stage_name)"),
        context.supabase
          .from("gigs")
          .select("id,title,event_type,event_date,venue,status,budget")
          .order("created_at", { ascending: false }),
        context.supabase.from("bids").select("id,gig_id,status,amount"),
        context.supabase.from("message_threads").select("id,subject,created_at"),
        context.supabase.from("notifications").select("id,title,body,read_at"),
        context.supabase
          .from("contracts")
          .select("id,booking_id,review_status,review_notes,attorney_id"),
        context.supabase.from("wishlists").select("id,name"),
        context.supabase.from("vip_memberships").select("tier,perks,expires_at"),
      ]);
    if (
      [bookings, gigs, bids, threads, notifications, contracts, wishlists, vip].some((r) => r.error)
    )
      throw new Error("Your activity could not load. Please try again.");
    return {
      bookings: bookings.data || [],
      gigs: gigs.data || [],
      bids: bids.data || [],
      threads: threads.data || [],
      notifications: notifications.data || [],
      contracts: contracts.data || [],
      wishlists: wishlists.data || [],
      vip: vip.data || [],
    };
  });
export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(profileSchema)
  .handler(async ({ context, data }) => {
    const result = await context.supabase
      .from("profiles")
      .update(data)
      .eq("id", context.userId)
      .select("display_name")
      .single();
    if (result.error) throw new Error("Your name could not be saved.");
    return result.data;
  });
export const grantRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(grantRoleSchema)
  .handler(async ({ context, data }) => {
    const { data: ops, error } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "ops",
    });
    if (error || !ops) throw new Error("Only ops may grant account roles.");
    const result = await context.supabase.rpc("grant_encore_role", {
      _user: data.userId,
      _role: data.role,
    });
    if (result.error) throw new Error("Role could not be granted. Check the account ID.");
    return { ok: true };
  });
export const getOpsSummary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const check = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "ops",
    });
    if (check.error || !check.data) throw new Error("Only ops may open this console.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [profiles, artists, bookings, contracts] = await Promise.all([
      supabaseAdmin
        .from("profiles")
        .select("id,display_name,created_at")
        .order("created_at", { ascending: false })
        .limit(100),
      supabaseAdmin.from("artists").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("bookings").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("contracts").select("id", { count: "exact", head: true }),
    ]);
    if ([profiles, artists, bookings, contracts].some((r) => r.error))
      throw new Error("The ops summary could not load.");
    return {
      profiles: profiles.data || [],
      artistCount: artists.count || 0,
      bookingCount: bookings.count || 0,
      contractCount: contracts.count || 0,
    };
  });
