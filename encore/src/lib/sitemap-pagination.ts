export async function collectSitemapRows<T>(
  read: (offset: number, limit: number) => Promise<{ data: T[] | null; error: unknown }>,
  limit = 100,
) {
  const rows: T[] = [];
  for (let offset = 0; ;) {
    const result = await read(offset, limit);
    if (result.error || !result.data) throw new Error("Catalog unavailable");
    rows.push(...result.data);
    if (result.data.length < limit) return rows;
    offset += result.data.length;
  }
}
