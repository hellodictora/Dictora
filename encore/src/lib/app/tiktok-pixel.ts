type Pixel = {
  push: (value: unknown[]) => unknown;
  grantConsent: () => void;
  revokeConsent: () => void;
  holdConsent: () => void;
  load: (id: string) => void;
  methods?: string[];
  _i?: Record<string, unknown>;
  _t?: Record<string, number>;
  _o?: Record<string, unknown>;
};
type PixelWindow = Window & { ttq?: Pixel; TiktokAnalyticsObject?: string };
export function startTikTokPixel(
  id: string,
  pathname: string,
  win: PixelWindow = window,
  doc: Document = document,
) {
  // Never expose account, booking or artist-identifying paths to a marketing SDK.
  if (
    !/^[A-Za-z0-9]{5,40}$/.test(id) ||
    !["/app", "/app/artists", "/app/journal", "/founding-artists"].includes(pathname) ||
    win.location.search ||
    win.location.hash
  )
    return () => {};
  const existing = win.ttq;
  if (existing) {
    existing.grantConsent();
    return () => existing.revokeConsent();
  }
  const queue = [] as unknown as Pixel;
  queue.methods = ["holdConsent", "grantConsent", "revokeConsent"];
  for (const method of queue.methods) {
    Object.assign(queue, { [method]: () => queue.push([method]) });
  }
  queue.load = (pixelId) => {
    queue._i = { [pixelId]: [] };
    queue._t = { [pixelId]: Date.now() };
    queue._o = { [pixelId]: {} };
    const script = doc.createElement("script");
    script.async = true;
    script.src = `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${encodeURIComponent(pixelId)}&lib=ttq`;
    script.referrerPolicy = "no-referrer";
    script.dataset["encorePixel"] = "tiktok";
    doc.head.appendChild(script);
  };
  win.TiktokAnalyticsObject = "ttq";
  win.ttq = queue;
  queue.holdConsent();
  queue.load(id);
  queue.grantConsent();
  // No identify, page, track, pre-consent queue or advanced-matching payloads.
  return () => win.ttq?.revokeConsent();
}
