import { createFileRoute } from "@tanstack/react-router";
import { NotificationCenter } from "@/components/app/notification-center";
import { accountQuery } from "@/lib/app/queries";
import { notificationsQuery } from "@/lib/app/phase-four.queries";
import { appHead } from "@/lib/app/schemas";
import { AppLoading, AppError, AppNotFound } from "@/components/app/states";
export const Route = createFileRoute("/_authenticated/app/_workspace/notifications")({
  staticData: { sitemap: false },
  head: () => appHead("Notifications", "Your Encore event updates and notification preferences."),
  loader: async ({ context }) => {
    const a = await context.queryClient.ensureQueryData(accountQuery());
    await context.queryClient.ensureQueryData(notificationsQuery(a.userId));
  },
  component: NotificationCenter,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
