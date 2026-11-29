import { Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import type { Json } from "@/integrations/supabase/types";
import type { getCatalog } from "@/lib/app/data.functions";
import { WishlistHeart } from "./wishlist-heart";
import { useLocale } from "@/lib/app/locale";
import { categories, moneyLabel, priceUnitKey } from "@/lib/app/marketplace";
export function mediaSource(media: Json) {
  return mediaPicture(media).src;
}

export function mediaPicture(media: Json) {
  if (!Array.isArray(media)) return { src: "", crop: "mark" };
  const item = media.find(
    (entry) =>
      entry &&
      typeof entry === "object" &&
      !Array.isArray(entry) &&
      typeof entry["src"] === "string" &&
      entry["playable"] !== "audio" &&
      entry["playable"] !== "video",
  );
  if (!item || typeof item !== "object" || Array.isArray(item) || typeof item["src"] !== "string") {
    return { src: "", crop: "mark" };
  }
  const crop = item["crop"];
  return {
    src: item["src"],
    crop: crop === "face" || crop === "group" || crop === "mark" ? crop : "face",
  };
}
export type CatalogArtist = Omit<Awaited<ReturnType<typeof getCatalog>>[number], "featured"> & {
  featured?: boolean;
  foundingSlot?: number | null;
  serviceLine?: string;
  samples?: { title: string; note: string }[];
  serviceDetails?: string[];
};
export function ArtistGrid({
  artists,
  carousel = false,
}: {
  artists: CatalogArtist[];
  /** On phones, show a horizontal snap row like the mobile app. */
  carousel?: boolean;
}) {
  const { locale } = useLocale();
  return (
    <div
      className={
        carousel
          ? "encore-scroll-row -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-9 sm:overflow-visible sm:px-0 xl:grid-cols-4"
          : "grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 xl:grid-cols-4"
      }
    >
      {artists.map((a) => {
        const picture = mediaPicture(a.media);
        return (
        <article
          key={a.id}
          className={carousel ? "h-full w-[72%] shrink-0 snap-start sm:w-auto" : "h-full"}
        >
          <div className="flex h-full min-w-0 items-start gap-3">
            <Link
              to="/app/artists/$slug"
              params={{ slug: a.slug }}
              aria-label={`View ${a.stage_name}`}
              className="shrink-0"
            >
              <img
                src={picture.src}
                alt=""
                loading="lazy"
                decoding="async"
                width={64}
                height={64}
                className={
                  picture.crop === "group"
                    ? "size-12 rounded-full bg-[#141210] object-cover object-[center_68%] sm:size-14"
                    : picture.crop === "mark"
                      ? "size-12 rounded-full bg-secondary object-cover sm:size-14"
                      : "size-12 rounded-full object-cover object-center sm:size-14"
                }
              />
            </Link>
            <div className="flex h-full min-w-0 flex-1 flex-col">
              <div className="flex items-start gap-2">
                <h3 className="min-w-0 flex-1 break-words font-serif text-xl leading-snug">
                  <Link to="/app/artists/$slug" params={{ slug: a.slug }}>
                    {a.stage_name}
                  </Link>
                </h3>
                <WishlistHeart artistId={a.id} name={a.stage_name} />
              </div>
              {typeof a.rating === "number" ? (
                <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium">
                  <Star className="size-3.5 fill-current text-[var(--encore-brass)]" />
                  {a.rating}
                </p>
              ) : null}
              <RosterMeta artist={a} />
              <div className="mt-auto pt-2">
                <RosterPrice artist={a} locale={locale} />
              </div>
            </div>
          </div>
        </article>
        );
      })}
    </div>
  );
}

function serviceLabel(artist: CatalogArtist, t: (value: string) => string) {
  const specific = artist.serviceLine?.trim();
  if (specific) return specific;
  const named = categories[artist.category];
  if (named) return t(named);
  return artist.category?.trim() ?? "";
}

function RosterMeta({ artist }: { artist: CatalogArtist }) {
  const { t } = useLocale();
  const service = serviceLabel(artist, t);
  const neighborhood = artist.neighborhood?.trim() ?? "";
  const description = (artist.headline || artist.bio || "").trim();
  if (!service && !neighborhood && !description) return null;
  return (
    <>
      {(service || neighborhood) && (
        <p className="mt-1 break-words text-sm text-muted-foreground">
          {service}
          {service && neighborhood ? " · " : ""}
          {neighborhood}
        </p>
      )}
      {description ? <p className="mt-1 line-clamp-2 text-sm leading-snug">{description}</p> : null}
    </>
  );
}

function RosterPrice({ artist, locale }: { artist: CatalogArtist; locale: string }) {
  const { t } = useLocale();
  const priced = artist.packages.filter((item) => Number.isFinite(item.price));
  if (!priced.length) return null;
  const starting = priced.reduce((best, item) => (item.price < best.price ? item : best));
  const unit = priceUnitKey(starting.price_unit);
  return (
    <p className="break-words font-serif text-lg leading-snug">
      {locale === "es" ? "Desde" : "From"} {moneyLabel(starting.price)}
      {unit ? ` ${t(unit)}` : ""}
    </p>
  );
}
