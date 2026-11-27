import { createFileRoute } from "@tanstack/react-router";
import { OpsWorkspace } from "@/components/app/ops-workspace";
import { appHead } from "@/lib/app/schemas";
import { accountQuery } from "@/lib/app/queries";
import { phaseQuery, phaseOpsQuery } from "@/components/app/phase-three-hooks";
import { AppLoading, AppError, AppNotFound } from "@/components/app/states";
export const Route = createFileRoute("/_authenticated/app/_workspace/ops")({
  staticData: { sitemap: false },
  head: () =>
    appHead(
      "Operations",
      "Encore verification, marketplace oversight, contracts and pricing policy.",
    ),
  loader: async ({ context }) => {
    const a = await context.queryClient.ensureQueryData(accountQuery());
    await Promise.all([
      context.queryClient.ensureQueryData(phaseQuery(a.userId)),
      context.queryClient.ensureQueryData(phaseOpsQuery(a.userId)),
    ]);
  },
  component: OpsWorkspace,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
