import { createFileRoute } from "@tanstack/react-router";
import { accountQuery } from "@/lib/app/queries";
import { profitQuery } from "@/lib/app/profit.queries";
import { appHead } from "@/lib/app/schemas";
import { ProfitWorkspace } from "@/components/app/profit-workspace";
import { AppError, AppLoading, AppNotFound } from "@/components/app/states";
export const Route = createFileRoute("/_authenticated/app/_workspace/profit")({
  staticData: { sitemap: false },
  head: () =>
    appHead(
      "Plans and partners",
      "Encore membership perks, company events and operations pricing and partner tools.",
    ),
  loader: async ({ context }) => {
    const account = await context.queryClient.ensureQueryData(accountQuery());
    return context.queryClient.ensureQueryData(profitQuery(account.userId));
  },
  component: ProfitWorkspace,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
