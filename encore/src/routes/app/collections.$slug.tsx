import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { browseQuery } from "@/lib/app/public-queries";
import { appHead } from "@/lib/app/schemas";
import { ArtistGrid } from "@/components/app/artist-grid";
import { AppLoading, AppError, AppNotFound } from "@/components/app/states";
const collections: Record<string, { title: string; category: string }> = {
  wedding: { title: "Everything for your wedding", category: "all" },
  "second-line": { title: "Second-line ready", category: "music" },
  "late-night-djs": { title: "Late-night DJs", category: "dj" },
  "private-chefs": { title: "Private chefs", category: "food" },
};
export const Route = createFileRoute("/app/collections/$slug")({
  staticData: { sitemap: true },
  loader: ({ context }) => context.queryClient.ensureQueryData(browseQuery()),
  head: ({ params }) =>
    appHead(
      collections[params.slug]?.title || "Encore collections",
      "Discover a curated New Orleans artist collection for your next occasion.",
    ),
  component: Collection,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
function Collection() {
  const { slug } = Route.useParams();
  const c = collections[slug];
  const { data } = useSuspenseQuery(browseQuery());
  if (!c) return <p>Collection unavailable.</p>;
  return (
    <>
      <Link to="/app">← Encore</Link>
      <h1 className="my-7 font-serif text-4xl">{c.title}</h1>
      <ArtistGrid
        artists={data.artists.filter((a) => c.category === "all" || a.category === c.category)}
      />
    </>
  );
}
