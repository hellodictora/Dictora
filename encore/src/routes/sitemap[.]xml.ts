import { collectSitemapRows } from "@/lib/sitemap-pagination";
import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import {
  sitemapStaticPaths,
  sitemapPathForLocation,
  isSitemapRouteIncluded,
  sitemapXML,
  type SitemapEntry,
} from "@/lib/sitemap";
export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        try {
          const router = await getRouterInstance();
          const entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));
          if (isSitemapRouteIncluded(router.routesById["/app/artists/$slug"])) {
            const { publicCatalogClient } = await import("@/lib/app/public-catalog.server");
            const db = publicCatalogClient();
            const artists = await collectSitemapRows(
              async (offset, limit) =>
                await db
                  .from("artists")
                  .select("id,slug")
                  .eq("published", true)
                  .order("id")
                  .range(offset, offset + limit - 1),
            );
            for (const artist of artists) {
              const path = sitemapPathForLocation(
                router,
                router.buildLocation({
                  to: "/app/artists/$slug",
                  params: { slug: artist.slug },
                  search: () => ({}),
                  hash: "",
                }),
                "/app/artists/$slug",
              );
              if (path) entries.push({ path });
            }
          }
          if (isSitemapRouteIncluded(router.routesById["/app/collections/$slug"]))
            for (const slug of ["wedding", "second-line", "late-night-djs", "private-chefs"]) {
              const path = sitemapPathForLocation(
                router,
                router.buildLocation({
                  to: "/app/collections/$slug",
                  params: { slug },
                  search: () => ({}),
                  hash: "",
                }),
                "/app/collections/$slug",
              );
              if (path) entries.push({ path });
            }
          if (isSitemapRouteIncluded(router.routesById["/app/journal/$slug"])) {
            const { publicCatalogClient } = await import("@/lib/app/public-catalog.server");
            const db = publicCatalogClient();
            const articles = await collectSitemapRows(
              async (offset, limit) =>
                await db
                  .from("journal_articles")
                  .select("id,slug,updated_at")
                  .eq("example", false)
                  .in("status", ["published", "scheduled"])
                  .lte("publish_at", new Date().toISOString())
                  .order("id")
                  .range(offset, offset + limit - 1),
            );
            for (const article of articles)
              entries.push({ path: `/app/journal/${article.slug}`, lastmod: article.updated_at });
          }
          return new Response(sitemapXML("https://zipseed-project-maker.lovable.app", entries), {
            headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
          });
        } catch {
          return new Response("Sitemap temporarily unavailable", {
            status: 503,
            headers: { "Cache-Control": "no-store" },
          });
        }
      },
    },
  },
});
