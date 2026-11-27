import { collectSitemapRows } from "@/lib/sitemap-pagination";
/** Ordered query required; fetch every page rather than silently accepting the Data API row cap. */
export async function allQueryRows<T>(query: {
  range: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>;
}) {
  try {
    const data = await collectSitemapRows(
      async (offset, limit) => await query.range(offset, offset + limit - 1),
      100,
    );
    return { data, error: null };
  } catch {
    return { data: null, error: new Error("Rows could not load.") };
  }
}
