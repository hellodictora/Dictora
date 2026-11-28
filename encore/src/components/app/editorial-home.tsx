import { useLocale } from "@/lib/app/locale";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ArtistGrid, mediaSource, type CatalogArtist } from "./artist-grid";
import { SearchOmnibox } from "./search-omnibox";
import { JournalModule } from "./journal-public";
import weddingStage from "@/assets/encore-wedding-stage.jpg";
import { EncoreSparkle } from "./brand";
import { MobileCategoryTabs } from "./mobile-chrome";
export function EditorialHome({ catalog, name }: { catalog: CatalogArtist[]; name: string }) {
  const { t } = useLocale();
  const collections = [
    {
      slug: "wedding",
      title: "Everything for your wedding",
      caption: "From the first toast to the last dance",
      category: "all",
      image: weddingStage,
    },
    {
      slug: "second-line",
      title: "Second-line ready",
      caption: "Brass, rhythm, and a little New Orleans magic",
      category: "music",
      image: mediaSource(catalog.find((a) => a.category === "music")?.media || []),
    },
    {
      slug: "late-night-djs",
      title: "Late-night DJs",
      caption: "One more song. Then another.",
      category: "dj",
      image: mediaSource(catalog.find((a) => a.category === "dj")?.media || []),
    },
    {
      slug: "private-chefs",
      title: "Private chefs",
      caption: "An occasion worth gathering around",
      category: "food",
      image: mediaSource(catalog.find((a) => a.category === "food")?.media || []),
    },
  ];
  return (
    <>
      <MobileCategoryTabs />
      <section className="relative mb-7 min-h-80 overflow-hidden rounded-[22px] bg-primary text-primary-foreground lg:min-h-[28rem]">
        <img
          src="/encore/assets/photos/tasha.jpg"
          fetchPriority="high"
          decoding="async"
          width={1200}
          height={900}
          alt={t("Tasha Monroe, jazz vocalist")}
          className="absolute inset-0 size-full object-cover object-[center_18%]"
        />
        <div className="encore-cover absolute inset-0" />
        <div className="relative max-w-2xl px-5 py-9 sm:px-10 sm:py-12">
          <EncoreSparkle className="size-6" />
          <p className="mt-3 text-[11px] font-medium tracking-[0.16em]">
            {t("NEW ORLEANS, IN SEASON · HELLO,")} {name.toUpperCase()}
          </p>
          <h1 className="encore-wordmark mt-4 text-4xl text-primary-foreground sm:text-6xl">ENCORE</h1>
          <p className="mt-4 max-w-sm font-serif text-2xl leading-snug">
            {t("The talent that they will ask for again.")}
          </p>
          <p className="mt-3 text-[11px] font-medium tracking-[0.22em] text-[var(--encore-brass-light)]">
            TALENT WORTH REPEATING
          </p>
          <Button
            asChild
            className="mt-7 h-11 rounded-full bg-[var(--encore-brass)] px-5 text-primary-foreground hover:bg-[var(--encore-brass)]/90"
          >
            <Link to="/app/artists">
              {t("Find your artists")}
              <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </section>
      <div className="hidden lg:block">
        <SearchOmnibox />
      </div>
      <section className="mt-10">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <p className="text-xs text-muted-foreground">
              {t("AUTUMN GATHERINGS & THE CELEBRATIONS AHEAD")}
            </p>
            <h2 className="mt-2 font-serif text-2xl sm:text-3xl">
              {t("A city that knows how to celebrate.")}
            </h2>
          </div>
        </div>
        <div className="encore-scroll-row -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 lg:grid-cols-4">
          {collections.map((c) => (
            <Link
              key={t(c.title)}
              to="/app/collections/$slug"
              params={{ slug: c.slug }}
              className="group w-[78%] shrink-0 snap-start sm:w-auto"
            >
              <img
                src={c.image}
                width={800}
                height={600}
                loading="lazy"
                decoding="async"
                alt={t(c.title)}
                className="aspect-[4/3] w-full rounded-2xl object-cover transition-opacity group-hover:opacity-90 sm:rounded-md"
              />
              <h3 className="mt-4 font-serif text-xl">{t(c.title)}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{t(c.caption)}</p>
            </Link>
          ))}
        </div>
      </section>
      <section className="mt-10">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-serif text-2xl sm:text-3xl">
            {t("Local favorites. Unforgettable nights.")}
          </h2>
          <Button asChild variant="link">
            <Link to="/app/artists">
              {t("Explore all")}
              <ArrowUpRight />
            </Link>
          </Button>
        </div>
        <ArtistGrid
          carousel
          artists={catalog.filter((a) => a.featured).slice(0, 8)}
        />
      </section>
      <JournalModule />
      <section className="mt-10 border-t border-border pt-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-2xl sm:text-3xl">{t("Founding Artists")}</h2>
          <Button asChild variant="link">
            <Link to="/app/artists" search={{ founding: true }}>
              {t("Meet the founding roster")} <ArrowUpRight />
            </Link>
          </Button>
        </div>
        {catalog.some((a) => a.foundingSlot) ? (
          <ArtistGrid carousel artists={catalog.filter((a) => a.foundingSlot).slice(0, 4)} />
        ) : (
          <p className="text-muted-foreground">
            {t("The first chapter is taking shape. Founding artists appear here after approval.")}
          </p>
        )}
        <Button asChild variant="outline" className="mt-5">
          <Link to="/founding-artists">{t("Become a Founding Artist")}</Link>
        </Button>
      </section>
    </>
  );
}
