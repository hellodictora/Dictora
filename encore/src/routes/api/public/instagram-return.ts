import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/public/instagram-return")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url),
          code = url.searchParams.get("code"),
          state = url.searchParams.get("state");
        const ok = Boolean(code && code.length <= 4096 && state && /^[a-f0-9]{64}$/.test(state));
        const result = JSON.stringify({
          type: ok ? "encoreInstagramComplete" : "encoreInstagramFailed",
          code: ok ? code : null,
          state: ok ? state : null,
        }).replace(/</g, "\\u003c");
        return new Response(
          `<!doctype html><html><head><title>Encore Instagram connection</title></head><body><p>Return to Encore to finish connecting.</p><script>if(window.opener){window.opener.postMessage(${result},window.location.origin);window.close();}</script></body></html>`,
          {
            headers: {
              "Content-Type": "text/html; charset=utf-8",
              "Cache-Control": "no-store",
              "Referrer-Policy": "no-referrer",
            },
          },
        );
      },
    },
  },
});
