export type MediaCrop = "face" | "group" | "mark";

/**
 * Unique performance or portfolio files. Shared stock, venue drawings, and
 * blur placeholders are not an artist's own media.
 */
const OWN: Record<string, { file: string; crop: MediaCrop }> = {
  quartet: { file: "photos/te-quartet.svg", crop: "group" },
  cello: { file: "photos/te-cello.svg", crop: "group" },
  aerial: { file: "photos/te-aerial.svg", crop: "group" },
  vivienne: { file: "photos/vivienne.svg", crop: "group" },
  ana: { file: "photos/ana.jpg", crop: "face" },
  andre: { file: "photos/andre.jpg", crop: "face" },
  darius: { file: "photos/darius.jpg", crop: "face" },
  jules: { file: "photos/jules.jpg", crop: "face" },
  marlo: { file: "photos/marlo.jpg", crop: "face" },
};

const FALLBACKS = new Set([
  "music",
  "dj",
  "show",
  "host",
  "photo",
  "bar",
  "food",
  "planner",
  "cabaret",
  "magic",
  "flowers",
  "valet",
  "local",
  "weddings",
  "agents",
]);

export function rosterImage(id: string, category: string) {
  const own = OWN[id];
  if (own) {
    return { src: `/encore/assets/${own.file}`, crop: own.crop, fallback: false as const };
  }
  const cat = FALLBACKS.has(category) ? category : "local";
  return {
    src: `/encore/assets/fallbacks/${cat}.svg`,
    crop: "mark" as const,
    fallback: true as const,
  };
}

export function playableKind(src: string): "audio" | "video" | null {
  const path = src.split("?")[0]?.split("#")[0]?.toLowerCase() ?? "";
  if (/\.(mp3|wav|m4a|ogg|aac)$/.test(path)) return "audio";
  if (/\.(mp4|webm|mov)$/.test(path)) return "video";
  return null;
}
