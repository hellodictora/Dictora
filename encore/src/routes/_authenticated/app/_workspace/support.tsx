import { createFileRoute } from "@tanstack/react-router";
import { accountQuery } from "@/lib/app/queries";
import { operationsQuery } from "@/lib/app/operations.queries";
import { OperationsWorkspace } from "@/components/app/operations-workspace";
import { appHead } from "@/lib/app/schemas";
import { AppLoading, AppError, AppNotFound } from "@/components/app/states";
export const Route = createFileRoute("/_authenticated/app/_workspace/support")({
  staticData: { sitemap: false },
  head: () =>
    appHead(
      "Event support",
      "Encore event-day timeline, private support tickets, safety and operations.",
    ),
  loader: async ({ context }) => {
    const account = await context.queryClient.ensureQueryData(accountQuery());
    await context.queryClient.ensureQueryData(operationsQuery(account.userId));
  },
  component: OperationsWorkspace,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
