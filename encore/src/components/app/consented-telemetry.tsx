import { useEffect } from "react";
import { useLocation } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { safeFunnelPath, scrubMonitoringEvent } from "@/lib/app/telemetry";
import { recordShareAttribution } from "@/lib/app/growth.functions";
import { attributionSchema } from "@/lib/app/growth";
import { captureConsentedScreen } from "@/lib/app/analytics.functions";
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
  const capture = useServerFn(captureConsentedScreen);
  useEffect(() => {
    let alive = true;
    let cleanup: () => void = () => {};
    if (!analytics) return;
    void (async () => {
      const event = safeFunnelPath(pathname);
      if (event && accountAttribution) await capture({ data: { screen: event } });
      const dsn = import.meta.env["VITE_LOVABLE_CONNECTOR_SENTRY_DSN"];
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
  }, [analytics, pathname, accountAttribution, capture]);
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
