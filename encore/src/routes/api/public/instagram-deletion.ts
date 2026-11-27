import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/instagram-deletion")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { instagramDeletionRequest } = await import("@/lib/app/instagram-deletion.server");
        return instagramDeletionRequest(
          request,
          process.env["INSTAGRAM_APP_SECRET"],
          async (providerId, confirmation) => {
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            const result = await supabaseAdmin.rpc("encore_delete_instagram_data", {
              _provider_user_id: providerId,
              _confirmation_code: confirmation,
            });
            if (result.error) throw new Error("Deletion failed");
          },
        );
      },
      GET: async ({ request }) => {
        const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
        const code = new URL(request.url).searchParams.get("code");
        if (!code || !/^[a-f0-9]{64}$/.test(code))
          return new Response("Unavailable", { status: 404, headers });
        const { enforceRateLimit } = await import("@/lib/rate-limit.server");
        try {
          await enforceRateLimit("anonymous");
        } catch {
          return new Response("Please wait", { status: 429, headers });
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const result = await supabaseAdmin
          .from("encore_deletion_receipts")
          .select("confirmation_code")
          .eq("confirmation_code", code)
          .maybeSingle();
        if (result.error) return new Response("Temporarily unavailable", { status: 503, headers });
        return result.data
          ? new Response(
              "Encore Instagram connection and imported references removed. Instagram posts are unchanged.",
              { headers },
            )
          : new Response("Unavailable", { status: 404, headers });
      },
    },
  },
});
