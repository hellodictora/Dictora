import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";
import { publicMediaUrl } from "./media-access";
export async function resolveCatalogMedia<T extends { media: Json }>(
  db: SupabaseClient<Database>,
  artists: T[],
) {
  return Promise.all(
    artists.map(async (artist) => ({
      ...artist,
      media: await Promise.all(
        (Array.isArray(artist.media) ? artist.media : []).map(async (item) => {
          if (
            !item ||
            typeof item !== "object" ||
            Array.isArray(item) ||
            typeof item["path"] !== "string"
          )
            return item;
          return { ...item, src: publicMediaUrl("encore-artist-media", item["path"]) };
        }),
      ),
    })),
  );
}
