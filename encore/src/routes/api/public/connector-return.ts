import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/public/connector-return")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const connectorId = url.searchParams.get("connector_id");
        const code = url.searchParams.get("code");
        const success =
          url.searchParams.get("success") === "true" &&
          ["tiktok", "google_calendar"].includes(connectorId || "");
        const result = JSON.stringify({
          type: success ? "encoreConnectorComplete" : "encoreConnectorFailed",
          connectorId,
          code: success && code && code.length <= 4096 ? code : null,
        }).replace(/</g, "\\u003c");
        return new Response(
          `<!doctype html><html><head><title>Encore connection</title></head><body><p>${success ? "Connection received. Return to Encore to finish." : "Connection could not complete."}</p><script>if(window.opener){window.opener.postMessage(${result},window.location.origin);window.close();}</script></body></html>`,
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
