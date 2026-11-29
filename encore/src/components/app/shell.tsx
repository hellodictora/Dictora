import { createContext, useContext, useState } from "react";
import { Link, Outlet, useNavigate, useLocation } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Music,
  CalendarDays,
  Briefcase,
  MessageSquare,
  UserRound,
  LogOut,
  ClipboardList,
  ShieldCheck,
  ArrowUpRight,
  Heart,
  Compass,
  Wallet,
  LifeBuoy,
  Scale,
  BookOpen,
  Building2,
  Mic2,
  Activity,
  Gavel,
  PenLine,
  Sparkle,
} from "lucide-react";
import { DesktopBrowseBar, MobileTopBar, MobileTabBar, MobileMoreSheet, MoreLink } from "./mobile-chrome";
import { accountQuery } from "@/lib/app/queries";
import { previewBuyerPortrait } from "@/lib/app/sample-catalog";
import { supabasePublicConfigured } from "@/lib/app/supabase-configured";
import { supabase } from "@/integrations/supabase/client";
import type { AppRole } from "@/lib/app/schemas";
import { EncoreAiPanel, type AiDraft } from "@/components/encore-ai-panel";
import { EventPlanningPanel } from "@/components/event-planning-panel";
import { NvidiaStatusPanel } from "@/components/nvidia-status-panel";
import type { AiInput, AiResult, AiRole, NvidiaState } from "@/lib/encore-ai";
import { useMarket, useMarketplaceRealtime } from "./market-hooks";
import { generateMarketplaceDraft } from "@/lib/app/concierge.functions";
import { notificationsQuery } from "@/lib/app/phase-four.queries";
import { BrowseContext } from "./browse-context";
import { LegalFooter } from "./legal-footer";
import { LegalConsent } from "./legal-consent";
import { MobileRuntime } from "./mobile-runtime";
import { AccountTelemetry } from "./account-telemetry";
import { AccountLocale } from "./account-locale";
import { useLocale } from "@/lib/app/locale";
const RoleContext = createContext<{ role: AppRole; setRole: (role: AppRole) => void }>({
  role: "client",
  setRole: () => {},
});
export const useAppRole = () => useContext(RoleContext);
export function AppShell() {
  const { data: account } = useSuspenseQuery(accountQuery());
  return (
    <AccountLocale userId={account.userId}>
      <LocalizedAppShell />
    </AccountLocale>
  );
}
function LocalizedAppShell() {
  const { t } = useLocale();
  const { data: account } = useSuspenseQuery(accountQuery());
  const { data: market } = useMarket();
  useMarketplaceRealtime(account.userId);
  const { data: notificationData } = useSuspenseQuery(notificationsQuery(account.userId));
  const [selected, setSelected] = useState<AppRole | null>(null);
  const role =
    selected && account.roles.includes(selected)
      ? selected
      : account.roles.includes("ops")
        ? "ops"
        : account.roles.includes("attorney")
          ? "attorney"
          : account.roles[0] || "client";
  const [aiRole, setAiRole] = useState<AiRole | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [drafts, setDrafts] = useState<AiDraft[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<NvidiaState | null>(null);
  const [logoutError, setLogoutError] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);
  const call = useServerFn(generateMarketplaceDraft);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useLocation({ select: (l) => l.pathname });
  async function generate(input: AiInput): Promise<AiResult> {
    setBusy(true);
    try {
      const result = await call({ data: input });
      setStatus(result.ok ? "ready" : result.status || "error");
      if (result.ok)
        setDrafts((old) => [
          ...old,
          { task: input.task, prompt: input.prompt, text: result.text, matches: result.matches },
        ]);
      return result;
    } catch {
      setStatus("error");
      return { ok: false, error: "Encore AI could not respond. Please try again later." };
    } finally {
      setBusy(false);
    }
  }
  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    const result = await supabase.auth.signOut();
    if (result.error) {
      setLogoutError("We couldn’t sign you out. Please try again.");
      return;
    }
    await navigate({ to: "/auth", search: { returnTo: undefined }, replace: true });
  }
  const unreadMessages = market.messages.filter(
    (m) =>
      m.sender_id !== account.userId &&
      m.created_at >
        (market.members.find((v) => v.thread_id === m.thread_id && v.user_id === account.userId)
          ?.last_read_at || ""),
  ).length;
  return (
    <BrowseContext value={false}>
      <RoleContext value={{ role, setRole: setSelected }}>
        <div className="encore-theme encore-app min-h-dvh bg-background text-foreground">
          <a
            href="#app-content"
            className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-background focus:p-3"
          >
            Skip to content
          </a>
          <header className="lg:border-b lg:border-border">
            <MobileTopBar
              signedIn
              unread={notificationData.unread}
              onMenu={() => setMoreOpen(true)}
              portrait={account.profile.avatar_url || (supabasePublicConfigured() ? null : previewBuyerPortrait)}
            />
            <DesktopBrowseBar
              signedIn
              portrait={account.profile.avatar_url || (supabasePublicConfigured() ? null : previewBuyerPortrait)}
              onMenu={() => setMoreOpen(true)}
              onConcierge={() => {
                setAiRole(role === "attorney" ? "ops" : role);
                setAiOpen(true);
              }}
              extra={
                account.roles.length > 1 ? (
                  <select
                    aria-label="Active role"
                    className="h-11 max-w-28 rounded-full border border-input bg-background px-3 text-sm capitalize"
                    value={role}
                    onChange={(e) => {
                      const next = account.roles.find((r) => r === e.target.value);
                      if (next) setSelected(next);
                    }}
                  >
                    {account.roles.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                ) : undefined
              }
            />
          </header>
          <MobileRuntime />
          <AccountTelemetry userId={account.userId} />
          {logoutError && (
            <p role="alert" className="mx-auto max-w-7xl px-5 text-destructive">
              {logoutError}
            </p>
          )}
          <main id="app-content" className="mx-auto max-w-7xl px-5 pb-32 pt-3 lg:pb-16 lg:pt-6">
            {account.legalPending && pathname !== "/app/account" ? (
              <LegalConsent
                key={account.legalVersions.map((v) => v.version).join(":")}
                versions={account.legalVersions}
              />
            ) : (
              <Outlet />
            )}
          </main>
          <MobileTabBar
            left={[
              { to: "/app", label: "Explore", icon: Compass },
              role === "artist" || role === "ops"
                ? { to: "/app/gigs", label: "Gigs", icon: Briefcase }
                : { to: "/app/wishlists", label: "Wishlists", icon: Heart },
            ]}
            right={[
              { to: "/app/bookings", label: "Bookings", icon: CalendarDays },
              {
                to: "/app/messages",
                label: "Messages",
                icon: MessageSquare,
                badge: unreadMessages > 0,
              },
            ]}
            onConcierge={() => {
              setAiRole(role === "attorney" ? "ops" : role);
              setAiOpen(true);
            }}
          />
          <MobileMoreSheet open={moreOpen} onOpenChange={setMoreOpen}>
            {account.roles.length > 1 && (
              <label className="flex min-h-12 items-center justify-between gap-3 px-3 text-base">
                {t("Active role")}
                <select
                  className="rounded-md border border-input bg-background p-2 text-base capitalize"
                  value={role}
                  onChange={(e) => {
                    const next = account.roles.find((r) => r === e.target.value);
                    if (next) setSelected(next);
                  }}
                >
                  {account.roles.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <MoreLink to="/app/artists" icon={Music}>
              {t("Artists")}
            </MoreLink>
            {role !== "artist" && role !== "ops" ? (
              <MoreLink to="/app/gigs" icon={Briefcase}>
                {t("Gigs")}
              </MoreLink>
            ) : (
              <MoreLink to="/app/wishlists" icon={Heart}>
                {t("Wishlists")}
              </MoreLink>
            )}
            <MoreLink to="/app/events" icon={Sparkle}>
              {t("Events & bundles")}
            </MoreLink>
            {role === "client" && (
              <button
                type="button"
                className="flex min-h-12 items-center gap-3 rounded-lg px-3 text-left text-base hover:bg-accent"
                onClick={() => {
                  setMoreOpen(false);
                  setPlanOpen(true);
                }}
              >
                <ClipboardList className="size-5 text-muted-foreground" />
                {t("Event checklist")}
              </button>
            )}
            <MoreLink to="/app/support" icon={LifeBuoy}>
              {t("Event support")}
            </MoreLink>
            <MoreLink to="/app/payments" icon={Wallet}>
              {t("Payments & wallet")}
            </MoreLink>
            <MoreLink to="/app/profit" icon={Building2}>
              {t(role === "ops" ? "Revenue & partners" : "Plans & companies")}
            </MoreLink>
            {role === "artist" && (
              <MoreLink to="/app/artist" icon={Mic2}>
                {t("Artist workspace")}
              </MoreLink>
            )}
            {role === "ops" && (
              <MoreLink to="/app/ops" icon={ShieldCheck}>
                {t("Operations")}
              </MoreLink>
            )}
            {role === "ops" && (
              <MoreLink to="/app/health" icon={Activity}>
                {t("Health")}
              </MoreLink>
            )}
            {role === "attorney" && (
              <MoreLink to="/app/contracts" icon={Gavel}>
                {t("Assigned reviews")}
              </MoreLink>
            )}
            <MoreLink to="/app/disputes" icon={Scale}>
              {t("Disputes")}
            </MoreLink>
            <MoreLink to="/app/journal" icon={BookOpen}>
              {t("Journal")}
            </MoreLink>
            {notificationData.isEditor && (
              <MoreLink to="/app/journal-manage" icon={PenLine}>
                {t("Editorial desk")}
              </MoreLink>
            )}
            <MoreLink to="/app/recruitment" icon={Mic2}>
              {t(role === "ops" ? "Recruitment" : "Founding Artists")}
            </MoreLink>
            <button
              type="button"
              className="flex min-h-12 items-center gap-3 rounded-lg px-3 text-left text-base hover:bg-accent"
              onClick={() => {
                setMoreOpen(false);
                setStatusOpen(true);
              }}
            >
              <ShieldCheck className="size-5 text-muted-foreground" />
              {t("Concierge connection status")}
            </button>
            <MoreLink to="/designs" icon={ArrowUpRight}>
              {t("Design canvas")}
            </MoreLink>
            <MoreLink
              to="/app/account"
              icon={UserRound}
              portrait={account.profile.avatar_url || (supabasePublicConfigured() ? null : previewBuyerPortrait)}
            >
              {t("Account")}
            </MoreLink>
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                void signOut();
              }}
              className="flex min-h-12 items-center gap-3 rounded-lg px-3 text-left text-base text-destructive hover:bg-accent"
            >
              <LogOut className="size-5" />
              {t("Sign out")}
            </button>
          </MobileMoreSheet>
          <LegalFooter />
          <EncoreAiPanel
            open={aiOpen}
            onOpenChange={setAiOpen}
            role={aiRole || "client"}
            onRoleChange={setAiRole}
            drafts={drafts}
            generate={generate}
            busy={busy}
          />
          <EventPlanningPanel open={planOpen} onOpenChange={setPlanOpen} />
          <NvidiaStatusPanel open={statusOpen} onOpenChange={setStatusOpen} latest={status} />
        </div>
      </RoleContext>
    </BrowseContext>
  );
}
