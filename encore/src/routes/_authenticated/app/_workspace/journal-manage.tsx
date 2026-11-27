import { createFileRoute } from "@tanstack/react-router";
import { JournalWorkspace } from "@/components/app/journal-workspace";
import { accountQuery } from "@/lib/app/queries";
import { journalWorkspaceQuery } from "@/lib/app/phase-four.queries";
import { appHead } from "@/lib/app/schemas";
import { AppLoading, AppError, AppNotFound } from "@/components/app/states";
export const Route = createFileRoute("/_authenticated/app/_workspace/journal-manage")({
  staticData: { sitemap: false },
  head: () =>
    appHead("Journal editorial desk", "Draft, review and publish Encore Journal articles."),
  loader: async ({ context }) => {
    const a = await context.queryClient.ensureQueryData(accountQuery());
    await context.queryClient.ensureQueryData(journalWorkspaceQuery(a.userId));
  },
  component: JournalWorkspace,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
