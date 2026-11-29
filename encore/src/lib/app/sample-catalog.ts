import { ACTS } from "../../../public/encore/encore-data.js";
import { rosterImage } from "./roster-media";

export { supabasePublicConfigured } from "./supabase-configured";

/** Local preview identity used only while Supabase is not connected. */
export const previewUserId = "00000000-0000-4000-8000-0000000000a1";

export function sampleAccount() {
  return {
    profile: {
      id: previewUserId,
      display_name: "Gary",
      avatar_url: previewBuyerPortrait,
      preferences: {},
    },
    roles: ["client" as const],
    artist: null,
    userId: previewUserId,
    legalVersions: [] as { slug: string; version: string }[],
    legalPending: false,
  };
}

export function sampleActivity() {
  return {
    bookings: [],
    gigs: [],
    bids: [],
    threads: [],
    notifications: [],
    contracts: [],
    wishlists: [],
    vip: [],
  };
}

export function sampleMarket() {
  const browse = sampleBrowse();
  return {
    userId: previewUserId,
    bookings: [],
    gigs: [],
    bids: [],
    threads: [],
    members: [],
    messages: [],
    notifications: [],
    reviews: browse.reviews,
    changes: [],
    wishlists: [],
    items: [],
    availability: browse.availability,
  };
}

const year = new Date();
const windowStart = new Date(Date.UTC(year.getUTCFullYear(), year.getUTCMonth(), year.getUTCDate()));
const windowEnd = new Date(windowStart);
windowEnd.setUTCFullYear(windowEnd.getUTCFullYear() + 1);

function slot(artistId: string, id: string) {
  return {
    id,
    artist_id: artistId,
    starts_at: windowStart.toISOString(),
    ends_at: windowEnd.toISOString(),
    state: "available",
  };
}

function pkg(
  id: string,
  name: string,
  price: number,
  inclusions: string[],
  priceUnit: "event" | "guest" | null,
  duration = 3,
) {
  return {
    id,
    name,
    duration,
    price,
    price_unit: priceUnit,
    inclusions,
    add_ons: [{ name: "Extra hour", price: 250 }],
  };
}

function rosterId(key: string) {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (let i = 0; i < key.length; i++) {
    a = Math.imul(a ^ key.charCodeAt(i), 0x01000193);
    b = Math.imul(b ^ key.charCodeAt(key.length - 1 - i), 0x85ebca6b);
  }
  const hex = ((a >>> 0).toString(16).padStart(8, "0") + (b >>> 0).toString(16).padStart(8, "0")).repeat(2);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

export const previewBuyerPortrait = "/encore/assets/photos/studio-03.jpg";

function responseMinutes(responds: string | undefined) {
  if (!responds) return 120;
  if (/hour/i.test(responds)) return 60;
  if (/day/i.test(responds)) return 1440;
  return 120;
}

export function sampleBrowse() {
  const artists = ACTS.map((act) => {
    const id = rosterId(act.id);
    const unit = act.perGuest ? ("guest" as const) : null;
    const serviceLine = act.line
      ?.split("·")
      .map((part) => part.trim())
      .find(Boolean);
    const source = act as typeof act & {
      sets?: [string, string][];
      included?: string[];
      still?: string;
    };
    const samples = (source.sets || []).flatMap((set) =>
      Array.isArray(set) && typeof set[0] === "string"
        ? [{ title: set[0], note: typeof set[1] === "string" ? set[1] : "" }]
        : [],
    );
    const serviceDetails = (source.included || []).filter(
      (item) => typeof item === "string" && item.trim(),
    );
    const image = rosterImage(act.id, act.cat);
    const media: {
      src: string;
      alt: string;
      crop: "face" | "group" | "mark";
      playable?: "audio";
      title?: string;
    }[] = [{ src: image.src, alt: act.name, crop: image.crop }];
    const sampleTitle = samples[0]?.title;
    if (act.id === "quartet" && sampleTitle) {
      media.push({
        src: "/encore/assets/audio/harbor-ceremony.wav",
        alt: sampleTitle,
        crop: "group",
        playable: "audio",
        title: sampleTitle,
      });
    }
    return {
      id,
      slug: act.id,
      stage_name: act.name,
      category: act.cat,
      neighborhood: act.hood,
      bio: act.bio,
      headline: act.headline,
      serviceLine,
      verified: Boolean(act.elite) || act.rating >= 4.9,
      tier: act.elite ? "featured" : "standard",
      rating: act.rating,
      media,
      samples,
      serviceDetails,
      response_minutes: responseMinutes(act.responds),
      packages: act.pkgs.slice(0, 4).map((item, index) =>
        pkg(
          rosterId(`${act.id}:pkg:${index}`),
          item.name,
          item.price,
          (act.included || []).slice(0, 4),
          unit,
          item.hours,
        ),
      ),
      featured: Boolean(act.elite),
      foundingSlot: null,
    };
  });
  return {
    sample: true as const,
    policy: null,
    artists,
    availability: artists.map((artist) => slot(artist.id, rosterId(`${artist.slug}:slot`))),
    reviews: artists.flatMap((artist) => {
      const act = ACTS.find((item) => item.id === artist.slug);
      const body = act?.reviewItems?.[0]?.text;
      if (!body) return [];
      return [
        {
          id: rosterId(`${artist.slug}:review`),
          artist_id: artist.id,
          direction: "client_to_artist",
          rating: 5,
          body: `Sample review. ${body}`,
          category_ratings: null,
          created_at: windowStart.toISOString(),
        },
      ];
    }),
  };
}
