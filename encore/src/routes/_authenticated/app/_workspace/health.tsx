import { createFileRoute } from "@tanstack/react-router";
import { OpsHealth } from "@/components/app/ops-health";
import { appHead } from "@/lib/app/schemas";
import { accountQuery } from "@/lib/app/queries";
import { healthQuery } from "@/lib/app/hardening.queries";
import { AppLoading, AppError, AppNotFound } from "@/components/app/states";
export const Route = createFileRoute("/_authenticated/app/_workspace/health")({
  staticData: { sitemap: false },
  head: () =>
    appHead(
      "Health monitoring",
      "Encore operations errors, AI failures, rate limits and attorney draft job status.",
    ),
  loader: async ({ context }) => {
    const a = await context.queryClient.ensureQueryData(accountQuery());
    await context.queryClient.ensureQueryData(healthQuery(a.userId));
  },
  component: OpsHealth,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
