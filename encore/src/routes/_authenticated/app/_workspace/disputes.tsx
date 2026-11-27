import { createFileRoute } from "@tanstack/react-router";
import { DisputeWorkspace } from "@/components/app/dispute-workspace";
import { appHead } from "@/lib/app/schemas";
import { accountQuery } from "@/lib/app/queries";
import { phaseQuery } from "@/components/app/phase-three-hooks";
import { AppLoading, AppError, AppNotFound } from "@/components/app/states";
export const Route = createFileRoute("/_authenticated/app/_workspace/disputes")({
  staticData: { sitemap: false },
  head: () =>
    appHead("Disputes", "Resolve event disputes and submit private evidence through Encore."),
  loader: async ({ context }) => {
    const a = await context.queryClient.ensureQueryData(accountQuery());
    return context.queryClient.ensureQueryData(phaseQuery(a.userId));
  },
  component: DisputeWorkspace,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
