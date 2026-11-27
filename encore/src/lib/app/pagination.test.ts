import { expect, it } from "vitest";
import { allQueryRows } from "./pagination.server";
it("reads beyond a single page without dropping rows", async () => {
  const rows = Array.from({ length: 226 }, (_, id) => ({ id }));
  const result = await allQueryRows({
    range: async (a, b) => ({ data: rows.slice(a, b + 1), error: null }),
  });
  expect(result.data).toHaveLength(226);
  expect(result.data?.[225]?.id).toBe(225);
});
it("fails closed on a later pagination error", async () => {
  const result = await allQueryRows({
    range: async (a) =>
      a === 0
        ? { data: Array.from({ length: 100 }, (_, id) => ({ id })), error: null }
        : { data: null, error: new Error("unavailable") },
  });
  expect(result.data).toBeNull();
  expect(result.error).toBeInstanceOf(Error);
});
