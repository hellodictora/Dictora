import { z } from "zod";
import { fallback } from "@tanstack/zod-adapter";
import { availableOnDate } from "./pricing";

/** One parser for the artist directory. Desktop and mobile both read this. */
export const directorySearchSchema = z.object({
  q: fallback(z.string(), "").default(""),
  where: fallback(z.string(), "").default(""),
  date: fallback(z.string(), "").default(""),
  guests: fallback(z.number(), 1).default(1),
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
      const availabilityKnown = Boolean(search.date) && slots.length > 0;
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
        (!search.available || (availabilityKnown && availableOnDate(slots, search.date)))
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
      clear: { guests: 1 },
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
