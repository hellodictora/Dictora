import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQuery } from "@/lib/app/queries";
import { appHead } from "@/lib/app/schemas";
import { useMarket } from "@/components/app/market-hooks";
import { ArtistGrid } from "@/components/app/artist-grid";
import { AppError, AppLoading, Empty } from "@/components/app/states";
export const Route = createFileRoute("/_authenticated/app/_workspace/wishlists")({
  staticData: { sitemap: false },
  head: () => appHead("Wishlists", "Your saved Encore artists, organized for every occasion."),
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery()),
  component: Wishlists,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: () => (
    <Empty title="Wishlist not found" detail="Save artists to a new list." />
  ),
});
function Wishlists() {
  const { data } = useMarket();
  const { data: catalog } = useSuspenseQuery(catalogQuery());
  return (
    <>
      <h1 className="font-serif text-4xl">Your wishlists</h1>
      {data.wishlists.length ? (
        data.wishlists.map((w) => {
          const artists = catalog.filter((a) =>
            data.items.some((i) => i.wishlist_id === w.id && i.artist_id === a.id),
          );
          return (
            <section key={w.id} className="mt-10">
              <h2 className="mb-6 font-serif text-3xl">{w.name}</h2>
              {artists.length ? (
                <ArtistGrid artists={artists} />
              ) : (
                <Empty
                  title="Room for something extraordinary"
                  detail="Heart an artist to add them to this list."
                />
              )}
            </section>
          );
        })
      ) : (
        <Empty
          title="Keep your favorites close"
          detail="Heart an artist to create your first named wishlist."
        />
      )}
    </>
  );
}
