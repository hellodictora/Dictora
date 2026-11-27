import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { currentlyPublicMedia, publicMediaQuery, publicMediaUrl } from "./media-access";

describe("revocable public media", () => {
  it("rejects traversal and unapproved buckets", () => {
    expect(
      publicMediaQuery.safeParse({ bucket: "encore-private-documents", path: "x" }).success,
    ).toBe(false);
    expect(
      publicMediaQuery.safeParse({ bucket: "encore-artist-media", path: "../private" }).success,
    ).toBe(false);
  });
  it("uses a token-free same-origin delivery URL", () => {
    expect(publicMediaUrl("encore-artist-media", "artist/photo.jpg")).toBe(
      "/api/public/media?bucket=encore-artist-media&path=artist%2Fphoto.jpg",
    );
  });
  it("rechecks publication and denies a previously visible withdrawn artist image", async () => {
    let visible = true;
    const q = {
      select: vi.fn(() => q),
      eq: vi.fn(() => q),
      contains: vi.fn(() => q),
      limit: vi.fn(async () => ({ error: null, data: visible ? [{ id: "artist" }] : [] })),
    };
    const db = { from: vi.fn(() => q) } as unknown as SupabaseClient<Database>;
    expect(await currentlyPublicMedia(db, "encore-artist-media", "artist/photo.jpg")).toBe(true);
    visible = false;
    expect(await currentlyPublicMedia(db, "encore-artist-media", "artist/photo.jpg")).toBe(false);
    expect(q.eq).toHaveBeenCalledWith("published", true);
    expect(q.contains).toHaveBeenCalledWith("media", [{ path: "artist/photo.jpg" }]);
  });
  it("requires non-example, due published Journal attachment", async () => {
    const q = {
      select: vi.fn(() => q),
      eq: vi.fn(() => q),
      in: vi.fn(() => q),
      lte: vi.fn(() => q),
      limit: vi.fn(async () => ({ error: null, data: [] })),
    };
    const db = { from: vi.fn(() => q) } as unknown as SupabaseClient<Database>;
    expect(await currentlyPublicMedia(db, "encore-journal-media", "editor/cover.jpg")).toBe(false);
    expect(q.eq).toHaveBeenCalledWith("example", false);
    expect(q.eq).toHaveBeenCalledWith("cover_path", "editor/cover.jpg");
    expect(q.in).toHaveBeenCalledWith("status", ["scheduled", "published"]);
    expect(q.lte).toHaveBeenCalledWith("publish_at", expect.any(String));
  });
});
