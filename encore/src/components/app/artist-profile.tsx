import { useLocale } from "@/lib/app/locale";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { recordArtistView } from "@/lib/app/phase-three.functions";
import { Share2, ShieldCheck, Clock, Star, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSuspenseQuery } from "@tanstack/react-query";
import { browseQuery } from "@/lib/app/public-queries";
import { ArtistGrid, mediaSource, type CatalogArtist } from "./artist-grid";
import { WishlistHeart } from "./wishlist-heart";
import { BookingCard } from "./booking-card";
import { categories, moneyLabel } from "@/lib/app/marketplace";
import { rememberedRoster, rosterDate } from "@/lib/app/artist-directory";
import { FlagControl } from "./flag-control";
import { shareEncore } from "@/lib/mobile";
import { RichMedia } from "./rich-media";
import { ShareMenu } from "./share-menu";

const PERFORMANCE = new Set(["music", "dj", "show", "cabaret", "magic", "host"]);

type ProfileArtist = CatalogArtist & { response_minutes?: number | null };

function strings(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

function serviceLabel(artist: ProfileArtist, t: (value: string) => string) {
  const specific = artist.serviceLine?.trim();
  if (specific) return specific;
  const named = categories[artist.category];
  if (named) return t(named);
  return artist.category?.trim() ?? "";
}

function priceUnit(unit: string | null | undefined, locale: string) {
  if (unit === "guest") return locale === "es" ? "por invitado" : "per guest";
  if (unit === "event") return locale === "es" ? "por evento" : "per event";
  return "";
}

function responseLabel(minutes: number, locale: string) {
  const quick = minutes < 60;
  const amount = quick ? minutes : Math.round(minutes / 60);
  const unit =
    locale === "es"
      ? quick
        ? amount === 1
          ? "minuto"
          : "minutos"
        : amount === 1
          ? "hora"
          : "horas"
      : quick
        ? amount === 1
          ? "minute"
          : "minutes"
        : amount === 1
          ? "hour"
          : "hours";
  return `${amount} ${unit}`;
}

function dateNeedsConfirmation(
  date: string,
  slots: { starts_at: string; ends_at: string; state: string }[],
) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return true;
  const covering = slots.filter(
    (slot) => slot.starts_at.slice(0, 10) <= date && slot.ends_at.slice(0, 10) >= date,
  );
  return covering.length === 0 || covering.some((slot) => slot.state !== "available");
}

function returnToRoster() {
  const state = window.history.state as { idx?: number } | null;
  if (state && typeof state.idx === "number" && state.idx > 0) {
    window.history.back();
    return;
  }
  window.location.assign(rememberedRoster() || "/app/artists");
}

export function ArtistProfile({ artist }: { artist: ProfileArtist }) {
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
  const [ask, setAsk] = useState(true);
  const [confirmedDate, setConfirmedDate] = useState("");
  const images = Array.isArray(artist.media)
    ? artist.media.flatMap((item) =>
        item && typeof item === "object" && !Array.isArray(item) && typeof item["src"] === "string"
          ? [item["src"]]
          : [],
      )
    : [];
  const embeds = Array.isArray(artist.media)
    ? artist.media.flatMap((item) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) return [];
        const url = (item as { embed_url?: unknown }).embed_url;
        return typeof url === "string" ? [url] : [];
      })
    : [];
  const availability = market.availability.filter((slot) => slot.artist_id === artist.id);
  useEffect(() => {
    const date = rosterDate();
    const needs = dateNeedsConfirmation(date, availability);
    setAsk(needs);
    setConfirmedDate(needs ? "" : date);
  }, [availability]);
  const reviews = market.reviews.filter(
    (review) => review.direction === "client_to_artist" && review.artist_id === artist.id,
  );
  const priced = artist.packages.filter((item) => Number.isFinite(item.price));
  const starting = priced.length
    ? priced.reduce((best, item) => (item.price < best.price ? item : best))
    : null;
  const unit = priceUnit(starting?.price_unit, locale);
  const included = strings(starting?.inclusions);
  const sharedIncluded = included.length
    ? included
    : strings(artist.serviceDetails);
  const samples = (artist.samples || []).filter((sample) => sample.title.trim());
  const performance = PERFORMANCE.has(artist.category);
  const extraImages = images.slice(1);
  const short = (artist.headline || artist.bio || "").trim();
  const about = artist.bio.trim() && artist.bio.trim() !== short ? artist.bio.trim() : "";
  const service = serviceLabel(artist, t);
  const neighborhood = artist.neighborhood?.trim() ?? "";
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const similar = catalog
    .filter((item) => item.category === artist.category && item.id !== artist.id)
    .slice(0, 4);

  const sampleSection = samples.length ? (
    <section className="border-b border-border py-8">
      <h2 className="font-serif text-3xl">{t(performance ? "Performance samples" : "Recent work")}</h2>
      <ul className="mt-5 space-y-4">
        {samples.map((sample) => (
          <li key={`${sample.title}-${sample.note}`}>
            <p className="font-serif text-xl">{sample.title}</p>
            {sample.note ? <p className="mt-1 text-sm text-muted-foreground">{sample.note}</p> : null}
          </li>
        ))}
      </ul>
      {embeds.map((url, index) => (
        <RichMedia key={url} url={url} title={`${artist.stage_name} · performance ${index + 1}`} />
      ))}
    </section>
  ) : embeds.length ? (
    <section className="border-b border-border py-8">
      <h2 className="font-serif text-3xl">{t("Performance samples")}</h2>
      {embeds.map((url, index) => (
        <RichMedia key={url} url={url} title={`${artist.stage_name} · performance ${index + 1}`} />
      ))}
    </section>
  ) : null;

  const gallerySection = extraImages.length ? (
    <section className="border-b border-border py-8">
      <h2 className="mb-5 font-serif text-3xl">{t("Portfolio")}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {extraImages.map((src, index) => (
          <img
            key={src}
            src={src}
            alt={`${artist.stage_name} portfolio image ${index + 2}`}
            className="aspect-[4/3] w-full rounded-md object-cover"
          />
        ))}
      </div>
    </section>
  ) : null;

  const packageSection = artist.packages.length ? (
    <section className="border-b border-border py-8">
      <h2 className="mb-5 font-serif text-3xl">
        {t(performance ? "Packages" : "Service details")}
      </h2>
      <div className="space-y-5">
        {artist.packages.map((item) => {
          const itemUnit = priceUnit(item.price_unit, locale);
          const extras = strings(item.inclusions).filter((line) => !sharedIncluded.includes(line));
          return (
            <article key={item.id} className="rounded-md border border-border p-5">
              <div className="flex flex-wrap justify-between gap-3">
                <h3 className="font-serif text-xl">{item.name}</h3>
                <p>
                  {moneyLabel(item.price)}
                  {itemUnit ? ` ${itemUnit}` : ""}
                </p>
              </div>
              {item.duration ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  {item.duration} {t("hours")}
                </p>
              ) : null}
              {extras.length ? (
                <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                  {extras.map((line) => (
                    <li key={line}>✓ {line}</li>
                  ))}
                </ul>
              ) : null}
              {Array.isArray(item.add_ons) && item.add_ons.length > 0 ? (
                <details className="mt-4 text-sm">
                  <summary className="cursor-pointer">{t("Available add-ons")}</summary>
                  {item.add_ons.map((addon, index) =>
                    addon && typeof addon === "object" && !Array.isArray(addon) ? (
                      <p className="mt-2" key={index}>
                        {String(addon["name"])} · {moneyLabel(Number(addon["price"]) || 0)}
                      </p>
                    ) : null,
                  )}
                </details>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  ) : null;

  const sections = performance
    ? [sampleSection, gallerySection, packageSection]
    : [packageSection, gallerySection, sampleSection];

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-2">
        <Button type="button" variant="link" className="px-0" onClick={returnToRoster}>
          {t("← All artists")}
        </Button>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="outline"
            className="size-11 px-0 lg:h-9 lg:w-auto lg:px-4"
            aria-label={t("Copy link")}
            onClick={async () => {
              try {
                setShare(await shareEncore(artist.stage_name, `/app/artists/${artist.slug}`));
              } catch {
                setShare("Copy the page address to share this artist.");
              }
            }}
          >
            <Share2 />
            <span className="max-lg:sr-only">{t("Copy link")}</span>
          </Button>
          <ShareMenu compact title={artist.stage_name} path={`/app/artists/${artist.slug}`} />
          <WishlistHeart artistId={artist.id} name={artist.stage_name} />
          <FlagControl compact kind="media" targetId={artist.id} />
        </div>
      </div>
      {share ? (
        <p role="status" className="mb-3 text-sm">
          {share}
        </p>
      ) : null}
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <header>
          {artist.foundingSlot ? (
            <p className="mb-3 text-sm font-medium text-primary">
              {t("Founding Artist #")}
              {artist.foundingSlot}
            </p>
          ) : null}
          <h1 className="font-serif text-5xl leading-none sm:text-6xl">{artist.stage_name}</h1>
          {service || neighborhood ? (
            <p className="mt-4 text-sm text-[var(--encore-brass)]">
              {service}
              {service && neighborhood ? " · " : ""}
              {neighborhood}
              {artist.featured ? ` · ${t("Encore Elite")}` : ""}
            </p>
          ) : null}
          {short ? <p className="mt-4 max-w-2xl text-lg leading-snug">{short}</p> : null}
          <div className="my-4 flex flex-wrap items-center gap-5 text-sm">
            <span className="flex items-center gap-1">
              <Star className="size-4" />
              {artist.rating} {t("· Catalog rating")}
            </span>
            {artist.verified ? (
              <span className="flex items-center gap-1">
                <ShieldCheck className="size-4" />
                {t("Verified artist")}
              </span>
            ) : null}
            <span className="flex items-center gap-1">
              <Clock className="size-4" />
              {artist.response_minutes
                ? `${locale === "es" ? "Suele responder en" : "Usually responds in"} ${responseLabel(artist.response_minutes, locale)}`
                : t("Response time not yet recorded")}
            </span>
          </div>
          {starting ? (
            <p className="font-serif text-3xl">
              {locale === "es" ? "Desde" : "From"} {moneyLabel(starting.price)}
              {unit ? <span className="ml-2 font-sans text-base text-muted-foreground">{unit}</span> : null}
            </p>
          ) : null}
          {sharedIncluded.length ? (
            <p className="mt-3 max-w-2xl text-sm leading-relaxed">
              <span className="font-medium">{t("Includes")}: </span>
              {sharedIncluded.join(", ")}
            </p>
          ) : null}
        </header>
        <BookingCard artist={artist} ask={ask} date={confirmedDate} />
      </div>
      <div className="relative mt-8 -mx-5 sm:mx-0">
        <img
          src={images[photo] || mediaSource(artist.media)}
          alt={`${artist.stage_name} gallery image ${photo + 1}`}
          className="aspect-[16/9] max-h-72 w-full object-cover sm:max-h-[560px] sm:rounded-md"
        />
        {images.length > 1 && (
          <div className="absolute bottom-4 right-4 flex gap-2">
            <Button
              variant="secondary"
              size="icon"
              aria-label={t("Previous photo")}
              onClick={() => setPhoto((index) => (index + images.length - 1) % images.length)}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              aria-label={t("Next photo")}
              onClick={() => setPhoto((index) => (index + 1) % images.length)}
            >
              <ChevronRight />
            </Button>
          </div>
        )}
      </div>
      {about ? (
        <section className="mt-10 border-t border-border pt-8">
          <h2 className="font-serif text-3xl">{t("About")}</h2>
          <p className="mt-5 max-w-3xl whitespace-pre-wrap leading-relaxed text-muted-foreground">{about}</p>
        </section>
      ) : null}
      {sections}
      {availability.length ? (
        <section className="border-b border-border py-8">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-3xl">{t("Availability")}</h2>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("Previous month")}
                onClick={() => setMonth((value) => new Date(value.getFullYear(), value.getMonth() - 1, 1))}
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
                onClick={() => setMonth((value) => new Date(value.getFullYear(), value.getMonth() + 1, 1))}
              >
                <ChevronRight />
              </Button>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-7 gap-1 text-center">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <span key={day} className="text-xs text-muted-foreground">
                {t(day)}
              </span>
            ))}
            {Array.from({ length: month.getDay() }, (_, index) => (
              <span key={`blank${index}`} />
            ))}
            {Array.from({ length: days }, (_, index) => {
              const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-${String(index + 1).padStart(2, "0")}`;
              const slots = availability.filter(
                (slot) => slot.starts_at.slice(0, 10) <= key && slot.ends_at.slice(0, 10) >= key,
              );
              const state = slots.some((slot) => slot.state !== "available")
                ? "Unavailable"
                : slots.some((slot) => slot.state === "available")
                  ? "Available"
                  : "Unconfirmed";
              return (
                <div
                  key={key}
                  title={state}
                  aria-label={`${key}: ${state}`}
                  className={`flex aspect-square flex-col items-center justify-center rounded-md text-sm ${state === "Available" ? "bg-secondary" : state === "Unavailable" ? "bg-muted text-muted-foreground line-through" : "border border-border"}`}
                >
                  {index + 1}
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
      ) : null}
      {reviews.length ? (
        <section className="py-8">
          <h2 className="mb-5 font-serif text-3xl">{t("Event reviews")}</h2>
          {reviews.map((review) => (
            <article key={review.id} className="border-b border-border py-4">
              <p className="text-sm">
                {review.rating} ★ · {new Date(review.created_at).toLocaleDateString()}
              </p>
              <p className="mt-3">{review.body}</p>
              <FlagControl kind="review" targetId={review.id} />
              <p className="mt-3 text-xs text-muted-foreground">
                {review.category_ratings &&
                typeof review.category_ratings === "object" &&
                !Array.isArray(review.category_ratings)
                  ? Object.entries(review.category_ratings)
                      .map(([key, value]) => `${key}: ${value}/5`)
                      .join(" · ")
                  : ""}
              </p>
            </article>
          ))}
        </section>
      ) : null}
      {similar.length ? (
        <section className="mt-10 pb-8">
          <h2 className="mb-6 font-serif text-3xl">{t("A similar kind of magic.")}</h2>
          <ArtistGrid carousel artists={similar as CatalogArtist[]} />
        </section>
      ) : null}
    </>
  );
}
