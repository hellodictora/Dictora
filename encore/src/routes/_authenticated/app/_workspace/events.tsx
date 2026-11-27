import { createFileRoute } from "@tanstack/react-router";
import { accountQuery } from "@/lib/app/queries";
import { profitQuery } from "@/lib/app/profit.queries";
import { appHead } from "@/lib/app/schemas";
import { EventCart } from "@/components/app/event-cart";
import { AppError, AppLoading, AppNotFound } from "@/components/app/states";
export const Route = createFileRoute("/_authenticated/app/_workspace/events")({
  staticData: { sitemap: false },
  head: () =>
    appHead(
      "Events",
      "Build an Encore event with multiple artists, individual quotes and a combined timeline.",
    ),
  loader: async ({ context }) => {
    const account = await context.queryClient.ensureQueryData(accountQuery());
    return context.queryClient.ensureQueryData(profitQuery(account.userId));
  },
  component: EventCart,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
