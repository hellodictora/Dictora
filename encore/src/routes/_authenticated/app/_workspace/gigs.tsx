import { createFileRoute } from "@tanstack/react-router";
import { activityQuery } from "@/lib/app/queries";
import { appHead } from "@/lib/app/schemas";
import { GigWorkspace } from "@/components/app/gig-workspace";
import { AppError, AppLoading } from "@/components/app/states";
export const Route = createFileRoute("/_authenticated/app/_workspace/gigs")({
  staticData: { sitemap: false },
  head: () =>
    appHead("Gigs", "Post event briefs, compare artist bids and find your event’s perfect match."),
  loader: ({ context }) => context.queryClient.ensureQueryData(activityQuery()),
  component: GigWorkspace,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: () => <p>Gig not found.</p>,
});
