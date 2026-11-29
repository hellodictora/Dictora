import { useLocale } from "@/lib/app/locale";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { recordArtistView } from "@/lib/app/phase-three.functions";
import { MoreHorizontal, Pause, Play, ShieldCheck, Clock, Star, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSuspenseQuery } from "@tanstack/react-query";
import { browseQuery } from "@/lib/app/public-queries";
import { ArtistGrid, type CatalogArtist } from "./artist-grid";
import { WishlistHeart } from "./wishlist-heart";
import { BookingCard } from "./booking-card";
import { categories, durationParts, moneyLabel, priceUnitKey } from "@/lib/app/marketplace";
import { rememberedRoster, rosterDate } from "@/lib/app/artist-directory";
import { FlagControl } from "./flag-control";
import { RichMedia } from "./rich-media";
import { ShareMenu } from "./share-menu";
import { playableKind, type MediaCrop } from "@/lib/app/roster-media";
import { usePublicBrowse } from "./browse-context";
import { supabasePublicConfigured } from "@/lib/app/supabase-configured";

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

function priceUnit(unit: string | null | undefined, t: (value: string) => string) {
  const key = priceUnitKey(unit);
  return key ? t(key) : "";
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
  const preview = usePublicBrowse() && !supabasePublicConfigured();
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
  const [month, setMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [ask, setAsk] = useState(true);
  const pictures = readPictures(artist.media);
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
  }, [availability]);
  const reviews = market.reviews.filter(
    (review) => review.direction === "client_to_artist" && review.artist_id === artist.id,
  );
  const priced = artist.packages.filter((item) => Number.isFinite(item.price));
  const starting = priced.length
    ? priced.reduce((best, item) => (item.price < best.price ? item : best))
    : null;
  const unit = priceUnit(starting?.price_unit, t);
  const images = pictures.images;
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
        {extraImages.map((image, index) => (
          <img
            key={image.src}
            src={image.src}
            alt={`${artist.stage_name} portfolio image ${index + 2}`}
            className={featuredClass(image.crop)}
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
          const itemUnit = priceUnit(item.price_unit, t);
          const length = durationParts(item.duration);
          const extras = strings(item.inclusions).filter((line) => !sharedIncluded.includes(line));
          return (
            <article key={item.id} className="rounded-md border border-border p-5">
              <div className="flex flex-wrap justify-between gap-3">
                <h3 className="min-w-0 break-words font-serif text-xl">{item.name}</h3>
                <p className="break-words">
                  {moneyLabel(item.price)}
                  {itemUnit ? ` ${itemUnit}` : ""}
                </p>
              </div>
              {length ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  {length.count} {t(length.unit)}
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
          <ShareMenu compact title={artist.stage_name} path={`/app/artists/${artist.slug}`} />
          <WishlistHeart artistId={artist.id} name={artist.stage_name} />
          <ProfileMore artistId={artist.id} />
        </div>
      </div>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <header className="lg:col-start-1 lg:row-start-1">
          {artist.foundingSlot ? (
            <p className="mb-3 text-sm font-medium text-primary">
              {t("Founding Artist #")}
              {artist.foundingSlot}
            </p>
          ) : null}
          <h1 className="break-words font-serif text-5xl leading-none sm:text-6xl">{artist.stage_name}</h1>
          {service || neighborhood ? (
            <p className="mt-4 break-words text-sm text-[var(--encore-brass)]">
              {service}
              {service && neighborhood ? " · " : ""}
              {neighborhood}
              {artist.featured ? ` · ${t("Encore Elite")}` : ""}
            </p>
          ) : null}
          {starting ? (
            <p className="mt-4 break-words font-serif text-3xl leading-tight">
              {locale === "es" ? "Desde" : "From"} {moneyLabel(starting.price)}
              {unit ? <span className="ml-2 break-words font-sans text-base text-muted-foreground"> {unit}</span> : null}
            </p>
          ) : null}
        </header>
        <div className="lg:col-start-1 lg:row-start-3">
          {pictures.playable ? <PlaySample sample={pictures.playable} /> : null}
          <div className="relative -mx-5 sm:mx-0">
            <img
              src={images[photo]?.src}
              alt={`${artist.stage_name} gallery image ${photo + 1}`}
              className={featuredClass(images[photo]?.crop)}
            />
            {images.length > 1 && (
              <div className="absolute bottom-4 right-4 flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  aria-label={t("Previous photo")}
                  onClick={() => setPhoto((index) => (index + images.length - 1) % images.length)}
                >
                  <ChevronLeft />
                </Button>
                <Button
                  type="button"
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
        </div>
        <div className="lg:col-start-2 lg:row-start-1 lg:row-span-8 lg:self-start">
          <BookingCard artist={artist} ask={ask} />
        </div>
        <div className="lg:col-start-1 lg:row-start-2">
          {short ? <p className="max-w-2xl break-words text-lg leading-snug">{short}</p> : null}
          <div className="my-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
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
          {sharedIncluded.length ? (
            <p className="mt-3 max-w-2xl break-words text-sm leading-relaxed">
              <span className="font-medium">{t("Includes")}: </span>
              {sharedIncluded.join(", ")}
            </p>
          ) : null}
        </div>
        <div className="lg:col-start-1 lg:row-start-4">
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
        </div>
      </div>
      <AvailabilityJump
        label={preview ? "Preview request" : ask ? "Ask about availability" : "Request to book"}
      />
      {similar.length ? (
        <section className="mt-10 pb-8">
          <h2 className="mb-6 font-serif text-3xl">{t("A similar kind of magic.")}</h2>
          <ArtistGrid carousel artists={similar as CatalogArtist[]} />
        </section>
      ) : null}
    </>
  );
}

function featuredClass(crop: MediaCrop | undefined) {
  if (crop === "group") return "aspect-[4/3] max-h-[560px] w-full bg-[#141210] object-contain sm:rounded-md";
  if (crop === "mark") return "aspect-[4/3] max-h-[560px] w-full bg-secondary object-contain p-10 sm:rounded-md";
  return "aspect-[4/3] max-h-[560px] w-full object-cover object-[center_35%] sm:rounded-md";
}

function readPictures(media: CatalogArtist["media"]) {
  const images: { src: string; crop: MediaCrop }[] = [];
  let playable: { src: string; title: string } | null = null;
  if (!Array.isArray(media)) return { images, playable };
  for (const item of media) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const src = item["src"];
    if (typeof src !== "string" || !src) continue;
    const marked = item["playable"];
    const kind = marked === "audio" || marked === "video" ? marked : playableKind(src);
    if (kind) {
      if (!playable) {
        const title = item["title"];
        playable = { src, title: typeof title === "string" && title.trim() ? title : "Performance sample" };
      }
      continue;
    }
    const crop = item["crop"];
    images.push({
      src,
      crop: crop === "group" || crop === "mark" || crop === "face" ? crop : "face",
    });
  }
  return { images, playable };
}

function PlaySample({ sample }: { sample: { src: string; title: string } }) {
  const { t } = useLocale();
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const action = playing ? "Pause" : "Play";
  return (
    <div className="mb-4 flex items-center gap-3">
      <audio
        ref={audio}
        src={sample.src}
        preload="none"
        onEnded={() => setPlaying(false)}
        onPause={() => setPlaying(false)}
        onPlay={() => setPlaying(true)}
      />
      <Button
        type="button"
        variant="outline"
        className="h-11"
        aria-label={`${t(action)} ${sample.title}`}
        onClick={() => {
          const element = audio.current;
          if (!element) return;
          if (element.paused) void element.play();
          else element.pause();
        }}
      >
        {playing ? <Pause /> : <Play />}
        {t(action)}
      </Button>
      <p className="min-w-0 break-words text-sm">
        <span className="font-medium">{sample.title}</span>
      </p>
    </div>
  );
}

function ProfileMore({ artistId }: { artistId: string }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        root.current?.querySelector("button")?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <div ref={root} className="relative">
      <Button
        type="button"
        variant="outline"
        className="size-11 px-0 lg:h-9 lg:w-auto lg:px-4"
        aria-label={t("More")}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
      >
        <MoreHorizontal />
        <span className="max-lg:sr-only">{t("More")}</span>
      </Button>
      {open ? (
        <div role="menu" className="absolute right-0 z-30 mt-2 w-56 rounded-md border border-border bg-background p-2 shadow-sm">
          <FlagControl kind="media" targetId={artistId} label="Report profile" />
        </div>
      ) : null}
    </div>
  );
}

function AvailabilityJump({ label }: { label: string }) {
  const { t } = useLocale();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 1023px)");
    const observer = new IntersectionObserver(() => place(), { threshold: [0, 0.45, 1] });
    function place() {
      const form = document.getElementById("book");
      const action = form?.querySelector("[data-inquiry-action]");
      if (!form || !action || !narrow.matches) {
        setVisible(false);
        return;
      }
      const actionRect = action.getBoundingClientRect();
      const formRect = form.getBoundingClientRect();
      const actionInView = actionRect.top < window.innerHeight - 8 && actionRect.bottom > 8;
      const underButton = formRect.top < window.innerHeight - 72 && formRect.bottom > window.innerHeight - 150;
      setVisible(!actionInView && !underButton);
    }
    function watch() {
      observer.disconnect();
      const action = document.querySelector("#book [data-inquiry-action]");
      if (action) observer.observe(action);
      place();
    }
    watch();
    window.addEventListener("scroll", place, { passive: true });
    narrow.addEventListener("change", watch);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", place);
      narrow.removeEventListener("change", watch);
    };
  }, []);
  if (!visible) return null;
  return (
    <div className="fixed inset-x-0 bottom-[4.75rem] z-40 px-4 lg:hidden">
      <Button
        type="button"
        className="h-auto min-h-12 w-full whitespace-normal px-4 py-3 text-center"
        onClick={() => document.getElementById("book")?.scrollIntoView({ behavior: "smooth", block: "start" })}
      >
        {t(label)}
      </Button>
    </div>
  );
}
