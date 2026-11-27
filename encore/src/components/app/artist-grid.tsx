import { Link } from "@tanstack/react-router";
import { Star, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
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
  const { locale, t } = useLocale();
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
          {a.foundingSlot && (
            <p className="mb-2 text-xs font-medium text-primary">
              Founding Artist #{a.foundingSlot}
            </p>
          )}
          {a.featured && (
            <p className="mb-2 text-xs font-medium text-primary">Featured · Artist Pro placement</p>
          )}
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
                className="aspect-[4/3] w-full rounded-2xl object-cover transition-opacity hover:opacity-90 sm:rounded-md"
              />
            </Link>
            <div className="absolute right-3 top-3">
              <WishlistHeart artistId={a.id} name={a.stage_name} />
            </div>
          </div>
          <div className="mt-4 flex items-start justify-between gap-2">
            <h3 className="font-serif text-xl leading-snug">
              <Link to="/app/artists/$slug" params={{ slug: a.slug }}>
                {a.stage_name}
              </Link>
            </h3>
            <span className="flex shrink-0 items-center gap-1 text-sm">
              <Star className="size-3.5" />
              {a.rating}
            </span>
          </div>
          <p className="mt-1 truncate text-sm text-muted-foreground">{a.headline || a.category}</p>
          <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="size-3" />
            {a.neighborhood}
            {a.verified ? ` · ${t("Verified")}` : ""}
          </p>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-sm">
              {a.packages.length
                ? `${locale === "es" ? "Desde" : "From"} $${Math.min(...a.packages.map((p) => p.price)).toLocaleString()}${a.packages.some((p) => p.price_unit === "guest") ? (locale === "es" ? " / invitado" : " / guest") : ""}`
                : locale === "es"
                  ? "Paquetes próximamente"
                  : "Packages forthcoming"}
            </span>
            <Button asChild variant="link" size="sm" className="px-0">
              <Link to="/app/artists/$slug" params={{ slug: a.slug }}>
                {locale === "es" ? "Ver artista" : "View artist"}
              </Link>
            </Button>
          </div>
        </article>
      ))}
    </div>
  );
}
