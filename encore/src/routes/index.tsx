import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { EditorialHome } from "@/components/app/editorial-home";
import { VisitorChrome } from "@/components/app/public-shell";
import { AppError, AppLoading } from "@/components/app/states";
import { LocaleProvider } from "@/lib/app/locale";
import { browseQuery } from "@/lib/app/public-queries";
import { appHead } from "@/lib/app/schemas";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  loader: ({ context }) => context.queryClient.ensureQueryData(browseQuery()),
  head: () =>
    appHead(
      "Find talent for your event",
      "Book the artists, DJs, chefs, and hosts New Orleans will ask for again.",
    ),
  component: Home,
  pendingComponent: AppLoading,
  errorComponent: AppError,
});

function Home() {
  const { data } = useSuspenseQuery(browseQuery());
  const navigate = useNavigate();
  useEffect(() => {
    void supabase.auth.getUser().then((result) => {
      if (result.data.user) void navigate({ to: "/app", replace: true });
    });
  }, [navigate]);
  return (
    <LocaleProvider>
      <VisitorChrome>
        <EditorialHome catalog={data.artists} name="there" />
      </VisitorChrome>
    </LocaleProvider>
  );
}
