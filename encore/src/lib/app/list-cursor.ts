/** Stable keyset over already account-scoped rows; removing a boundary never repeats a page. */
export function cursorPage<T>(
  rows: T[],
  key: (row: T) => string,
  cursor: string | null,
  size = 20,
) {
  const sorted = [...rows].sort((a, b) => key(a).localeCompare(key(b)));
  const remaining = cursor ? sorted.filter((row) => key(row) > cursor) : sorted;
  const items = remaining.slice(0, size);
  return {
    items,
    next: remaining.length > size && items.length ? key(items[items.length - 1] as T) : null,
  };
}
