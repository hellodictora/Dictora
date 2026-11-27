import { useLocale } from "@/lib/app/locale";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Music, Disc3, ChefHat, Wine, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ArtistGrid, mediaSource, type CatalogArtist } from "./artist-grid";
import { SearchOmnibox } from "./search-omnibox";
import { JournalModule } from "./journal-public";
import weddingStage from "@/assets/encore-wedding-stage.jpg";
import { MobileCategoryTabs } from "./mobile-chrome";
export function EditorialHome({ catalog, name }: { catalog: CatalogArtist[]; name: string }) {
  const { t, locale } = useLocale();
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
      image: mediaSource(catalog.find((a) => a.slug === "brass")?.media || []),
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
      <section className="relative mb-7 min-h-80 overflow-hidden rounded-2xl bg-primary text-primary-foreground lg:-mx-5 lg:min-h-96 lg:rounded-none">
        <img
          src={weddingStage}
          fetchPriority="high"
          decoding="async"
          width={1600}
          height={912}
          alt={t("Illustrative New Orleans wedding reception with a live jazz band")}
          className="absolute inset-0 size-full object-cover"
        />
        <div className="encore-cover absolute inset-0" />
        <div className="relative max-w-2xl px-5 py-9 sm:px-10 sm:py-12">
          <p className="text-sm">
            {t("NEW ORLEANS, IN SEASON · HELLO,")} {name.toUpperCase()}
          </p>
          <h1 className="mt-5 font-serif text-4xl sm:text-5xl">Encore</h1>
          <p className="mt-4 max-w-sm text-xl leading-relaxed">
            {t("The talent that they will ask for again.")}
          </p>
          <Button asChild variant="secondary" className="mt-7 h-11">
            <Link to="/app/artists">
              {t("Find your artists")}
              <ArrowUpRight />
            </Link>
          </Button>
          <p className="mt-8 text-xs">{t("NEW ORLEANS · LIVE MUSIC & EXTRAORDINARY OCCASIONS")}</p>
        </div>
      </section>
      <SearchOmnibox />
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
      <nav
        aria-label={t("Artist categories")}
        className="encore-scroll-row my-10 hidden gap-3 overflow-x-auto border-y border-border py-5 lg:flex"
      >
        {[
          { key: "music", label: "Live music", icon: Music },
          { key: "dj", label: "DJs", icon: Disc3 },
          { key: "food", label: "Private chefs", icon: ChefHat },
          { key: "bar", label: "Mixologists", icon: Wine },
          { key: "cabaret", label: "Burlesque", icon: Sparkles },
        ].map(({ key, label, icon: Icon }) => (
          <Button asChild variant="outline" key={key} className="h-14 shrink-0">
            <Link to="/app/artists" search={{ category: key }}>
              <Icon />
              {t(label)}
            </Link>
          </Button>
        ))}
      </nav>
      <section className="mt-10 lg:mt-0">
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
          artists={catalog.filter((a) => ["marlo", "tasha", "velvet", "brass"].includes(a.slug))}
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
