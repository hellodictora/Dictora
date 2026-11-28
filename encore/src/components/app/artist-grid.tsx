import { Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import type { Json } from "@/integrations/supabase/types";
import type { getCatalog } from "@/lib/app/data.functions";
import { WishlistHeart } from "./wishlist-heart";
import { useLocale } from "@/lib/app/locale";
export function mediaSource(media: Json) {
  if (!Array.isArray(media)) return "";
  const item = media[0];
  return item && typeof item === "object" && !Array.isArray(item) && typeof item["src"] === "string"
    ? item["src"]
    : "";
}
export type CatalogArtist = Omit<Awaited<ReturnType<typeof getCatalog>>[number], "featured"> & {
  featured?: boolean;
  foundingSlot?: number | null;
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
      {artists.map((a) => (
        <article
          key={a.id}
          className={carousel ? "w-[72%] shrink-0 snap-start sm:w-auto" : undefined}
        >
          <div className="relative">
            <Link
              to="/app/artists/$slug"
              params={{ slug: a.slug }}
              aria-label={`View ${a.stage_name}`}
            >
              <img
                src={mediaSource(a.media)}
                alt={a.stage_name}
                loading="lazy"
                decoding="async"
                width={800}
                height={600}
                className="aspect-[4/3] w-full rounded-[22px] object-cover transition-opacity hover:opacity-90"
              />
            </Link>
            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-background/80 px-2.5 py-1 text-xs font-medium backdrop-blur">
              <Star className="size-3.5 fill-current text-[var(--encore-brass)]" />
              {a.rating}
            </span>
            <div className="absolute right-3 top-3">
              <WishlistHeart artistId={a.id} name={a.stage_name} />
            </div>
          </div>
          <h3 className="mt-3 font-serif text-xl leading-snug">
            <Link to="/app/artists/$slug" params={{ slug: a.slug }}>
              {a.stage_name}
            </Link>
          </h3>
          <p className="mt-1 truncate text-sm text-muted-foreground">
            {a.headline || a.category} · {a.neighborhood}
          </p>
          <p className="mt-2 font-serif text-lg">
            {a.packages.length
              ? `${locale === "es" ? "Desde" : "From"} $${Math.min(...a.packages.map((p) => p.price)).toLocaleString()}${a.packages.some((p) => p.price_unit === "guest") ? (locale === "es" ? " / invitado" : "") : ""}`
              : locale === "es"
                ? "Paquetes próximamente"
                : "Packages forthcoming"}
          </p>
        </article>
      ))}
    </div>
  );
}
