import { useLocale, translate } from "@/lib/app/locale";
import { createFileRoute, ClientOnly, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { lazy, Suspense, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Map, LayoutGrid, SlidersHorizontal, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { appHead } from "@/lib/app/schemas";
import { ArtistGrid, type CatalogArtist } from "@/components/app/artist-grid";
import { Empty, AppError, AppLoading } from "@/components/app/states";
import { zodValidator } from "@tanstack/zod-adapter";
import { Button } from "@/components/ui/button";
import { categories } from "@/lib/app/marketplace";
import { browseQuery } from "@/lib/app/public-queries";
import {
  budgetIsOpen,
  directoryChips,
  directorySearchSchema,
  filterDirectory,
  guestCount,
  ratingIsOpen,
  rememberRoster,
  rememberedRosterScroll,
  type DirectorySearch,
} from "@/lib/app/artist-directory";
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";

const MapView = lazy(() => import("@/components/app/discovery-map"));
const TIERS = ["all", "Essential", "Signature", "Premier"];

export const Route = createFileRoute("/app/artists/")({
  staticData: { sitemap: true },
  validateSearch: zodValidator(directorySearchSchema),
  head: () =>
    appHead(
      "New Orleans artists",
      "Discover live music, DJs, private chefs and extraordinary event artists in New Orleans.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(browseQuery()),
  component: Artists,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: () => <Empty title="Artists not found" detail="Explore the Encore roster." />,
});

function Artists() {
  const { t, locale } = useLocale();
  const { data: market } = useSuspenseQuery(browseQuery());
  const data = market.artists as CatalogArtist[];
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const filtersButton = useRef<HTMLButtonElement>(null);
  const [desktopFilters, setDesktopFilters] = useState(false);
  const [mobileFilters, setMobileFilters] = useState(false);
  const [draft, setDraft] = useState<DirectorySearch>(search);
  const update = (value: Partial<DirectorySearch>) => {
    void navigate({ search: (old) => ({ ...old, ...value, page: value.page ?? 1 }) });
  };
  const select = useCallback(
    (slug: string) => {
      void navigate({ to: "/app/artists/$slug", params: { slug } });
    },
    [navigate],
  );
  const categoryName = (id: string) => (categories[id] ? t(categories[id]) : id);
  const chips = directoryChips(search, t, categoryName);
  const filtered = filterDirectory(data, market.availability, search);
  const draftCount = filterDirectory(data, market.availability, { ...draft, q: search.q }).length;
  const pages = Math.max(1, Math.ceil(filtered.length / 12));
  const page = Math.max(1, Math.min(pages, Math.floor(search.page)));
  const openMobileFilters = () => {
    setDraft(search);
    setMobileFilters(true);
  };
  const closeMobileFilters = (apply: boolean) => {
    if (apply) update({ ...draft, q: search.q, view: search.view, sort: search.sort, page: 1 });
    setMobileFilters(false);
  };
  const rosterKey = [
    search.q,
    search.where,
    search.date,
    search.guests,
    search.guestsSet,
    search.category,
    search.tier,
    search.rating,
    search.min,
    search.max,
    search.verified,
    search.founding,
    search.available,
    search.sort,
    search.view,
    search.page,
  ].join("|");
  useLayoutEffect(() => {
    const href = window.location.pathname + window.location.search;
    const y = rememberedRosterScroll(href) ?? 0;
    window.scrollTo(0, y);
    rememberRoster(href, y);
  }, [rosterKey]);
  useEffect(() => {
    const href = window.location.pathname + window.location.search;
    const y = rememberedRosterScroll(href);
    const frame =
      y == null
        ? 0
        : requestAnimationFrame(() => {
            window.scrollTo(0, y);
          });
    const onScroll = () => {
      rememberRoster(window.location.pathname + window.location.search, window.scrollY);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [rosterKey]);
  return (
    <>
      <p className="text-sm text-muted-foreground">{t("THE ENCORE ROSTER")}</p>
      <h1 className="mb-5 mt-2 font-serif text-4xl lg:mb-7">{t("Find your next encore.")}</h1>
      <div className="hidden gap-3 border-y border-border py-5 lg:grid lg:grid-cols-[minmax(14rem,1.6fr)_12.5rem_5.75rem_minmax(14rem,1.3fr)]">
        <EventFields value={search} onChange={update} />
      </div>
      <div className="my-4 flex flex-col gap-2 lg:my-6 lg:flex-row lg:flex-wrap lg:items-center">
        <p className="text-sm lg:mr-auto">
          {filtered.length} {t("artists")}{" "}
          <span className="text-muted-foreground">{t("· New Orleans")}</span>
        </p>
        <div className="flex w-full min-w-0 items-center gap-1 sm:gap-2 lg:w-auto">
          <Button
            ref={filtersButton}
            type="button"
            variant="outline"
            className="h-8 w-8 px-0 lg:hidden sm:h-9 sm:w-auto sm:px-4"
            aria-expanded={mobileFilters}
            aria-controls="directory-filter-sheet"
            aria-label={t("Filters")}
            onClick={openMobileFilters}
          >
            <SlidersHorizontal />
            <span className="sr-only sm:not-sr-only">{t("Filters")}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            className="hidden lg:inline-flex"
            aria-expanded={desktopFilters}
            aria-controls="directory-filters"
            onClick={() => setDesktopFilters((open) => !open)}
          >
            <SlidersHorizontal />
            {t("Filters")}
            {chips.length > 0 ? <span className="text-muted-foreground">{chips.length}</span> : null}
          </Button>
          <select
            aria-label={t("Sort artists")}
            className="h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-2 text-sm lg:max-w-48 lg:flex-none"
            value={search.sort}
            onChange={(event) => update({ sort: event.target.value })}
          >
            {[
              ["recommended", "Recommended"],
              ["price_low", "Price: low to high"],
              ["price_high", "Price: high to low"],
              ["name", "Name"],
            ].map(([key, label]) => (
              <option key={key} value={key}>
                {t(label)}
              </option>
            ))}
          </select>
          <div className="flex shrink-0 gap-1 sm:gap-2">
            <Button
              variant={search.view === "grid" ? "default" : "outline"}
              size="icon"
              title={t("Grid view")}
              aria-label={t("Grid view")}
              aria-pressed={search.view === "grid"}
              className="h-8 w-8 sm:h-9 sm:w-9"
              onClick={() => update({ view: "grid", page: search.page })}
            >
              <LayoutGrid />
            </Button>
            <Button
              variant={search.view === "map" ? "default" : "outline"}
              size="icon"
              title={t("Map view")}
              aria-label={t("Map view")}
              aria-pressed={search.view === "map"}
              className="h-8 w-8 sm:h-9 sm:w-9"
              onClick={() => update({ view: "map", page: search.page })}
            >
              <Map />
            </Button>
          </div>
        </div>
      </div>
      <div id="directory-filters" className="hidden lg:block">
        {desktopFilters && (
          <div className="mb-6 rounded-2xl border border-border p-4">
            <FilterFields value={search} onChange={update} locale={locale} withDate />
          </div>
        )}
      </div>
      {chips.length > 0 && (
        <div className="mb-6 hidden flex-wrap gap-2 lg:flex" aria-label={t("Active filters")}>
          {chips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-3 text-sm"
              aria-label={`${t("Remove filter")}: ${chip.label}`}
              onClick={() => update(chip.clear)}
            >
              {chip.label}
              <X className="size-3.5" />
            </button>
          ))}
        </div>
      )}
      <Sheet
        open={mobileFilters}
        onOpenChange={(open) => {
          if (open) openMobileFilters();
          else setMobileFilters(false);
        }}
      >
        <SheetContent
          id="directory-filter-sheet"
          side="bottom"
          className="encore-theme flex h-[min(92dvh,100%)] max-h-[92dvh] min-h-0 flex-col gap-0 overflow-hidden rounded-t-[22px] p-0 lg:hidden"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            filtersButton.current?.focus();
          }}
        >
          <SheetHeader className="px-5 pb-1 pt-4 text-left">
            <SheetTitle className="font-serif text-2xl font-normal">{t("Filters")}</SheetTitle>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <EventFields
                value={draft}
                onChange={(patch) => setDraft((current) => ({ ...current, ...patch }))}
              />
            </div>
            <div className="mt-4">
              <FilterFields
                value={draft}
                onChange={(patch) => setDraft((current) => ({ ...current, ...patch }))}
                locale={locale}
                withDate
              />
            </div>
          </div>
          <SheetFooter className="shrink-0 flex-row items-center justify-between gap-2 border-t border-border bg-background px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <Button type="button" variant="outline" className="shrink-0" onClick={() => closeMobileFilters(false)}>
              {t("Cancel")}
            </Button>
            <Button type="button" className="min-w-0 flex-1 px-3" onClick={() => closeMobileFilters(true)}>
              {t("Show results")} ({draftCount})
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
      {filtered.length ? (
        search.view === "map" ? (
          <ClientOnly fallback={<AppLoading />}>
            <Suspense fallback={<AppLoading />}>
              <MapView artists={filtered} onSelect={select} />
            </Suspense>
          </ClientOnly>
        ) : (
          <>
            <ArtistGrid artists={filtered.slice((page - 1) * 12, page * 12)} />
            <nav aria-label={t("Results pages")} className="mt-10 flex items-center justify-center gap-5">
              <Button
                variant="outline"
                size="icon"
                aria-label={t("Previous page")}
                disabled={page === 1}
                onClick={() => update({ page: page - 1 })}
              >
                <ChevronLeft />
              </Button>
              <span className="text-sm">
                {page} / {pages}
              </span>
              <Button
                variant="outline"
                size="icon"
                aria-label={t("Next page")}
                disabled={page === pages}
                onClick={() => update({ page: page + 1 })}
              >
                <ChevronRight />
              </Button>
            </nav>
          </>
        )
      ) : (
        <Empty
          title="No artists found"
          detail="Try another neighborhood, price or category. Date filters show published availability only."
        >
          {chips.map((chip) => (
            <Button key={chip.id} type="button" variant="outline" onClick={() => update(chip.clear)}>
              {chip.id === "q" ? t("Clear search") : `${t("Remove filter")}: ${chip.label}`}
            </Button>
          ))}
        </Empty>
      )}
    </>
  );
}

function EventFields({
  value,
  onChange,
}: {
  value: DirectorySearch;
  onChange: (patch: Partial<DirectorySearch>) => void;
}) {
  const { t } = useLocale();
  return (
    <>
      <label className="min-w-0 text-xs">
        {t("Where")}
        <Input
          aria-label={t("Where")}
          value={value.where}
          onChange={(event) => onChange({ where: event.target.value })}
          placeholder={t("New Orleans / neighborhood")}
        />
      </label>
      <label className="min-w-0 text-xs">
        {t("When")}
        <Input
          aria-label={t("When")}
          type="date"
          value={value.date}
          onChange={(event) => onChange({ date: event.target.value })}
        />
      </label>
      <label className="min-w-0 text-xs">
        {t("Guests")}
        <Input
          aria-label={t("Guests")}
          type="number"
          inputMode="numeric"
          min={1}
          max={10000}
          value={guestCount(value)}
          onChange={(event) =>
            onChange({ guests: Number(event.target.value) || 1, guestsSet: true })
          }
        />
      </label>
      <label className="min-w-0 text-xs">
        {t("Category")}
        <select
          aria-label={t("Category")}
          value={value.category}
          onChange={(event) => onChange({ category: event.target.value })}
          className="h-10 w-full rounded-md border border-input bg-background px-3"
        >
          <option value="all">{t("All artists")}</option>
          {Object.entries(categories).map(([key, name]) => (
            <option key={key} value={key}>
              {t(name)}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}

function FilterFields({
  value,
  onChange,
  locale,
  withDate,
}: {
  value: DirectorySearch;
  onChange: (patch: Partial<DirectorySearch>) => void;
  locale: "en" | "es";
  withDate: boolean;
}) {
  const { t } = useLocale();
  const availableDateId = useId();
  const tiers = TIERS.includes(value.tier) ? TIERS : [value.tier, ...TIERS];
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={value.verified}
          onChange={(event) => onChange({ verified: event.target.checked })}
        />
        {t("Verified")}
      </label>
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={value.founding}
          onChange={(event) => onChange({ founding: event.target.checked })}
        />
        {t("Founding Artists")}
      </label>
      <div className="text-sm">
        <label className="flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            checked={value.available}
            onChange={(event) => onChange({ available: event.target.checked })}
          />
          {t("Available on date")}
        </label>
        {withDate && value.available && (
          <label className="mt-2 block text-xs" htmlFor={availableDateId}>
            {t("When")}
            <Input
              id={availableDateId}
              aria-label={t("When")}
              type="date"
              value={value.date}
              onChange={(event) => onChange({ date: event.target.value })}
            />
          </label>
        )}
        {value.available && !value.date && (
          <p className="mt-2 text-sm text-muted-foreground">
            {t("Select a date to check published availability.")}
          </p>
        )}
      </div>
      <div className="text-xs sm:col-span-2 lg:col-span-1">
        {budgetIsOpen(value) ? <p className="mb-1 font-medium">{t("Any budget")}</p> : null}
        <div className="grid grid-cols-2 gap-2">
          <label>
            {budgetIsOpen(value) ? (
              <span className="sr-only">{t("Minimum price")}</span>
            ) : (
              t("Minimum price")
            )}
            <Input
              aria-label={t("Minimum price")}
              type="number"
              min={0}
              max={1000000}
              value={value.min}
              onChange={(event) => onChange({ min: Number(event.target.value) })}
            />
          </label>
          <label>
            {budgetIsOpen(value) ? (
              <span className="sr-only">{t("Maximum price")}</span>
            ) : (
              t("Maximum price")
            )}
            <Input
              aria-label={t("Maximum price")}
              type="number"
              min={0}
              max={1000000}
              value={value.max}
              onChange={(event) => onChange({ max: Number(event.target.value) })}
            />
          </label>
        </div>
      </div>
      <label className="text-xs">
        {ratingIsOpen(value) ? t("Any rating") : t("Minimum rating")}
        <Input
          aria-label={t("Minimum rating")}
          type="number"
          min={0}
          max={5}
          step={0.1}
          value={value.rating}
          onChange={(event) => onChange({ rating: Number(event.target.value) })}
        />
      </label>
      <label className="text-xs">
        {t("Tier")}
        <select
          aria-label={t("Tier")}
          className="h-10 w-full rounded-md border border-input bg-background px-2"
          value={value.tier}
          onChange={(event) => onChange({ tier: event.target.value })}
        >
          {tiers.map((tier) => (
            <option key={tier} value={tier}>
              {tier === "all" ? translate(locale, "All tiers") : tier}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
