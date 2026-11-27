import { createFileRoute } from "@tanstack/react-router";
import {
  allowMapRequest,
  mapIdentity,
  mapResourcePath,
  maptilerKey,
  rewriteMaptilerValue,
} from "@/lib/app/map-proxy.server";

export const Route = createFileRoute("/api/map/$")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const key = maptilerKey();
        const path = mapResourcePath(params._splat);
        if (!key || !path || !allowMapRequest(mapIdentity(request)))
          return new Response("Map unavailable", { status: 404 });
        try {
          const upstream = new URL(`https://api.maptiler.com${path}`);
          upstream.searchParams.set("key", key);
          const response = await fetch(upstream);
          if (!response.ok) return new Response("Map unavailable", { status: 404 });
          const type = response.headers.get("content-type") || "application/octet-stream";
          const shared = {
            "cache-control": "private, max-age=3600",
            "content-type": type,
            "referrer-policy": "no-referrer",
            "x-content-type-options": "nosniff",
          };
          if (type.includes("json") || path.endsWith(".json")) {
            const parsed: unknown = JSON.parse((await response.text()).split(key).join(""));
            const body = JSON.stringify(rewriteMaptilerValue(parsed));
            if (body.includes(key)) return new Response("Map unavailable", { status: 404 });
            return new Response(body, { headers: { ...shared, "content-type": "application/json" } });
          }
          return new Response(response.body, { headers: shared });
        } catch {
          return new Response("Map unavailable", { status: 404 });
        }
      },
    },
  },
});
