import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { publicMediaUrl } from "./media-access";
export async function resolveJournalCovers<T extends { cover_path: string | null }>(
  db: SupabaseClient<Database>,
  rows: T[],
) {
  return Promise.all(
    rows.map(async (row) => {
      if (!row.cover_path) return { ...row, cover_url: null };
      return { ...row, cover_url: publicMediaUrl("encore-journal-media", row.cover_path) };
    }),
  );
}
