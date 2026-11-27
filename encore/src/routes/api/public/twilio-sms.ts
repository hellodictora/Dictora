import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/public/twilio-sms")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["TWILIO_WEBHOOK_AUTH_TOKEN"];
        const configuredUrl = process.env["TWILIO_SMS_WEBHOOK_URL"];
        if (!secret || !configuredUrl) return new Response("SMS setup pending", { status: 503 });
        if (Number(request.headers.get("content-length") || 0) > 16384)
          return new Response(null, { status: 413 });
        const text = await request.text();
        if (text.length > 16384) return new Response(null, { status: 413 });
        const form = new URLSearchParams(text);
        const { verifyTwilioWebhook, inboundSmsAction } =
          await import("@/lib/app/provider-protocols.server");
        if (
          !(await verifyTwilioWebhook(
            configuredUrl,
            form,
            request.headers.get("x-twilio-signature") || "",
            secret,
          ))
        )
          return new Response(null, { status: 403 });
        const from = form.get("From") || "";
        if (!/^\+[1-9][0-9]{7,14}$/.test(from)) return new Response(null, { status: 400 });
        const action = inboundSmsAction(form.get("Body") || "");
        if (action === "stop") {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const r = await supabaseAdmin
            .from("encore_phone_contacts")
            .update({ stopped_at: new Date().toISOString(), updated_at: new Date().toISOString() })
            .eq("phone_e164", from);
          if (r.error) return new Response(null, { status: 503 });
        }
        const reply =
          action === "help"
            ? "<Message>Encore booking updates. Open Encore to manage notification preferences or contact support. Reply STOP to opt out.</Message>"
            : "";
        return new Response(`<?xml version="1.0" encoding="UTF-8"?><Response>${reply}</Response>`, {
          headers: { "Content-Type": "text/xml", "Cache-Control": "no-store" },
        });
      },
    },
  },
});
