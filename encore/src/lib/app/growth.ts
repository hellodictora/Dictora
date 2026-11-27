import { z } from "zod";
export const shareChannelSchema = z.enum([
  "native",
  "facebook",
  "x",
  "whatsapp",
  "sms",
  "instagram",
]);
export type ShareChannel = z.infer<typeof shareChannelSchema>;
export function growthLink(origin: string, path: string, channel: ShareChannel) {
  const url = new URL(path, origin);
  if (
    url.origin !== new URL(origin).origin ||
    !["/app/artists/", "/app/journal/", "/founding-artists"].some((prefix) =>
      url.pathname.startsWith(prefix),
    )
  )
    throw new Error("Only public Encore content can be shared.");
  url.searchParams.set("utm_source", channel);
  url.searchParams.set("utm_medium", "share");
  url.searchParams.set("utm_campaign", "encore");
  return url.href;
}
export function shareDestination(
  channel: ShareChannel,
  link: string,
  title: string,
): string | null {
  const text = encodeURIComponent(`${title} · ${link}`);
  if (channel === "facebook")
    return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`;
  if (channel === "x") return `https://twitter.com/intent/tweet?text=${text}`;
  if (channel === "whatsapp") return `https://wa.me/?text=${text}`;
  if (channel === "sms") return `sms:?body=${text}`;
  return null;
}
export const attributionSchema = z.object({
  source: z.string().regex(/^[a-z0-9_-]{1,64}$/),
  medium: z.literal("share"),
  campaign: z.literal("encore"),
  path: z
    .string()
    .max(300)
    .regex(/^\/(app\/(artists|journal)\/|founding-artists)/),
});
