/** Sample roster used only when Supabase is not configured. */
export function supabasePublicConfigured() {
  const serverEnv = typeof process === "undefined" ? undefined : process.env;
  const url = import.meta.env["VITE_SUPABASE_URL"] || serverEnv?.["SUPABASE_URL"];
  const key =
    import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || serverEnv?.["SUPABASE_PUBLISHABLE_KEY"];
  return Boolean(url && key);
}

/** Local preview identity used only while Supabase is not connected. */
export const previewUserId = "00000000-0000-4000-8000-0000000000a1";

export function sampleAccount() {
  return {
    profile: {
      id: previewUserId,
      display_name: "Gary",
      avatar_url: null,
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

function photo(src: string) {
  return [{ src, alt: "Sample listing photo" }];
}

function pkg(
  id: string,
  name: string,
  price: number,
  inclusions: string[],
  priceUnit: "event" | "guest" = "event",
) {
  return {
    id,
    name,
    duration: 3,
    price,
    price_unit: priceUnit,
    inclusions,
    add_ons: [{ name: "Extra hour", price: 250 }],
  };
}

const marlo = "6f1b2c3d-4e5f-4a6b-8c7d-111111111111";
const tasha = "6f1b2c3d-4e5f-4a6b-8c7d-222222222222";
const velvet = "6f1b2c3d-4e5f-4a6b-8c7d-333333333333";
const brass = "6f1b2c3d-4e5f-4a6b-8c7d-444444444444";
const ivy = "6f1b2c3d-4e5f-4a6b-8c7d-555555555555";

export function sampleBrowse() {
  const artists = [
    {
      id: marlo,
      slug: "marlo",
      stage_name: "Marlo Quartet",
      category: "music",
      neighborhood: "Marigny",
      bio: "Sample listing. A courtyard jazz quartet standing in until the Supabase roster is connected.",
      headline: "Sample listing · Courtyard jazz",
      verified: true,
      tier: "featured",
      rating: 4.9,
      media: photo("/encore/assets/media/band.jpg"),
      response_minutes: 45,
      packages: [
        pkg("6f1b2c3d-4e5f-4a6b-8c7d-111111111112", "Cocktail hour", 1600, [
          "Quartet",
          "Wireless sound",
        ]),
      ],
      featured: true,
      foundingSlot: null,
    },
    {
      id: tasha,
      slug: "tasha",
      stage_name: "DJ Tasha",
      category: "dj",
      neighborhood: "Warehouse District",
      bio: "Sample listing. Late-night sets for a reception that does not want to end.",
      headline: "Sample listing · Late-night DJ",
      verified: true,
      tier: "standard",
      rating: 4.8,
      media: photo("/encore/assets/media/dj.jpg"),
      response_minutes: 30,
      packages: [
        pkg("6f1b2c3d-4e5f-4a6b-8c7d-222222222223", "Reception to last call", 1200, [
          "Four hours",
          "Dance floor lighting",
        ]),
      ],
      featured: false,
      foundingSlot: null,
    },
    {
      id: velvet,
      slug: "velvet",
      stage_name: "Velvet Table",
      category: "food",
      neighborhood: "Garden District",
      bio: "Sample listing. A private chef for seated dinners and rehearsal celebrations.",
      headline: "Sample listing · Private chef",
      verified: false,
      tier: "standard",
      rating: 4.7,
      media: photo("/encore/assets/biz/charcuterie.jpg"),
      response_minutes: 90,
      packages: [
        pkg(
          "6f1b2c3d-4e5f-4a6b-8c7d-333333333334",
          "Seated dinner",
          85,
          ["Four courses", "Service staff"],
          "guest",
        ),
      ],
      featured: false,
      foundingSlot: null,
    },
    {
      id: brass,
      slug: "brass",
      stage_name: "Brass on Royal",
      category: "music",
      neighborhood: "French Quarter",
      bio: "Sample listing. A second-line brass band for the walk between the ceremony and the party.",
      headline: "Sample listing · Second line",
      verified: true,
      tier: "founding",
      rating: 5,
      media: photo("/encore/assets/biz/jazzcab.jpg"),
      response_minutes: 60,
      packages: [
        pkg("6f1b2c3d-4e5f-4a6b-8c7d-444444444445", "Second line", 2200, [
          "Six pieces",
          "Procession route",
        ]),
      ],
      featured: true,
      foundingSlot: 1,
    },
    {
      id: ivy,
      slug: "ivy-bar",
      stage_name: "Ivy & Rye",
      category: "bar",
      neighborhood: "Bywater",
      bio: "Sample listing. A traveling bar for toasts, signatures, and one more round.",
      headline: "Sample listing · Mixologists",
      verified: false,
      tier: "standard",
      rating: 4.6,
      media: photo("/encore/assets/biz/winebar.jpg"),
      response_minutes: 120,
      packages: [
        pkg("6f1b2c3d-4e5f-4a6b-8c7d-555555555556", "Signature bar", 950, [
          "Two bartenders",
          "Three signatures",
        ]),
      ],
      featured: false,
      foundingSlot: null,
    },
  ];
  return {
    sample: true as const,
    policy: null,
    artists,
    availability: [
      slot(marlo, "6f1b2c3d-4e5f-4a6b-8c7d-aaaaaaaaaaa1"),
      slot(tasha, "6f1b2c3d-4e5f-4a6b-8c7d-aaaaaaaaaaa2"),
      slot(velvet, "6f1b2c3d-4e5f-4a6b-8c7d-aaaaaaaaaaa3"),
      slot(brass, "6f1b2c3d-4e5f-4a6b-8c7d-aaaaaaaaaaa4"),
      slot(ivy, "6f1b2c3d-4e5f-4a6b-8c7d-aaaaaaaaaaa5"),
    ],
    reviews: [
      {
        id: "6f1b2c3d-4e5f-4a6b-8c7d-999999999999",
        artist_id: marlo,
        direction: "client_to_artist",
        rating: 5,
        body: "Sample review. The quartet kept the courtyard full until the last toast.",
        category_ratings: null,
        created_at: windowStart.toISOString(),
      },
    ],
  };
}
