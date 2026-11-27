import { createFileRoute } from "@tanstack/react-router";
import { PublicShell } from "@/components/app/public-shell";
import { browseQuery } from "@/lib/app/public-queries";
import { AppLoading, AppError, AppNotFound } from "@/components/app/states";
export const Route = createFileRoute("/app")({
  staticData: { sitemap: false },
  loader: ({ context }) => context.queryClient.ensureQueryData(browseQuery()),
  component: PublicShell,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
