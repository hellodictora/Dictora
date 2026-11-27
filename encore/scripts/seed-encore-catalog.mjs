import { ACTS } from "../public/encore/encore-data.js";
import { createClient } from "@supabase/supabase-js";
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Secure backend binding required");
const db = createClient(url, key, {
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
const rows = ACTS.filter((a) => a.cat !== "venues");
const seen = new Map();
const identity = new Map(
  rows.map((a) => {
    const count = seen.get(a.id) || 0;
    seen.set(a.id, count + 1);
    return [a, count ? `${a.id}-${count + 1}` : a.id];
  }),
);
const artists = rows.map((a) => ({
  catalog_id: identity.get(a),
  slug: identity.get(a),
  stage_name: a.name,
  category: a.cat,
  neighborhood: a.hood,
  bio: a.bio,
  headline: a.headline || "",
  verified: false,
  tier: a.tier || "Essential",
  rating: a.rating,
  media: a.media.map((m) => ({ ...m, src: `/encore/${m.src}` })),
}));
const { data, error } = await db
  .from("artists")
  .upsert(artists, { onConflict: "catalog_id", ignoreDuplicates: true })
  .select("id,catalog_id");
if (error) throw new Error(error.message);
const all = await db.from("artists").select("id,catalog_id");
if (all.error) throw new Error(all.error.message);
const ids = new Map(all.data.map((a) => [a.catalog_id, a.id]));
const packages = rows.flatMap((a) =>
  a.packages.map(([name, duration, price]) => ({
    artist_id: ids.get(identity.get(a)),
    name,
    duration,
    price,
    price_unit: a.perGuest ? "guest" : "event",
    inclusions: a.included || [],
    add_ons: (a.addons || []).map(([name, price]) => ({ name, price })),
  })),
);
const result = await db
  .from("packages")
  .upsert(packages, { onConflict: "artist_id,name", ignoreDuplicates: true });
if (result.error) throw new Error(result.error.message);
console.log(
  `Imported ${artists.length} artists and ${packages.length} packages; existing records preserved.`,
);
