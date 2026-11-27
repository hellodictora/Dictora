import { createFileRoute } from "@tanstack/react-router";
import { PaymentsWorkspace } from "@/components/app/payments-workspace";
import { paymentsQuery } from "@/lib/app/payments.queries";
import { accountQuery } from "@/lib/app/queries";
import { appHead } from "@/lib/app/schemas";
import { AppLoading, AppError, AppNotFound } from "@/components/app/states";
export const Route = createFileRoute("/_authenticated/app/_workspace/payments")({
  staticData: { sitemap: false },
  head: () =>
    appHead(
      "Payments and wallet",
      "Encore payment methods, private wallet, artist payouts and corporate invoices awaiting activation.",
    ),
  loader: async ({ context }) => {
    const account = await context.queryClient.ensureQueryData(accountQuery());
    return context.queryClient.ensureQueryData(paymentsQuery(account.userId));
  },
  component: PaymentsWorkspace,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
