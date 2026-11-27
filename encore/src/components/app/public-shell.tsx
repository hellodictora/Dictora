import { Suspense, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, Outlet } from "@tanstack/react-router";
import { browseQuery } from "@/lib/app/public-queries";
import { supabase } from "@/integrations/supabase/client";
import { Brand } from "./brand";
import { Button } from "@/components/ui/button";
import { AppShell } from "./shell";
import { AppLoading } from "./states";
import { BrowseContext } from "./browse-context";
import { PublicPerformance } from "./public-performance";
import { LegalFooter } from "./legal-footer";
import { MobileRuntime } from "./mobile-runtime";
import { VisitorPrivacy } from "./visitor-consent";
import { LocaleProvider, useLocale, saveVisitorLocale } from "@/lib/app/locale";
import { useNavigate } from "@tanstack/react-router";
import { Compass, Music, BookOpen, UserRound } from "lucide-react";
import { MobileTopBar, MobileTabBar } from "./mobile-chrome";
export function PublicShell() {
  return (
    <LocaleProvider>
      <LocalizedPublicShell />
    </LocaleProvider>
  );
}
function LocalizedPublicShell() {
  const { t, locale } = useLocale();
  const browse = useQuery(browseQuery());
  const [signedIn, setSignedIn] = useState(false);
  const navigate = useNavigate();
  const languageSelect = (compact: boolean) => (
    <select
      aria-label="Language / Idioma"
      className={`min-h-11 rounded-md border border-input bg-background text-sm ${compact ? "rounded-full px-2" : "px-2"}`}
      value={locale}
      onChange={(e) => {
        saveVisitorLocale(e.target.value === "es" ? "es" : "en");
        window.location.reload();
      }}
    >
      <option value="en">{compact ? "EN" : "English"}</option>
      <option value="es">{compact ? "ES" : "Español"}</option>
    </select>
  );
  useEffect(() => {
    void supabase.auth.getUser().then((r) => setSignedIn(Boolean(r.data.user)));
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setSignedIn(Boolean(session)),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  return signedIn ? (
    <Suspense fallback={<AppLoading />}>
      <AppShell />
    </Suspense>
  ) : (
    <BrowseContext value={true}>
      <div className="encore-theme encore-app min-h-dvh bg-background text-foreground">
        <PublicPerformance />
        <a
          href="#app-content"
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-background focus:p-3"
        >
          Skip to content
        </a>
        <header className="lg:border-b lg:border-border">
          <MobileTopBar signedIn={false} extra={languageSelect(true)} />
          <div className="mx-auto hidden max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-5 lg:flex">
            <Link to="/app" aria-label="Encore home">
              <Brand />
            </Link>
            <nav
              className="flex max-w-full flex-wrap items-center gap-2"
              aria-label="Main navigation"
            >
              {languageSelect(false)}
              <Button asChild variant="ghost">
                <Link to="/founding-artists">{t("Founding Artists")}</Link>
              </Button>
              <Button asChild variant="ghost">
                <Link to="/app/artists">{t("Artists")}</Link>
              </Button>
              <Button asChild variant="ghost">
                <Link to="/app/journal">{t("Journal")}</Link>
              </Button>
              <Button asChild>
                <Link to="/auth" search={{ returnTo: "/app" }}>
                  {t("Sign in")}
                </Link>
              </Button>
            </nav>
          </div>
        </header>
        <MobileRuntime />
        {browse.data?.sample ? (
          <p className="px-4 pb-2 text-center text-xs text-muted-foreground">
            Sample data. This roster is a preview until Supabase is connected.
          </p>
        ) : null}
        <main id="app-content" className="mx-auto max-w-7xl px-5 pb-32 pt-3 lg:pb-16 lg:pt-6">
          <Outlet />
        </main>
        <LegalFooter />
        <MobileTabBar
          left={[
            { to: "/app", label: "Explore", icon: Compass },
            { to: "/app/artists", label: "Artists", icon: Music },
          ]}
          right={[
            { to: "/app/journal", label: "Journal", icon: BookOpen },
            { to: "/auth", label: "Sign in", icon: UserRound, search: { returnTo: "/app" } },
          ]}
          onConcierge={() => void navigate({ to: "/auth", search: { returnTo: "/app" } })}
        />
        <VisitorPrivacy />
      </div>
    </BrowseContext>
  );
}
