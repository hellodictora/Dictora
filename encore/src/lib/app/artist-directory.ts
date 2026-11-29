import { z } from "zod";
import { fallback } from "@tanstack/zod-adapter";
import { availableOnDate } from "./pricing";

/** One parser for the artist directory. Desktop and mobile both read this. */
export const directorySearchSchema = z.object({
  q: fallback(z.string(), "").default(""),
  where: fallback(z.string(), "").default(""),
  date: fallback(z.string(), "").default(""),
  guests: fallback(z.number(), 1).default(1),
  /** True only after the guest edits the count. The default guests=1 is not a choice. */
  guestsSet: fallback(z.boolean(), false).default(false),
  category: fallback(z.string(), "all").default("all"),
  tier: fallback(z.string(), "all").default("all"),
  rating: fallback(z.number(), 0).default(0),
  min: fallback(z.number(), 0).default(0),
  max: fallback(z.number(), 1000000).default(1000000),
  verified: fallback(z.boolean(), false).default(false),
  founding: fallback(z.boolean(), false).default(false),
  available: fallback(z.boolean(), false).default(false),
  sort: fallback(z.string(), "recommended").default("recommended"),
  view: fallback(z.string(), "grid").default("grid"),
  page: fallback(z.number(), 1).default(1),
});

export type DirectorySearch = z.infer<typeof directorySearchSchema>;

export const OPEN_MIN = 0;
export const OPEN_MAX = 1000000;

export function budgetIsOpen(search: Pick<DirectorySearch, "min" | "max">) {
  return search.min === OPEN_MIN && search.max === OPEN_MAX;
}

export function ratingIsOpen(search: Pick<DirectorySearch, "rating">) {
  return search.rating === 0;
}

const ROSTER_HREF = "encore-roster-href";
const ROSTER_SCROLL = "encore-roster-scroll";

/** Remember the exact directory URL and scroll position for the trip back from a profile. */
export function rememberRoster(href: string, y: number) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(ROSTER_HREF, href);
    sessionStorage.setItem(ROSTER_SCROLL, JSON.stringify({ href, y }));
  } catch {
    /* Storage can be unavailable in private browsing. */
  }
}

export function rememberedRoster() {
  if (typeof window === "undefined") return "";
  try {
    return sessionStorage.getItem(ROSTER_HREF) || "";
  } catch {
    return "";
  }
}

export function rememberedRosterScroll(href: string) {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(ROSTER_SCROLL);
    if (!raw) return null;
    const saved = JSON.parse(raw) as { href?: string; y?: number };
    if (saved.href !== href || typeof saved.y !== "number") return null;
    return saved.y;
  } catch {
    return null;
  }
}

export function rosterDate(href = rememberedRoster()) {
  const query = href.split("?")[1] || "";
  return new URLSearchParams(query).get("date") || "";
}

type Package = { price: number; price_unit?: string | null };
type Slot = { artist_id: string; starts_at: string; ends_at: string; state: string };
export type DirectoryArtist = {
  id: string;
  stage_name: string;
  bio: string;
  headline: string;
  category: string;
  neighborhood: string;
  verified: boolean;
  tier: string;
  rating: number;
  featured?: boolean;
  foundingSlot?: number | null;
  packages: Package[];
};

export function guestCount(search: Pick<DirectorySearch, "guests">) {
  return Math.max(1, Math.min(10000, search.guests));
}

/** Budget comparison uses the published package price, scaled only for a per-guest unit. */
export function quotedPrice(artist: DirectoryArtist, guests: number) {
  if (!artist.packages.length) return Number.POSITIVE_INFINITY;
  return Math.min(
    ...artist.packages.map((item) => item.price * (item.price_unit === "guest" ? guests : 1)),
  );
}

export function filterDirectory<T extends DirectoryArtist>(
  artists: T[],
  availability: Slot[],
  search: DirectorySearch,
) {
  const guests = guestCount(search);
  return artists
    .filter((artist) => {
      const quote = quotedPrice(artist, guests);
      const slots = availability.filter((slot) => slot.artist_id === artist.id);
      const checkAvailability = search.available && Boolean(search.date);
      return (
        (search.category === "all" || artist.category === search.category) &&
        (search.tier === "all" || artist.tier === search.tier) &&
        (!search.verified || artist.verified) &&
        (!search.founding || Boolean(artist.foundingSlot)) &&
        artist.rating >= search.rating &&
        quote >= search.min &&
        quote <= search.max &&
        `${artist.stage_name} ${artist.bio} ${artist.headline}`
          .toLowerCase()
          .includes(search.q.toLowerCase()) &&
        (!search.where ||
          search.where.toLowerCase() === "new orleans" ||
          artist.neighborhood.toLowerCase().includes(search.where.toLowerCase())) &&
        (!checkAvailability || (slots.length > 0 && availableOnDate(slots, search.date)))
      );
    })
    .sort((a, b) =>
      search.sort === "price_low"
        ? quotedPrice(a, guests) - quotedPrice(b, guests)
        : search.sort === "price_high"
          ? quotedPrice(b, guests) - quotedPrice(a, guests)
          : search.sort === "name"
            ? a.stage_name.localeCompare(b.stage_name)
            : Number(b.featured) - Number(a.featured) || b.rating - a.rating,
    );
}

export type DirectoryChip = {
  id: string;
  label: string;
  clear: Partial<DirectorySearch>;
};

export function directoryChips(
  search: DirectorySearch,
  label: (value: string) => string,
  categoryName: (id: string) => string = (id) => id,
): DirectoryChip[] {
  const chips: DirectoryChip[] = [];
  if (search.q) chips.push({ id: "q", label: search.q, clear: { q: "" } });
  if (search.where) chips.push({ id: "where", label: search.where, clear: { where: "" } });
  if (search.date) chips.push({ id: "date", label: search.date, clear: { date: "" } });
  if (guestCount(search) !== 1) {
    chips.push({
      id: "guests",
      label: `${guestCount(search)} ${label("Guests")}`,
      clear: { guests: 1, guestsSet: false },
    });
  }
  if (search.category !== "all") {
    chips.push({
      id: "category",
      label: categoryName(search.category),
      clear: { category: "all" },
    });
  }
  if (search.tier !== "all") {
    chips.push({ id: "tier", label: search.tier, clear: { tier: "all" } });
  }
  if (!ratingIsOpen(search)) {
    chips.push({
      id: "rating",
      label: `${search.rating}+`,
      clear: { rating: 0 },
    });
  }
  if (!budgetIsOpen(search)) {
    chips.push({
      id: "budget",
      label: `$${search.min.toLocaleString()}–$${search.max.toLocaleString()}`,
      clear: { min: OPEN_MIN, max: OPEN_MAX },
    });
  }
  if (search.verified) chips.push({ id: "verified", label: label("Verified"), clear: { verified: false } });
  if (search.founding) {
    chips.push({ id: "founding", label: label("Founding Artists"), clear: { founding: false } });
  }
  if (search.available) {
    chips.push({
      id: "available",
      label: label("Available on date"),
      clear: { available: false },
    });
  }
  return chips;
}
