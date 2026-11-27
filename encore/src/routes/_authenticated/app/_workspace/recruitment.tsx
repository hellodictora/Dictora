import { createFileRoute } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";
import { accountQuery } from "@/lib/app/queries";
import { recruitmentQuery } from "@/lib/app/founding.queries";
import { RecruitmentWorkspace } from "@/components/app/recruitment";
import { appHead } from "@/lib/app/schemas";
import { AppError, AppLoading, AppNotFound } from "@/components/app/states";
export const Route = createFileRoute("/_authenticated/app/_workspace/recruitment")({
  staticData: { sitemap: false },
  validateSearch: zodValidator(z.object({ invite: z.string().max(24).optional() })),
  head: () =>
    appHead(
      "Founding Artist recruitment",
      "Applications, invitations and Encore’s first 100 artist approvals.",
    ),
  loader: async ({ context }) => {
    const a = await context.queryClient.ensureQueryData(accountQuery());
    return context.queryClient.ensureQueryData(recruitmentQuery(a.userId));
  },
  component: Recruitment,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
function Recruitment() {
  return <RecruitmentWorkspace inviteCode={Route.useSearch().invite ?? ""} />;
}
