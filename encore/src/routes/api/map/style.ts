import { createFileRoute } from "@tanstack/react-router";
import {
  allowMapRequest,
  mapIdentity,
  maptilerKey,
  rewriteMaptilerValue,
} from "@/lib/app/map-proxy.server";

const headers = {
  "cache-control": "private, max-age=300",
  "content-type": "application/json",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
};

export const Route = createFileRoute("/api/map/style")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const key = maptilerKey();
        if (!key || !allowMapRequest(mapIdentity(request)))
          return new Response("Map unavailable", { status: 404, headers });
        try {
          const upstream = new URL("https://api.maptiler.com/maps/streets-v2/style.json");
          upstream.searchParams.set("key", key);
          const response = await fetch(upstream);
          if (!response.ok) return new Response("Map unavailable", { status: 404, headers });
          const parsed: unknown = JSON.parse((await response.text()).split(key).join(""));
          const body = JSON.stringify(rewriteMaptilerValue(parsed));
          if (body.includes(key)) return new Response("Map unavailable", { status: 404, headers });
          return new Response(body, { headers });
        } catch {
          return new Response("Map unavailable", { status: 404, headers });
        }
      },
    },
  },
});
