import { useEffect } from "react";
import { useLocation } from "@tanstack/react-router";
import { safeFunnelPath, scrubMonitoringEvent } from "@/lib/app/telemetry";
import { recordShareAttribution } from "@/lib/app/growth.functions";
import { attributionSchema } from "@/lib/app/growth";
import { startTikTokPixel } from "@/lib/app/tiktok-pixel";
/** Mounted only after account preferences resolve; no storage-based consent guesses. */
export function ConsentedTelemetry({
  analytics,
  marketing,
  accountAttribution = true,
}: {
  analytics: boolean;
  marketing: boolean;
  accountAttribution?: boolean;
}) {
  const pathname = useLocation({ select: (l) => l.pathname });
  useEffect(() => {
    let alive = true;
    let cleanup: () => void = () => {};
    if (!analytics) return;
    void (async () => {
      const token = import.meta.env["VITE_LOVABLE_CONNECTOR_POSTHOG_API_KEY"];
      const dsn = import.meta.env["VITE_LOVABLE_CONNECTOR_SENTRY_DSN"];
      if (token) {
        const { default: posthog } = await import("posthog-js");
        if (!alive) return;
        posthog.init(token, {
          api_host:
            import.meta.env["VITE_LOVABLE_CONNECTOR_POSTHOG_REGION"] === "us"
              ? "https://us.i.posthog.com"
              : "https://eu.i.posthog.com",
          autocapture: false,
          capture_pageview: false,
          capture_pageleave: false,
          disable_session_recording: true,
          persistence: "memory",
          person_profiles: "never",
          before_send: (event) =>
            event
              ? {
                  ...event,
                  properties: { $lib: "encore", screen: safeFunnelPath(pathname) || "other" },
                }
              : null,
        });
        const event = safeFunnelPath(pathname);
        if (event) posthog.capture(event, { screen: event });
        cleanup = () => {
          posthog.opt_out_capturing();
          posthog.reset();
        };
      }
      if (dsn) {
        const sentry = await import("@sentry/react");
        if (!alive) return;
        sentry.init({
          dsn,
          defaultIntegrations: false,
          beforeSend: scrubMonitoringEvent,
        });
        const previous = cleanup;
        cleanup = () => {
          previous();
          void sentry.close();
        };
      }
      const params = new URLSearchParams(window.location.search);
      const parsed = attributionSchema.safeParse({
        source: params.get("utm_source"),
        medium: params.get("utm_medium"),
        campaign: params.get("utm_campaign"),
        path: pathname,
      });
      if (parsed.success && accountAttribution) await recordShareAttribution({ data: parsed.data });
    })().catch(() => {});
    return () => {
      alive = false;
      cleanup();
    };
  }, [analytics, pathname, accountAttribution]);
  useEffect(() => {
    if (!marketing) return undefined;
    // Pixel adapters must receive fixed event names only. No SDK/script loads before opt-in.
    const meta = import.meta.env["VITE_META_PIXEL_ID"];
    const tiktok = import.meta.env["VITE_TIKTOK_PIXEL_ID"];
    const event = safeFunnelPath(pathname);
    if (!event) return undefined;
    if (meta && /^\d{5,30}$/.test(meta)) {
      const image = new Image();
      image.referrerPolicy = "no-referrer";
      image.src = `https://www.facebook.com/tr?id=${encodeURIComponent(meta)}&ev=ViewContent&noscript=1`;
    }
    if (tiktok && !accountAttribution) return startTikTokPixel(tiktok, pathname);
    return undefined;
  }, [marketing, pathname, accountAttribution]);
  return null;
}
