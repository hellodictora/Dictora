import { MobileBookBar } from "./mobile-chrome";
import { useLocale } from "@/lib/app/locale";
import { useState, useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { recordArtistView } from "@/lib/app/phase-three.functions";
import { Link } from "@tanstack/react-router";
import { Share2, ShieldCheck, Clock, Star, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQuery } from "@/lib/app/queries";
import { browseQuery } from "@/lib/app/public-queries";
import { ArtistGrid, mediaSource, type CatalogArtist } from "./artist-grid";
import { WishlistHeart } from "./wishlist-heart";
import { BookingCard } from "./booking-card";
import { moneyLabel } from "@/lib/app/marketplace";
import { Empty } from "./states";
import { FlagControl } from "./flag-control";
import { shareEncore } from "@/lib/mobile";
import { RichMedia } from "./rich-media";
import { ShareMenu } from "./share-menu";
export function ArtistProfile({
  artist,
}: {
  artist: CatalogArtist & { response_minutes?: number | null };
}) {
  const { t, locale } = useLocale();
  const record = useServerFn(recordArtistView);
  useEffect(() => {
    const key = `encore-view-${artist.id}`;
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, "1");
      void record({ data: { id: artist.id } });
    }
  }, [artist.id, record]);
  const { data: market } = useSuspenseQuery(browseQuery());
  const catalog = market.artists;
  const [photo, setPhoto] = useState(0);
  const [share, setShare] = useState("");
  const [month, setMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const images = Array.isArray(artist.media)
    ? artist.media.flatMap((v) =>
        v && typeof v === "object" && !Array.isArray(v) && typeof v["src"] === "string"
          ? [v["src"]]
          : [],
      )
    : [];
  const availability = market.availability.filter((a) => a.artist_id === artist.id);
  const reviews = market.reviews.filter(
    (r) => r.direction === "client_to_artist" && r.artist_id === artist.id,
  );
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  return (
    <>
      <div className="relative -mx-5 mb-5 sm:mx-0">
        <Button asChild variant="secondary" size="icon" className="absolute left-4 top-4 z-10 rounded-full">
          <Link to="/app/artists" aria-label={t("All artists")}>
            <ChevronLeft />
          </Link>
        </Button>
        <img
          src={images[photo] || mediaSource(artist.media)}
          alt={`${artist.stage_name} gallery image ${photo + 1}`}
          className="aspect-[4/3] max-h-[560px] w-full object-cover sm:aspect-[16/9] sm:rounded-md"
        />
        {images.length > 1 && (
          <div className="absolute bottom-4 right-4 flex gap-2">
            <Button
              variant="secondary"
              size="icon"
              aria-label={t("Previous photo")}
              onClick={() => setPhoto((i) => (i + images.length - 1) % images.length)}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              aria-label={t("Next photo")}
              onClick={() => setPhoto((i) => (i + 1) % images.length)}
            >
              <ChevronRight />
            </Button>
          </div>
        )}
      </div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="link" className="px-0">
          <Link to="/app/artists">{t("← All artists")}</Link>
        </Button>
        <div className="flex max-w-full flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={async () => {
              try {
                setShare(await shareEncore(artist.stage_name, `/app/artists/${artist.slug}`));
              } catch {
                setShare("Copy the page address to share this artist.");
              }
            }}
          >
            <Share2 />
            {t("Copy link")}
          </Button>
          <ShareMenu title={artist.stage_name} path={`/app/artists/${artist.slug}`} />
          <WishlistHeart artistId={artist.id} name={artist.stage_name} />
          <FlagControl kind="media" targetId={artist.id} />
        </div>
      </div>
      {share && (
        <p role="status" className="mb-3 text-sm">
          {share}
        </p>
      )}
      <header>
        {artist.foundingSlot && (
          <p className="mb-3 text-sm font-medium text-primary">
            {t("Founding Artist #")}
            {artist.foundingSlot}
          </p>
        )}
        <p className="text-sm text-[var(--encore-brass)]">
          {artist.neighborhood}
          {artist.featured ? ` · ${t("Encore Elite")}` : ""}
        </p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl">{artist.stage_name}</h1>
        <div className="my-4 flex flex-wrap items-center gap-5 text-sm">
          <span className="flex items-center gap-1">
            <Star className="size-4" />
            {artist.rating} {t("· Catalog rating")}
          </span>
          {artist.verified && (
            <span className="flex items-center gap-1">
              <ShieldCheck className="size-4" />
              {t("Verified artist")}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Clock className="size-4" />
            {artist.response_minutes
              ? `${locale === "es" ? "Suele responder en" : "Usually responds in"} ${artist.response_minutes < 60 ? `${artist.response_minutes} ${locale === "es" ? "minutos" : "minutes"}` : `${Math.round(artist.response_minutes / 60)} ${t("hours")}`}`
              : t("Response time not yet recorded")}
          </span>
        </div>
      </header>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div>
          <section className="border-b border-border pb-8">
            <h2 className="font-serif text-3xl">{artist.headline || t("Meet your artist")}</h2>
            <p className="mt-5 whitespace-pre-wrap leading-relaxed text-muted-foreground">
              {artist.bio}
            </p>
            {Array.isArray(artist.media) &&
              artist.media.map((item, index) =>
                item &&
                typeof item === "object" &&
                !Array.isArray(item) &&
                typeof item["embed_url"] === "string" ? (
                  <RichMedia
                    key={index}
                    url={item["embed_url"]}
                    title={`${artist.stage_name} · performance ${index + 1}`}
                  />
                ) : null,
              )}
          </section>
          <section className="py-8">
            <h2 className="mb-5 font-serif text-3xl">
              {t("The right package for your occasion.")}
            </h2>
            <Button asChild variant="outline" className="mb-5">
              <Link to="/app/events">{t("Add artists to one event")}</Link>
            </Button>
            <div className="space-y-5">
              {artist.packages.map((p) => (
                <article key={p.id} className="rounded-md border border-border p-5">
                  <div className="flex flex-wrap justify-between gap-3">
                    <h3 className="font-serif text-xl">{p.name}</h3>
                    <p>
                      {moneyLabel(p.price)}
                      {p.price_unit === "guest" ? " / guest" : ""}
                    </p>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {p.duration} {t("hours")}
                  </p>
                  {Array.isArray(p.inclusions) && (
                    <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                      {p.inclusions.map((v, i) => (
                        <li key={i}>✓ {typeof v === "string" ? v : ""}</li>
                      ))}
                    </ul>
                  )}
                  {Array.isArray(p.add_ons) && p.add_ons.length > 0 && (
                    <details className="mt-4 text-sm">
                      <summary className="cursor-pointer">{t("Available add-ons")}</summary>
                      {p.add_ons.map((v, i) =>
                        v && typeof v === "object" && !Array.isArray(v) ? (
                          <p className="mt-2" key={i}>
                            {String(v["name"])} · {moneyLabel(Number(v["price"]) || 0)}
                          </p>
                        ) : null,
                      )}
                    </details>
                  )}
                </article>
              ))}
            </div>
          </section>
          <section className="border-y border-border py-8">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-3xl">{t("Availability")}</h2>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("Previous month")}
                  onClick={() => setMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
                >
                  <ChevronLeft />
                </Button>
                <span className="text-sm">
                  {month.toLocaleDateString(locale === "es" ? "es-US" : "en-US", {
                    month: "long",
                    year: "numeric",
                  })}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("Next month")}
                  onClick={() => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
                >
                  <ChevronRight />
                </Button>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-7 gap-1 text-center">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <span key={d} className="text-xs text-muted-foreground">
                  {t(d)}
                </span>
              ))}
              {Array.from({ length: month.getDay() }, (_, i) => (
                <span key={`blank${i}`} />
              ))}
              {Array.from({ length: days }, (_, i) => {
                const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
                const slots = availability.filter(
                  (v) => v.starts_at.slice(0, 10) <= key && v.ends_at.slice(0, 10) >= key,
                );
                const state = slots.some((v) => v.state !== "available")
                  ? "Unavailable"
                  : slots.some((v) => v.state === "available")
                    ? "Available"
                    : "Unconfirmed";
                return (
                  <div
                    key={key}
                    title={state}
                    aria-label={`${key}: ${state}`}
                    className={`flex aspect-square flex-col items-center justify-center rounded-md text-sm ${state === "Available" ? "bg-secondary" : state === "Unavailable" ? "bg-muted text-muted-foreground line-through" : "border border-border"}`}
                  >
                    {i + 1}
                    <span className="text-[9px]">
                      {state === "Available" ? "Open" : state === "Unavailable" ? "—" : "?"}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              {t(
                "Open = published availability · — = unavailable · ? = unconfirmed. A request is not a reservation.",
              )}
            </p>
          </section>
          <section className="py-8">
            <h2 className="mb-5 font-serif text-3xl">{t("Event reviews")}</h2>
            {reviews.length ? (
              reviews.map((r) => (
                <article key={r.id} className="border-b border-border py-4">
                  <p className="text-sm">
                    {r.rating} ★ · {new Date(r.created_at).toLocaleDateString()}
                  </p>
                  <p className="mt-3">{r.body}</p>
                  <FlagControl kind="review" targetId={r.id} />
                  <p className="mt-3 text-xs text-muted-foreground">
                    {r.category_ratings &&
                    typeof r.category_ratings === "object" &&
                    !Array.isArray(r.category_ratings)
                      ? Object.entries(r.category_ratings)
                          .map(([k, v]) => `${k}: ${v}/5`)
                          .join(" · ")
                      : ""}
                  </p>
                </article>
              ))
            ) : (
              <Empty
                title={t("A new chapter on Encore")}
                detail="Verified completed-event reviews will appear here."
              />
            )}
          </section>
        </div>
        <div id="book" className="scroll-mt-28 self-start lg:sticky lg:top-6">
          <BookingCard artist={artist} />
        </div>
      </div>
      <MobileBookBar
        fromPrice={
          artist.packages.length
            ? `${locale === "es" ? "Desde" : "From"} $${Math.min(...artist.packages.map((p) => p.price)).toLocaleString()}`
            : t("Packages forthcoming")
        }
        label={t("Request to book")}
      />
      <section className="mt-10">
        <h2 className="mb-6 font-serif text-3xl">{t("A similar kind of magic.")}</h2>
        <ArtistGrid
          carousel
          artists={catalog
            .filter((a) => a.category === artist.category && a.id !== artist.id)
            .slice(0, 4)}
        />
      </section>
    </>
  );
}
