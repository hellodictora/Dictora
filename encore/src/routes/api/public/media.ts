import { createFileRoute } from "@tanstack/react-router";
import { currentlyPublicMedia, publicMediaQuery } from "@/lib/app/media-access";

export const Route = createFileRoute("/api/public/media")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const parsed = publicMediaQuery.safeParse(
          Object.fromEntries(new URL(request.url).searchParams),
        );
        const headers = {
          "cache-control": "private, no-store, max-age=0",
          "x-content-type-options": "nosniff",
        };
        if (!parsed.success) return new Response("Image unavailable", { status: 404, headers });
        const { enforceRateLimit } = await import("@/lib/rate-limit.server");
        try {
          await enforceRateLimit("anonymous");
        } catch {
          return new Response("Please wait before trying again.", { status: 429, headers });
        }
        const { publicCatalogClient } = await import("@/lib/app/public-catalog.server");
        const db = publicCatalogClient();
        const { bucket, path } = parsed.data;
        if (!(await currentlyPublicMedia(db, bucket, path)))
          return new Response("Image unavailable", { status: 404, headers });
        // Check current publication on every read; never return a reusable storage token.
        const result = await db.storage.from(bucket).download(path);
        if (
          result.error ||
          !result.data ||
          !/^image\/(jpeg|png|webp|gif|avif)$/.test(result.data.type) ||
          result.data.size > 10 * 1024 * 1024
        )
          return new Response("Image unavailable", { status: 404, headers });
        if (!(await currentlyPublicMedia(db, bucket, path)))
          return new Response("Image unavailable", { status: 404, headers });
        return new Response(result.data, {
          headers: { ...headers, "content-type": result.data.type },
        });
      },
    },
  },
});
