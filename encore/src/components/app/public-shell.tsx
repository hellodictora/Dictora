import { Suspense, useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, Outlet } from "@tanstack/react-router";
import { browseQuery } from "@/lib/app/public-queries";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "./shell";
import { AppLoading } from "./states";
import { BrowseContext } from "./browse-context";
import { PublicPerformance } from "./public-performance";
import { LegalFooter } from "./legal-footer";
import { MobileRuntime } from "./mobile-runtime";
import { VisitorPrivacy } from "./visitor-consent";
import { LocaleProvider, useLocale, saveVisitorLocale } from "@/lib/app/locale";
import { supabasePublicConfigured } from "@/lib/app/supabase-configured";
import { previewBuyerPortrait } from "@/lib/app/sample-catalog";
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Compass,
  Heart,
  MessageSquare,
  Mic2,
  Music,
  Scale,
  Wallet,
} from "lucide-react";
import {
  DesktopBrowseBar,
  MobileMoreSheet,
  MobileTabBar,
  MobileTopBar,
  MoreLink,
} from "./mobile-chrome";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { EncoreSparkle } from "./brand";

export function PublicShell() {
  return (
    <LocaleProvider>
      <LocalizedPublicShell />
    </LocaleProvider>
  );
}

function LocalizedPublicShell() {
  const [signedIn, setSignedIn] = useState(false);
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
    <VisitorChrome>
      <Outlet />
    </VisitorChrome>
  );
}

/** Public marketplace frame used on `/` and `/app`. */
export function VisitorChrome({ children }: { children: ReactNode }) {
  const { t, locale } = useLocale();
  const browse = useQuery(browseQuery());
  const [moreOpen, setMoreOpen] = useState(false);
  const [conciergeOpen, setConciergeOpen] = useState(false);
  const openConcierge = () => setConciergeOpen(true);
  return (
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
          <MobileTopBar
            signedIn={false}
            onMenu={() => setMoreOpen(true)}
            portrait={supabasePublicConfigured() ? null : previewBuyerPortrait}
          />
          <DesktopBrowseBar
            signedIn={false}
            portrait={supabasePublicConfigured() ? null : previewBuyerPortrait}
            onMenu={() => setMoreOpen(true)}
            onConcierge={openConcierge}
            extra={
              <select
                aria-label="Language / Idioma"
                className="h-11 rounded-full border border-input bg-background px-3 text-sm"
                value={locale}
                onChange={(e) => {
                  saveVisitorLocale(e.target.value === "es" ? "es" : "en");
                  window.location.reload();
                }}
              >
                <option value="en">EN</option>
                <option value="es">ES</option>
              </select>
            }
          />
        </header>
        <MobileRuntime />
        {browse.data?.sample ? (
          <p className="px-4 pb-1 text-center text-xs text-muted-foreground">
            {t("Sample roster.")}
          </p>
        ) : null}
        <main id="app-content" className="mx-auto max-w-7xl px-5 pb-32 pt-3 lg:pb-16 lg:pt-6">
          {children}
        </main>
        <LegalFooter />
        <MobileTabBar
          left={[
            { to: "/", label: "Explore", icon: Compass },
            { to: "/auth", label: "Wishlists", icon: Heart, search: { returnTo: "/app/wishlists" } },
          ]}
          right={[
            supabasePublicConfigured()
              ? {
                  to: "/auth" as const,
                  label: "Bookings",
                  icon: CalendarDays,
                  search: { returnTo: "/app/bookings" },
                }
              : { to: "/app/bookings" as const, label: "Bookings", icon: CalendarDays },
            {
              to: "/auth",
              label: "Messages",
              icon: MessageSquare,
              search: { returnTo: "/app/messages" },
            },
          ]}
          onConcierge={openConcierge}
        />
        <Sheet open={conciergeOpen} onOpenChange={setConciergeOpen}>
          <SheetContent
            side="bottom"
            className="encore-theme encore-app rounded-t-[22px] pb-[calc(env(safe-area-inset-bottom)+1.25rem)]"
          >
            <SheetHeader>
              <EncoreSparkle className="size-7" />
              <SheetTitle className="font-serif text-3xl font-normal">{t("Concierge")}</SheetTitle>
            </SheetHeader>
            <p className="px-4 text-muted-foreground">
              {t("Tell me the date, the neighborhood, and the feeling you want.")}
            </p>
            <div className="mt-4 flex flex-wrap gap-2 px-4">
              {["Wedding", "Private dinner", "Jazz set"].map((occasion) => (
                <Link
                  key={occasion}
                  to="/app/artists"
                  onClick={() => setConciergeOpen(false)}
                  className="rounded-full border border-border px-4 py-2 text-sm"
                >
                  {t(occasion)}
                </Link>
              ))}
            </div>
          </SheetContent>
        </Sheet>
        <MobileMoreSheet open={moreOpen} onOpenChange={setMoreOpen}>
          <label className="flex min-h-12 items-center justify-between gap-3 px-3 text-base">
            Language / Idioma
            <select
              aria-label="Language / Idioma"
              className="rounded-md border border-input bg-background p-2 text-base"
              value={locale}
              onChange={(e) => {
                saveVisitorLocale(e.target.value === "es" ? "es" : "en");
                window.location.reload();
              }}
            >
              <option value="en">English</option>
              <option value="es">Español</option>
            </select>
          </label>
          <MoreLink to="/app/artists" icon={Music}>
            {t("Artists")}
          </MoreLink>
          <MoreLink to="/auth" icon={Wallet} search={{ returnTo: "/app/payments" }}>
            {t("Payments & wallet")}
          </MoreLink>
          <MoreLink to="/auth" icon={Scale} search={{ returnTo: "/app/disputes" }}>
            {t("Disputes")}
          </MoreLink>
          <MoreLink to="/app/journal" icon={BookOpen}>
            {t("Journal")}
          </MoreLink>
          <MoreLink to="/founding-artists" icon={Mic2}>
            {t("Founding Artists")}
          </MoreLink>
          <MoreLink to="/designs" icon={ArrowUpRight}>
            {t("Design canvas")}
          </MoreLink>
        </MobileMoreSheet>
        <VisitorPrivacy />
      </div>
    </BrowseContext>
  );
}
