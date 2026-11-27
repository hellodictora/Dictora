import { createServerFn } from "@tanstack/react-start";
export const getPublicBrowse = createServerFn({ method: "GET" }).handler(async () => {
  const { sampleBrowse, supabasePublicConfigured } = await import("./sample-catalog");
  if (!supabasePublicConfigured()) return sampleBrowse();
  const { enforceRateLimit } = await import("../rate-limit.server");
  await enforceRateLimit("anonymous");
  const { publicCatalogClient } = await import("./public-catalog.server");
  const db = publicCatalogClient();
  const { allQueryRows } = await import("./pagination.server");
  const [artists, availability, reviews, policy, featured, founding] = await Promise.all([
    allQueryRows(
      db
        .from("artists")
        .select(
          "id,slug,stage_name,category,neighborhood,bio,headline,verified,tier,rating,media,response_minutes,packages(id,name,duration,price,price_unit,inclusions,add_ons)",
        )
        .eq("published", true)
        .order("stage_name")
        .order("id"),
    ),
    allQueryRows(
      db.from("availability").select("id,artist_id,starts_at,ends_at,state").order("id"),
    ),
    allQueryRows(
      db
        .from("reviews")
        .select("id,artist_id,direction,rating,body,category_ratings,created_at")
        .eq("direction", "client_to_artist")
        .eq("moderated", false)
        .order("id"),
    ),
    db
      .from("pricing_policy")
      .select(
        "fee_percent,flat_fee,tax_percent,deposit_percent,travel_rule,confirmed,profit_enabled,client_service_percent,minimum_fee,artist_fee_percent,attorney_fee",
      )
      .maybeSingle(),
    db.rpc("encore_featured_artists"),
    db.rpc("encore_founding_public"),
  ]);
  if (
    artists.error ||
    availability.error ||
    reviews.error ||
    policy.error ||
    featured.error ||
    founding.error
  )
    throw new Error("The Encore roster could not load. Please try again.");
  const { foundingPublicSchema } = await import("./founding");
  const cohort = foundingPublicSchema.parse(founding.data);
  const { resolveCatalogMedia } = await import("./catalog-media.server");
  return {
    policy: policy.data,
    artists: await resolveCatalogMedia(
      db,
      (artists.data || []).map((a) => ({
        ...a,
        featured: featured.data?.some((v) => v.artist_id === a.id) || false,
        foundingSlot: cohort.artists.find((v) => v.artistId === a.id)?.slot ?? null,
      })),
    ),
    availability: availability.data || [],
    reviews: reviews.data || [],
    sample: false as const,
  };
});
