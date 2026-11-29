import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { Link, useLocation, useNavigate, useSearch } from "@tanstack/react-router";
import {
  Bell,
  ChevronDown,
  Disc3,
  Feather,
  MapPin,
  Menu,
  Moon,
  Music,
  Search,
  Sun,
  UserRound,
  ChefHat,
  Wine,
  Sparkles,
} from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useLocale } from "@/lib/app/locale";
import { supabasePublicConfigured } from "@/lib/app/supabase-configured";
import { Brand, EncoreSparkle } from "./brand";

/**
 * Shared Encore chrome: location, search, theme, and avatar.
 * The five-slot tab bar stays on phones. Desktop uses the same controls in one row.
 */

const THEME_KEY = "encore-theme";
export const THEME_EVENT = "encore-theme-change";

export function readThemeOverride(): "dark" | "light" | null {
  try {
    const v = window.localStorage.getItem(THEME_KEY);
    return v === "dark" || v === "light" ? v : null;
  } catch {
    return null;
  }
}

function useDarkState() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const sync = () =>
      setDark(Boolean(document.querySelector(".encore-app")?.classList.contains("encore-dark")));
    sync();
    window.addEventListener(THEME_EVENT, sync);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", sync);
    return () => {
      window.removeEventListener(THEME_EVENT, sync);
      mq.removeEventListener("change", sync);
    };
  }, []);
  const toggle = () => {
    const next = !dark;
    try {
      window.localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch {
      /* storage unavailable: still flip for this view */
    }
    document
      .querySelectorAll(".encore-app")
      .forEach((el) => el.classList.toggle("encore-dark", next));
    window.dispatchEvent(new Event(THEME_EVENT));
    setDark(next);
  };
  return { dark, toggle };
}

const avatar =
  "grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-primary text-primary-foreground";
const accountFace =
  "grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-primary text-primary-foreground";
const pill =
  "inline-flex items-center gap-1.5 rounded-full border border-border bg-background/90 shadow-sm backdrop-blur";

function onArtistDirectory(pathname: string) {
  return pathname === "/app/artists" || pathname === "/app/artists/";
}

/** Working artist search on the directory. Other routes keep the link. */
function DirectoryQueryField({ className = "" }: { className?: string }) {
  const { t } = useLocale();
  const search = useSearch({ from: "/app/artists/" });
  const navigate = useNavigate({ from: "/app/artists/" });
  return (
    <label
      className={`${pill} h-12 min-w-0 flex-1 px-4 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background ${className}`}
    >
      <Search className="size-4 shrink-0" />
      <input
        value={search.q}
        aria-label={t("Find talent for your event")}
        placeholder={t("Find talent for your event")}
        className="h-full min-w-0 flex-1 bg-transparent text-[15px] font-medium outline-none placeholder:text-foreground"
        onChange={(event) => {
          const q = event.target.value;
          void navigate({ search: (old) => ({ ...old, q, page: 1 }) });
        }}
      />
    </label>
  );
}

function TalentSearch({ className = "" }: { className?: string }) {
  const { t } = useLocale();
  const pathname = useLocation({ select: (location) => location.pathname });
  if (onArtistDirectory(pathname)) return <DirectoryQueryField className={className} />;
  return (
    <Link to="/app/artists" className={`${pill} h-12 min-w-0 flex-1 px-4 text-[15px] font-medium ${className}`}>
      <Search className="size-4 shrink-0" />
      <span className="truncate">{t("Find talent for your event")}</span>
    </Link>
  );
}

function AccountPortrait({
  src,
  label,
  className,
}: {
  src?: string | null | undefined;
  label: string;
  className: string;
}) {
  if (!src) return <UserRound className="size-5" />;
  return <img src={src} alt={label} className={`${className} object-cover`} />;
}

export function MobileTopBar({
  unread = 0,
  signedIn,
  onMenu,
  extra,
  portrait,
}: {
  unread?: number;
  signedIn: boolean;
  onMenu?: () => void;
  extra?: ReactNode;
  portrait?: string | null;
}) {
  const { t } = useLocale();
  const { dark, toggle } = useDarkState();
  const directory = onArtistDirectory(useLocation({ select: (location) => location.pathname }));
  const themeButton = (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? t("Use light theme") : t("Use dark theme")}
      aria-pressed={dark}
      className={`${pill} size-11 shrink-0 justify-center`}
    >
      {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </button>
  );
  const accountButton = signedIn ? (
    <Link to="/app/account" aria-label={t("Account")} className={accountFace}>
      <AccountPortrait src={portrait} label={t("Account")} className="size-11" />
    </Link>
  ) : (
    <Link to="/auth" search={{ returnTo: "/app" }} aria-label={t("Sign in")} className={accountFace}>
      <AccountPortrait src={portrait} label={t("Sign in")} className="size-11" />
    </Link>
  );
  return (
    <div className="encore-mobile-top px-4 pb-2 pt-[calc(env(safe-area-inset-top)+0.75rem)] lg:hidden">
      <div className="flex items-center justify-between gap-1">
        <Link
          to="/app/artists"
          className={`${pill} h-9 min-w-0 shrink px-2 text-sm font-medium`}
          aria-label={t("Market: New Orleans")}
        >
          <MapPin className="size-3.5 shrink-0 text-[var(--encore-brass)]" />
          <span className="whitespace-nowrap">New Orleans</span>
          <ChevronDown className="size-3.5 shrink-0 max-[23rem]:hidden" />
        </Link>
        <div className="flex shrink-0 items-center">
          {extra}
          {signedIn ? (
            <Link
              to="/app/notifications"
              aria-label={`${t("Notifications")}, ${unread} unread`}
              className="relative grid size-11 place-items-center rounded-full"
            >
              <Bell className="size-5" />
              {unread > 0 && (
                <span className="absolute right-1 top-1 min-w-5 rounded-full bg-[var(--encore-alert)] px-1 text-center text-[10px] font-semibold leading-5 text-white">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </Link>
          ) : (
            <Link
              to="/auth"
              search={{ returnTo: "/app" }}
              aria-label={t("Notifications")}
              className="grid size-11 place-items-center rounded-full"
            >
              <Bell className="size-5" />
            </Link>
          )}
          {directory ? themeButton : null}
          {directory ? accountButton : null}
          {onMenu && (
            <button
              type="button"
              onClick={onMenu}
              aria-label={t("More")}
              className="grid size-11 place-items-center rounded-full"
            >
              <Menu className="size-5" />
            </button>
          )}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <TalentSearch className="shadow-md" />
        {directory ? null : themeButton}
        {directory ? null : accountButton}
      </div>
    </div>
  );
}

/** Wide version of the same top controls: brand, search, Concierge, Bookings, avatar. */
export function DesktopBrowseBar({
  signedIn,
  onMenu,
  onConcierge,
  extra,
  portrait,
}: {
  signedIn: boolean;
  onMenu?: () => void;
  onConcierge?: () => void;
  portrait?: string | null;
  extra?: ReactNode;
}) {
  const { t } = useLocale();
  const { dark, toggle } = useDarkState();
  return (
    <div className="mx-auto hidden max-w-7xl flex-wrap items-center gap-3 px-5 py-4 lg:flex">
      <Link to={signedIn ? "/app" : "/"} aria-label="Encore home" className="shrink-0">
        <Brand />
      </Link>
      <TalentSearch className="min-w-48" />
      {onConcierge && (
        <button
          type="button"
          onClick={onConcierge}
          className={`${pill} h-11 shrink-0 px-4 text-sm font-medium`}
        >
          <Feather className="size-4" />
          {t("Concierge")}
        </button>
      )}
      {signedIn || !supabasePublicConfigured() ? (
        <Link to="/app/bookings" className={`${pill} h-11 shrink-0 px-4 text-sm font-medium`}>
          {t("Bookings")}
        </Link>
      ) : (
        <Link
          to="/auth"
          search={{ returnTo: "/app/bookings" }}
          className={`${pill} h-11 shrink-0 px-4 text-sm font-medium`}
        >
          {t("Bookings")}
        </Link>
      )}
      {extra}
      <button
        type="button"
        onClick={toggle}
        aria-label={dark ? t("Use light theme") : t("Use dark theme")}
        aria-pressed={dark}
        className={`${pill} size-12 shrink-0 justify-center`}
      >
        {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
      </button>
      {signedIn ? (
        <Link to="/app/account" aria-label={t("Account")} className={avatar}>
          <AccountPortrait src={portrait} label={t("Account")} className="size-12" />
        </Link>
      ) : (
        <Link
          to="/auth"
          search={{ returnTo: "/app" }}
          aria-label={t("Sign in")}
          className={avatar}
        >
          <AccountPortrait src={portrait} label={t("Sign in")} className="size-12" />
        </Link>
      )}
      {onMenu && (
        <button
          type="button"
          onClick={onMenu}
          aria-label={t("More")}
          className="grid size-11 shrink-0 place-items-center rounded-full"
        >
          <Menu className="size-5" />
        </button>
      )}
    </div>
  );
}

const categories = [
  { key: "music", label: "Live music", icon: Music },
  { key: "dj", label: "DJs", icon: Disc3 },
  { key: "food", label: "Private chefs", icon: ChefHat },
  { key: "bar", label: "Mixologists", icon: Wine },
  { key: "cabaret", label: "Burlesque", icon: Sparkles },
] as const;

/** Icon category strip with a brass underline, as on the mobile Explore tab. */
export function MobileCategoryTabs() {
  const { t } = useLocale();
  return (
    <nav
      aria-label={t("Artist categories")}
      className="encore-scroll-row -mx-5 mb-5 flex gap-6 overflow-x-auto border-b border-border px-5 lg:mx-0 lg:gap-10 lg:px-0"
    >
      <Link
        to="/app/artists"
        className="flex shrink-0 flex-col items-center gap-1.5 border-b-2 border-foreground pb-2.5 pt-1 text-sm font-semibold"
      >
        <Music className="size-7" strokeWidth={1.5} />
        {t("Artists")}
      </Link>
      {categories.map(({ key, label, icon: Icon }) => (
        <Link
          key={key}
          to="/app/artists"
          search={{ category: key }}
          className="flex shrink-0 flex-col items-center gap-1.5 border-b-2 border-transparent pb-2.5 pt-1 text-sm text-muted-foreground"
        >
          <Icon className="size-7" strokeWidth={1.5} />
          {t(label)}
        </Link>
      ))}
    </nav>
  );
}

export type TabItem = {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  badge?: boolean;
  search?: Record<string, string | undefined>;
};

/** Five-slot bottom bar; the middle slot is the raised Concierge orb. */
export function MobileTabBar({
  left,
  right,
  onConcierge,
  conciergeLabel = "Concierge",
}: {
  left: [TabItem, TabItem];
  right: [TabItem, TabItem];
  onConcierge: () => void;
  conciergeLabel?: string;
}) {
  const { t } = useLocale();
  const pathname = useLocation({ select: (l) => l.pathname });
  const tab = (item: TabItem) => {
    const active =
      item.to === "/" || item.to === "/app"
        ? pathname === "/" || pathname === "/app" || pathname === "/app/"
        : item.to === "/auth"
          ? false
          : pathname === item.to || pathname.startsWith(`${item.to}/`);
    const Icon = item.icon;
    return (
      <Link
        key={item.to + item.label}
        to={item.to}
        {...(item.search ? { search: item.search as never } : {})}
        aria-current={active ? "page" : undefined}
        className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${active ? "text-foreground" : "text-muted-foreground"}`}
      >
        <Icon className="size-[22px]" />
        {t(item.label)}
        {item.badge && (
          <span
            aria-label={t("unread")}
            className="absolute right-[calc(50%-18px)] top-3 size-2 rounded-full bg-[var(--encore-alert)]"
          />
        )}
        {active && (
          <span
            aria-hidden="true"
            className="absolute left-1/2 top-0 h-0.5 w-8 -translate-x-1/2 rounded-full bg-[var(--encore-brass)]"
          />
        )}
      </Link>
    );
  };
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <div className="mx-auto grid max-w-xl grid-cols-5">
        {left.map(tab)}
        <button
          type="button"
          onClick={onConcierge}
          className="relative flex h-16 flex-col items-center justify-end gap-1 pb-2 text-[11px] font-medium text-foreground"
        >
          <span className="absolute -top-5 grid size-14 place-items-center rounded-full border-4 border-background bg-[var(--encore-ink)] shadow-lg">
            <EncoreSparkle className="size-7" />
          </span>
          {t(conciergeLabel)}
        </button>
        {right.map(tab)}
      </div>
    </nav>
  );
}

/** Everything that lived in the desktop toolbars, one tap away on phones. */
export function MobileMoreSheet({
  open,
  onOpenChange,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  const { t } = useLocale();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="encore-theme encore-app max-h-[85dvh] overflow-y-auto rounded-t-2xl pb-[calc(env(safe-area-inset-bottom)+1rem)]"
      >
        <SheetHeader>
          <SheetTitle className="font-serif text-2xl font-normal">
            {t("More from Encore")}
          </SheetTitle>
        </SheetHeader>
        <div
          className="grid gap-1 px-4"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) onOpenChange(false);
          }}
        >
          {children}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function MoreLink({
  to,
  icon: Icon,
  children,
  search,
  portrait,
}: {
  to: string;
  icon?: ComponentType<{ className?: string }>;
  children: ReactNode;
  search?: Record<string, string | undefined>;
  portrait?: string | null;
}) {
  return (
    <Link
      to={to}
      {...(search ? { search: search as never } : {})}
      className="flex min-h-12 items-center gap-3 rounded-lg px-3 text-base hover:bg-accent"
    >
      {portrait ? (
        <img src={portrait} alt="" className="size-9 shrink-0 rounded-full object-cover" />
      ) : (
        Icon && <Icon className="size-5 text-muted-foreground" />
      )}
      {children}
    </Link>
  );
}

/** Sticky "From $X · Request to book" bar shown on phones on artist pages. */
export function MobileBookBar({ fromPrice, label }: { fromPrice: string; label: string }) {
  return (
    <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 border-t border-border bg-background/95 px-5 py-3 backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
        <span className="text-sm">
          <span className="font-serif text-lg">{fromPrice}</span>
        </span>
        <a
          href="#book"
          className="inline-flex h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
        >
          {label}
        </a>
      </div>
    </div>
  );
}
