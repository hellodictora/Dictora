import { createFileRoute } from "@tanstack/react-router";
import { IntegrationWorkspace } from "@/components/app/integration-workspace";
import { appHead } from "@/lib/app/schemas";
import { AppError, AppLoading } from "@/components/app/states";
import { accountQuery } from "@/lib/app/queries";
import { integrationWorkspaceQuery } from "@/lib/app/integrations.queries";
export const Route = createFileRoute("/_authenticated/app/_workspace/connections")({
  staticData: { sitemap: false },
  head: () =>
    appHead(
      "Connections & privacy",
      "Manage Encore connection readiness, language and optional consent preferences.",
    ),
  loader: async ({ context }) => {
    const account = await context.queryClient.ensureQueryData(accountQuery());
    return context.queryClient.ensureQueryData(integrationWorkspaceQuery(account.userId));
  },
  component: IntegrationWorkspace,
  pendingComponent: AppLoading,
  errorComponent: AppError,
});
