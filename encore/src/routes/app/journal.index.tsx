import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { journalQuery } from "@/lib/app/phase-four.queries";
import { appHead } from "@/lib/app/schemas";
import { JournalCards } from "@/components/app/journal-public";
import { AppLoading, AppError, AppNotFound } from "@/components/app/states";
import journalShare from "@/assets/encore-journal-share.jpg";
export const Route = createFileRoute("/app/journal/")({
  staticData: { sitemap: true },
  head: () => ({
    ...appHead(
      "Encore Journal",
      "Reviewed neighborhood guides, event planning and artist stories from Encore.",
    ),
    links: [{ rel: "canonical", href: "https://zipseed-project-maker.lovable.app/app/journal" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(journalQuery()),
  component: Journal,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
function Journal() {
  const { data } = useSuspenseQuery(journalQuery());
  return (
    <>
      <h1 className="font-serif text-4xl">Encore Journal</h1>
      <p className="mt-4 text-muted-foreground">
        Neighborhoods, occasions and the artists who bring them to life.
      </p>
      <img
        src={journalShare}
        width={1200}
        height={630}
        fetchPriority="high"
        alt="Illustrative Encore Journal cover with jazz musicians"
        className="mt-7 max-h-80 w-full object-cover"
      />
      <section className="mt-10">
        {data.length ? (
          <JournalCards articles={data} />
        ) : (
          <p className="border-t border-border py-10 text-muted-foreground">
            The first stories are still on the editorial desk.
          </p>
        )}
      </section>
    </>
  );
}
