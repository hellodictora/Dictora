import { z } from "zod";
export const richMediaSchema = z.object({ url: z.string().url().max(2048) });
export function mediaEmbedSource(value: string): string | null {
  const parsed = richMediaSchema.safeParse({ url: value });
  if (!parsed.success) return null;
  const url = new URL(parsed.data.url);
  if (url.protocol !== "https:" || url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  if (host === "youtu.be") {
    const id = url.pathname.slice(1);
    return /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  }
  if (["www.youtube.com", "youtube.com"].includes(host)) {
    const id = url.searchParams.get("v") || url.pathname.split("/")[2];
    return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  }
  if (
    host === "open.spotify.com" &&
    /^\/(track|album|playlist|artist)\/[A-Za-z0-9]+$/.test(url.pathname)
  )
    return `https://open.spotify.com/embed${url.pathname}`;
  if (["vimeo.com", "www.vimeo.com"].includes(host) && /^\/[0-9]+$/.test(url.pathname))
    return `https://player.vimeo.com/video${url.pathname}`;
  if (
    ["soundcloud.com", "www.soundcloud.com"].includes(host) &&
    /^\/[\w-]+\/[\w-]+$/.test(url.pathname)
  )
    return `https://w.soundcloud.com/player/?url=${encodeURIComponent(url.origin + url.pathname)}`;
  return null;
}
