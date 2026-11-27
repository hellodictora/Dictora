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
export function ArtistGrid({ artists }: { artists: CatalogArtist[] }) {
  const { locale, t } = useLocale();
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 xl:grid-cols-4">
      {artists.map((a) => (
        <article key={a.id}>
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
                className="aspect-[4/3] w-full rounded-md object-cover transition-opacity hover:opacity-90"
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
