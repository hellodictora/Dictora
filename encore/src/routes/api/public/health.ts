import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/public/health")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const { publicCatalogClient } = await import("@/lib/app/public-catalog.server");
        try {
          const result = await publicCatalogClient()
            .from("artists")
            .select("id")
            .eq("published", true)
            .limit(1);
          return Response.json(
            { status: result.error ? "unavailable" : "ok" },
            { status: result.error ? 503 : 200, headers: { "cache-control": "no-store" } },
          );
        } catch {
          return Response.json(
            { status: "unavailable" },
            { status: 503, headers: { "cache-control": "no-store" } },
          );
        }
      },
    },
  },
});
