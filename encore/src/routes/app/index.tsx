import { useLocale } from "@/lib/app/locale";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { accountQuery, activityQuery, catalogQuery } from "@/lib/app/queries";
import { appHead } from "@/lib/app/schemas";
import { useAppRole } from "@/components/app/shell";
import { ArtistGrid } from "@/components/app/artist-grid";
import { Empty, AppError, AppLoading, AppNotFound } from "@/components/app/states";
import { OpsConsole } from "@/components/app/ops-console";
import { Button } from "@/components/ui/button";
import { EditorialHome } from "@/components/app/editorial-home";
import { BookingWorkspace } from "@/components/app/booking-workspace";
import { usePublicBrowse } from "@/components/app/browse-context";
import { browseQuery } from "@/lib/app/public-queries";
import { ArtistWorkspace } from "@/components/app/artist-workspace";
import { OpsWorkspace } from "@/components/app/ops-workspace";
import { ContractWorkspace } from "@/components/app/contract-workspace";
export const Route = createFileRoute("/app/")({
  staticData: { sitemap: true },
  head: () => appHead("Your Encore", "Your event, artist and operations activity in Encore."),
  loader: ({ context }) => context.queryClient.ensureQueryData(browseQuery()),
  component: Home,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
function Home() {
  return usePublicBrowse() ? <PublicHome /> : <PrivateHome />;
}
function PublicHome() {
  const { data } = useSuspenseQuery(browseQuery());
  return <EditorialHome catalog={data.artists} name="there" />;
}
function PrivateHome() {
  const { t, locale } = useLocale();
  const { role } = useAppRole();
  const { data: account } = useSuspenseQuery(accountQuery());
  const { data: activity } = useSuspenseQuery(activityQuery());
  const { data: catalog } = useSuspenseQuery(catalogQuery());
  if (role === "ops") return <OpsWorkspace />;
  if (role === "artist") return <ArtistWorkspace />;
  if (role === "attorney") return <ContractWorkspace />;
  const name = account.profile?.display_name.split(" ")[0] || "there";
  return (
    <>
      {role === "client" ? (
        <>
          <EditorialHome catalog={catalog} name={name} />
          <section className="mt-12">
            <h2 className="mb-5 font-serif text-3xl">{t("Your upcoming events")}</h2>
            {activity.bookings.length ? (
              <p>
                {activity.bookings.length} {t("bookings in your account.")}
              </p>
            ) : (
              <Empty
                title={t("Your next occasion awaits")}
                detail="Your booking requests and confirmed events will appear here."
              />
            )}
          </section>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {role === "artist" ? "ARTIST DASHBOARD" : "CONTRACT REVIEW"}
          </p>
          <h1 className="mt-3 font-serif text-4xl">
            {t("Welcome,")} {name}.
          </h1>
          <p className="mt-4 text-muted-foreground">
            {role === "artist"
              ? account.artist?.stage_name || "Your artist account is ready."
              : "Your assigned attorney reviews."}
          </p>
          <div className="my-8 grid grid-cols-2 gap-5 border-y border-border py-7 sm:grid-cols-4">
            {(role === "artist"
              ? [
                  ["Bookings", activity.bookings.length],
                  ["Open gigs", activity.gigs.filter((g) => g.status === "open").length],
                  ["Bids", activity.bids.length],
                  ["Messages", activity.threads.length],
                ]
              : [
                  [
                    "Assigned reviews",
                    activity.contracts.filter((c) => c.attorney_id === account.userId).length,
                  ],
                  ["Messages", activity.threads.length],
                ]
            ).map(([label, count]) => (
              <div key={label}>
                <p className="font-serif text-3xl">{count}</p>
                <p className="mt-2 text-sm text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>
          {role === "artist" && <BookingWorkspace />}
          <Empty
            title={role === "artist" ? "Your artist workspace" : "No assigned reviews yet"}
            detail={
              role === "artist"
                ? "New gigs, bids and bookings will appear here. Your catalog listing is linked by Encore ops, never automatically claimed."
                : "Contracts assigned to your account will appear here for review."
            }
          />
        </>
      )}
    </>
  );
}
