import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/calendar")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () =>
        new Response("Calendar unavailable", {
          status: 404,
          headers: {
            "cache-control": "private, no-store",
            "referrer-policy": "no-referrer",
            "x-content-type-options": "nosniff",
          },
        }),
    },
  },
});
