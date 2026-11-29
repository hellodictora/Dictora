import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { supabasePublicConfigured } from "@/lib/app/supabase-configured";
export const Route = createFileRoute("/_authenticated")({
  staticData: { sitemap: "exclude-subtree" },
  ssr: false,
  beforeLoad: async ({ location }) => {
    if (!supabasePublicConfigured()) {
      if (location.pathname === "/app/bookings" || location.pathname === "/app/artist") return;
      throw redirect({ href: "/app" });
    }
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth", search: { returnTo: location.href } });
  },
  component: () => <Outlet />,
});
