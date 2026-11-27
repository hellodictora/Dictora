import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export const publicMediaQuery = z.object({
  bucket: z.enum(["encore-artist-media", "encore-journal-media"]),
  path: z
    .string()
    .min(1)
    .max(1024)
    .refine(
      (path) =>
        !path.split("/").some((part) => part === ".." || part === ".") &&
        !path.includes("\\") &&
        !Array.from(path).some((char) => char.charCodeAt(0) < 32),
    ),
});
export function publicMediaUrl(bucket: z.infer<typeof publicMediaQuery>["bucket"], path: string) {
  return `/api/public/media?${new URLSearchParams({ bucket, path })}`;
}

export async function currentlyPublicMedia(
  db: SupabaseClient<Database>,
  bucket: string,
  path: string,
) {
  if (bucket === "encore-artist-media") {
    const result = await db
      .from("artists")
      .select("id")
      .eq("published", true)
      .contains("media", [{ path }])
      .limit(1);
    return !result.error && result.data?.length === 1;
  }
  const result = await db
    .from("journal_articles")
    .select("id")
    .eq("cover_path", path)
    .eq("example", false)
    .in("status", ["scheduled", "published"])
    .lte("publish_at", new Date().toISOString())
    .limit(1);
  return !result.error && result.data?.length === 1;
}
