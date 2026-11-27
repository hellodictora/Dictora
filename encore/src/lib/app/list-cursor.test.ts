import { expect, it } from "vitest";
import { cursorPage } from "./list-cursor";
it("cursor pagination reads every row without duplicates", () => {
  const rows = Array.from({ length: 226 }, (_, n) => ({ id: String(n).padStart(3, "0") }));
  let cursor: string | null = null;
  const seen: string[] = [];
  do {
    const page: { items: { id: string }[]; next: string | null } = cursorPage(
      rows,
      (r) => r.id,
      cursor,
      20,
    );
    seen.push(...page.items.map((r) => r.id));
    cursor = page.next;
  } while (cursor);
  expect(seen).toHaveLength(226);
  expect(new Set(seen).size).toBe(226);
});
it("deleting the boundary does not restart paging", () =>
  expect(cursorPage([{ id: "a" }, { id: "c" }, { id: "d" }], (r) => r.id, "b", 1).items).toEqual([
    { id: "c" },
  ]));
