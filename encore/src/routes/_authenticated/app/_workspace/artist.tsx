import { createFileRoute } from "@tanstack/react-router";
import { ArtistWorkspace } from "@/components/app/artist-workspace";
import { appHead } from "@/lib/app/schemas";
import { accountQuery, catalogQuery } from "@/lib/app/queries";
import { supabasePublicConfigured } from "@/lib/app/supabase-configured";
import { phaseQuery } from "@/components/app/phase-three-hooks";
import { AppLoading, AppError, AppNotFound } from "@/components/app/states";
export const Route = createFileRoute("/_authenticated/app/_workspace/artist")({
  staticData: { sitemap: false },
  head: () =>
    appHead(
      "Artist workspace",
      "Manage your Encore listing, availability, incoming requests and earnings.",
    ),
  loader: async ({ context }) => {
    if (!supabasePublicConfigured()) return null;
    const a = await context.queryClient.ensureQueryData(accountQuery());
    await Promise.all([
      context.queryClient.ensureQueryData(phaseQuery(a.userId)),
      context.queryClient.ensureQueryData(catalogQuery()),
    ]);
  },
  component: ArtistWorkspace,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
