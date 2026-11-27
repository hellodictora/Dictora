import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/shell";
import { AppLoading, AppError, AppNotFound } from "@/components/app/states";
import { accountQuery } from "@/lib/app/queries";
import { marketQuery } from "@/lib/app/marketplace.queries";
export const Route = createFileRoute("/_authenticated/app/_workspace")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ name: "robots", content: "noindex" }] }),
  loader: async ({ context }) => {
    const account = await context.queryClient.ensureQueryData(accountQuery());
    await context.queryClient.ensureQueryData(marketQuery(account.userId));
    return account;
  },
  component: AppShell,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
