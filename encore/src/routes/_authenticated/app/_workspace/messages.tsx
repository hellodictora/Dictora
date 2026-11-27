import { createFileRoute } from "@tanstack/react-router";
import { activityQuery } from "@/lib/app/queries";
import { appHead } from "@/lib/app/schemas";
import { MessageWorkspace } from "@/components/app/message-workspace";
import { z } from "zod";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { AppError, AppLoading } from "@/components/app/states";
export const Route = createFileRoute("/_authenticated/app/_workspace/messages")({
  staticData: { sitemap: false },
  validateSearch: zodValidator(z.object({ thread: fallback(z.string(), "").default("") })),
  head: () =>
    appHead("Messages", "Private event conversations with your Encore artists and clients."),
  loader: ({ context }) => context.queryClient.ensureQueryData(activityQuery()),
  component: Messages,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: () => <p>Conversation not found.</p>,
});
function Messages() {
  const { thread } = Route.useSearch();
  return <MessageWorkspace selected={thread} />;
}
