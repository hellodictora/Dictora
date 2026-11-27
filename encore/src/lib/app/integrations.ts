import { z } from "zod";
export const integrationIds = [
  "instagram",
  "tiktok",
  "google_calendar",
  "twilio",
  "maptiler",
  "sentry",
  "posthog",
  "meta_pixel",
  "tiktok_pixel",
  "checkr",
  "stripe_identity",
  "stripe_tax",
] as const;
export const integrationPreferenceSchema = z.object({
  locale: z.enum(["en", "es"]),
  analytics_consent: z.boolean(),
  marketing_consent: z.boolean(),
  sms_opt_in: z.boolean(),
});
export const integrationLabels: Record<(typeof integrationIds)[number], string> = {
  instagram: "Instagram Professional",
  tiktok: "TikTok",
  google_calendar: "Google Calendar",
  twilio: "Phone & booking SMS",
  maptiler: "Commercial maps",
  sentry: "Error monitoring",
  posthog: "Product analytics",
  meta_pixel: "Meta Pixel",
  tiktok_pixel: "TikTok Pixel",
  checkr: "Background checks",
  stripe_identity: "Artist identity checks",
  stripe_tax: "Tax calculation",
};
export const mainFlowStrings = {
  en: {
    artists: "Artists",
    bookings: "Bookings",
    messages: "Messages",
    request: "Request booking",
    pending: "Pending",
    connect: "Connect in settings",
  },
  es: {
    artists: "Artistas",
    bookings: "Reservas",
    messages: "Mensajes",
    request: "Solicitar reserva",
    pending: "Pendiente",
    connect: "Conectar en ajustes",
  },
};
export function localeMoney(amount: number, locale: "en" | "es") {
  return new Intl.NumberFormat(locale === "es" ? "es-US" : "en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}
export function consentAllows(
  channel: "analytics" | "marketing" | "sms",
  preferences: z.infer<typeof integrationPreferenceSchema>,
) {
  return channel === "analytics"
    ? preferences.analytics_consent
    : channel === "marketing"
      ? preferences.marketing_consent
      : preferences.sms_opt_in;
}
export function commercialMapStyle(key?: string) {
  return key
    ? `https://api.maptiler.com/maps/streets-v2/style.json?key=${encodeURIComponent(key)}`
    : null;
}
