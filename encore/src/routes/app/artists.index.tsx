import { useLocale, translate } from "@/lib/app/locale";
import { availableOnDate, policyEstimate } from "@/lib/app/pricing";
import { createFileRoute, ClientOnly, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { lazy, Suspense, useCallback } from "react";
import {
  Search,
  Map,
  LayoutGrid,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { catalogQuery } from "@/lib/app/queries";
import { appHead } from "@/lib/app/schemas";
import { ArtistGrid } from "@/components/app/artist-grid";
import { Empty, AppError, AppLoading } from "@/components/app/states";
import { z } from "zod";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { Button } from "@/components/ui/button";
import { categories } from "@/lib/app/marketplace";
import { browseQuery } from "@/lib/app/public-queries";
const MapView = lazy(() => import("@/components/app/discovery-map"));
const schema = z.object({
  q: fallback(z.string(), "").default(""),
  where: fallback(z.string(), "").default(""),
  date: fallback(z.string(), "").default(""),
  guests: fallback(z.number(), 1).default(1),
  category: fallback(z.string(), "all").default("all"),
  tier: fallback(z.string(), "all").default("all"),
  rating: fallback(z.number(), 0).default(0),
  min: fallback(z.number(), 0).default(0),
  max: fallback(z.number(), 1000000).default(1000000),
  verified: fallback(z.boolean(), false).default(false),
  founding: fallback(z.boolean(), false).default(false),
  available: fallback(z.boolean(), false).default(false),
  sort: fallback(z.string(), "recommended").default("recommended"),
  view: fallback(z.string(), "grid").default("grid"),
  page: fallback(z.number(), 1).default(1),
});
export const Route = createFileRoute("/app/artists/")({
  staticData: { sitemap: true },
  validateSearch: zodValidator(schema),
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
  const data = market.artists;
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const update = (value: Partial<z.infer<typeof schema>>) => {
    void navigate({ search: (old) => ({ ...old, ...value, page: value.page ?? 1 }) });
  };
  const select = useCallback(
    (slug: string) => {
      void navigate({ to: "/app/artists/$slug", params: { slug } });
    },
    [navigate],
  );
  const guests = Math.max(1, Math.min(10000, search.guests));
  const price = (a: (typeof data)[number]) =>
    a.packages.length
      ? Math.min(...a.packages.map((p) => p.price * (p.price_unit === "guest" ? guests : 1)))
      : Infinity;
  const filtered = data
    .filter((a) => {
      const quote = price(a);
      const slots = market.availability.filter((v) => v.artist_id === a.id);
      return (
        (search.category === "all" || a.category === search.category) &&
        (search.tier === "all" || a.tier === search.tier) &&
        (!search.verified || a.verified) &&
        (!search.founding || Boolean(a.foundingSlot)) &&
        a.rating >= search.rating &&
        quote >= search.min &&
        quote <= search.max &&
        `${a.stage_name} ${a.bio} ${a.headline}`.toLowerCase().includes(search.q.toLowerCase()) &&
        (!search.where ||
          search.where.toLowerCase() === "new orleans" ||
          a.neighborhood.toLowerCase().includes(search.where.toLowerCase())) &&
        (!search.available || (Boolean(search.date) && availableOnDate(slots, search.date)))
      );
    })
    .sort((a, b) =>
      search.sort === "price_low"
        ? price(a) - price(b)
        : search.sort === "price_high"
          ? price(b) - price(a)
          : search.sort === "name"
            ? a.stage_name.localeCompare(b.stage_name)
            : Number(b.featured) - Number(a.featured) || b.rating - a.rating,
    );
  const pages = Math.max(1, Math.ceil(filtered.length / 12));
  const page = Math.max(1, Math.min(pages, Math.floor(search.page)));
  return (
    <>
      <p className="text-sm text-muted-foreground">{t("THE ENCORE ROSTER")}</p>
      <h1 className="mb-7 mt-2 font-serif text-4xl">{t("Find your next encore.")}</h1>
      <div className="grid gap-3 border-y border-border py-5 sm:grid-cols-2 lg:grid-cols-5">
        <label className="text-xs">
          {t("Where")}
          <Input
            aria-label={t("Where")}
            value={search.where}
            onChange={(e) => update({ where: e.target.value })}
            placeholder={t("New Orleans / neighborhood")}
          />
        </label>
        <label className="text-xs">
          {t("When")}
          <Input
            aria-label={t("When")}
            type="date"
            value={search.date}
            onChange={(e) => update({ date: e.target.value })}
          />
        </label>
        <label className="text-xs">
          {t("Guests")}
          <Input
            aria-label={t("Guests")}
            type="number"
            min={1}
            max={10000}
            value={guests}
            onChange={(e) => update({ guests: Number(e.target.value) || 1 })}
          />
        </label>
        <label className="text-xs">
          {t("Category")}
          <select
            aria-label={t("Category")}
            value={search.category}
            onChange={(e) => update({ category: e.target.value })}
            className="h-10 w-full rounded-md border border-input bg-background px-3"
          >
            <option value="all">{t("All artists")}</option>
            {Object.entries(categories).map(([k, v]) => (
              <option key={k} value={k}>
                {t(v)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs">
          {t("Artist or style")}
          <div className="relative">
            <Search className="absolute left-3 top-3 size-4" />
            <Input
              aria-label={t("Artist or style")}
              className="pl-9"
              value={search.q}
              onChange={(e) => update({ q: e.target.value })}
              placeholder={t("Jazz, brass, soul…")}
            />
          </div>
        </label>
      </div>
      <details className="border-b border-border py-4">
        <summary className="flex cursor-pointer items-center gap-2 text-sm">
          <SlidersHorizontal className="size-4" />
          {t("Filters")}
        </summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {[
            ["Minimum price", "min"],
            ["Maximum price", "max"],
            ["Minimum rating", "rating"],
          ].map(([label, key]) => (
            <label className="text-xs" key={key}>
              {t(label)}
              <Input
                aria-label={t(label)}
                type="number"
                min={0}
                max={key === "rating" ? 5 : 1000000}
                step={key === "rating" ? 0.1 : 1}
                value={search[key as "min" | "max" | "rating"]}
                onChange={(e) => update({ [String(key)]: Number(e.target.value) })}
              />
            </label>
          ))}
          <label className="text-xs">
            {t("Tier")}
            <select
              aria-label={t("Tier")}
              className="h-10 w-full rounded-md border border-input bg-background px-2"
              value={search.tier}
              onChange={(e) => update({ tier: e.target.value })}
            >
              {["all", "Essential", "Signature", "Premier"].map((t) => (
                <option key={t} value={t}>
                  {t === "all" ? translate(locale, "All tiers") : t}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={search.verified}
              onChange={(e) => update({ verified: e.target.checked })}
            />
            {t("Verified")}
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={search.founding}
              onChange={(e) => update({ founding: e.target.checked })}
            />
            {t("Founding Artists")}
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={search.available}
              onChange={(e) => update({ available: e.target.checked })}
            />
            {t("Available on date")}
          </label>
        </div>
        {search.available && !search.date && (
          <p className="mt-3 text-sm text-muted-foreground">
            {t("Select a date to check published availability.")}
          </p>
        )}
      </details>
      <div className="my-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          {filtered.length} {t("artists")}{" "}
          <span className="text-muted-foreground">{t("· New Orleans")}</span>
        </p>
        <div className="flex gap-2">
          <select
            aria-label={t("Sort artists")}
            className="rounded-md border border-input bg-background px-2 text-sm"
            value={search.sort}
            onChange={(e) => update({ sort: e.target.value })}
          >
            {[
              ["recommended", "Recommended"],
              ["price_low", "Price: low to high"],
              ["price_high", "Price: high to low"],
              ["name", "Name"],
            ].map(([k, v]) => (
              <option key={k} value={k}>
                {t(v)}
              </option>
            ))}
          </select>
          <Button
            variant={search.view === "grid" ? "default" : "outline"}
            size="icon"
            title={t("Grid view")}
            aria-label={t("Grid view")}
            onClick={() => update({ view: "grid" })}
          >
            <LayoutGrid />
          </Button>
          <Button
            variant={search.view === "map" ? "default" : "outline"}
            size="icon"
            title={t("Map view")}
            aria-label={t("Map view")}
            onClick={() => update({ view: "map" })}
          >
            <Map />
          </Button>
        </div>
      </div>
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
            <nav
              aria-label={t("Results pages")}
              className="mt-10 flex items-center justify-center gap-5"
            >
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
          title={t("No artists found")}
          detail="Try another neighborhood, price or category. Date filters show published availability only."
        />
      )}
    </>
  );
}
