import { createFileRoute, Outlet, useLocation } from "@tanstack/react-router";
import { AppShell } from "@/components/app/shell";
import { AppLoading, AppError, AppNotFound } from "@/components/app/states";
import { VisitorChrome } from "@/components/app/public-shell";
import { LocaleProvider } from "@/lib/app/locale";
import { accountQuery } from "@/lib/app/queries";
import { marketQuery } from "@/lib/app/marketplace.queries";
import { sampleAccount } from "@/lib/app/sample-catalog";
import { supabasePublicConfigured } from "@/lib/app/supabase-configured";

function WorkspaceFrame() {
  const pathname = useLocation({ select: (state) => state.pathname });
  if (
    !supabasePublicConfigured() &&
    (pathname === "/app/bookings" || pathname === "/app/artist")
  ) {
    return (
      <LocaleProvider>
        <VisitorChrome>
          <Outlet />
        </VisitorChrome>
      </LocaleProvider>
    );
  }
  return <AppShell />;
}

export const Route = createFileRoute("/_authenticated/app/_workspace")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ name: "robots", content: "noindex" }] }),
  loader: async ({ context }) => {
    if (!supabasePublicConfigured()) return sampleAccount();
    const account = await context.queryClient.ensureQueryData(accountQuery());
    await context.queryClient.ensureQueryData(marketQuery(account.userId));
    return account;
  },
  component: WorkspaceFrame,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
