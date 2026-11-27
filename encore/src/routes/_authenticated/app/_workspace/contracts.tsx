import { createFileRoute } from "@tanstack/react-router";
import { ContractWorkspace } from "@/components/app/contract-workspace";
import { appHead } from "@/lib/app/schemas";
import { accountQuery } from "@/lib/app/queries";
import { phaseQuery } from "@/components/app/phase-three-hooks";
import { AppLoading, AppError, AppNotFound } from "@/components/app/states";
export const Route = createFileRoute("/_authenticated/app/_workspace/contracts")({
  staticData: { sitemap: false },
  head: () =>
    appHead(
      "Assigned reviews",
      "Review your assigned Encore contracts and retain version history.",
    ),
  loader: async ({ context }) => {
    const a = await context.queryClient.ensureQueryData(accountQuery());
    return context.queryClient.ensureQueryData(phaseQuery(a.userId));
  },
  component: ContractWorkspace,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
