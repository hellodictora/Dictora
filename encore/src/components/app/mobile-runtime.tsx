import { readThemeOverride } from "./mobile-chrome";
import { useEffect, useState } from "react";
import { useRouter, useLocation } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Brand } from "./brand";
import { isNativeEncore, nativeHaptic } from "@/lib/mobile";
import { mobileLinkPath, encoreMobile } from "@/lib/mobile-config";
import { RefreshCw, Download, WifiOff } from "lucide-react";

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};
export function MobileRuntime() {
  const [offline, setOffline] = useState(false);
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const cache = useQueryClient();
  const path = useLocation({ select: (l) => l.pathname });
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    const prompt = (e: Event) => {
      if (!isNativeEncore()) {
        e.preventDefault();
        setInstall(e as InstallEvent);
      }
    };
    window.addEventListener("beforeinstallprompt", prompt);
    const dark = window.matchMedia("(prefers-color-scheme: dark)");
    const theme = () => {
      const override = readThemeOverride();
      const isDark = override ? override === "dark" : dark.matches;
      document
        .querySelectorAll(".encore-app")
        .forEach((el) => el.classList.toggle("encore-dark", isDark));
    };
    theme();
    dark.addEventListener("change", theme);
    const observer = new MutationObserver(theme);
    observer.observe(document.body, { childList: true, subtree: true });
    let disposed = false;
    const cleanup: (() => void)[] = [];
    if (isNativeEncore()) {
      void (async () => {
        const [{ App }, { Network }, { StatusBar, Style }] = await Promise.all([
          import("@capacitor/app"),
          import("@capacitor/network"),
          import("@capacitor/status-bar"),
        ]);
        if (disposed) return;
        await StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);
        await StatusBar.setBackgroundColor({ color: encoreMobile.ink }).catch(() => undefined);
        const network = await Network.addListener("networkStatusChange", (s) =>
          setOffline(!s.connected),
        );
        const links = await App.addListener("appUrlOpen", ({ url }) => {
          const safe = mobileLinkPath(url);
          if (safe) window.location.assign(safe);
        });
        const launch = await App.getLaunchUrl();
        const safe = launch?.url ? mobileLinkPath(launch.url) : null;
        if (safe && window.location.pathname + window.location.search !== safe)
          window.location.assign(safe);
        const remove = () => {
          void network.remove();
          void links.remove();
        };
        if (disposed) remove();
        else cleanup.push(remove);
      })().catch(() =>
        setError("Some phone features are unavailable. Your Encore account remains available."),
      );
    }
    return () => {
      disposed = true;
      cleanup.forEach((f) => f());
      observer.disconnect();
      dark.removeEventListener("change", theme);
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
      window.removeEventListener("beforeinstallprompt", prompt);
    };
  }, []);
  async function refresh() {
    setBusy(true);
    setError("");
    try {
      await nativeHaptic();
      await cache.invalidateQueries();
      await router.invalidate();
    } catch {
      setError("Refresh unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  if (offline)
    return (
      <div
        className="fixed inset-0 z-50 flex min-h-dvh flex-col items-center justify-center gap-5 bg-background px-6 text-center"
        role="alert"
      >
        <Brand />
        <WifiOff className="size-8" />
        <h2 className="font-serif text-3xl">No connection</h2>
        <p>Reconnect to open your bookings and messages.</p>
        <Button
          onClick={() => {
            setOffline(!navigator.onLine);
            if (navigator.onLine) void refresh();
          }}
        >
          <RefreshCw />
          Try again
        </Button>
      </div>
    );
  return (
    <div className="mx-auto hidden max-w-7xl items-center justify-end gap-2 px-5 py-2 lg:flex">
      {install && (
        <Button
          variant="outline"
          onClick={async () => {
            await install.prompt();
            await install.userChoice;
            setInstall(null);
          }}
        >
          <Download />
          Install Encore
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon"
        className="min-h-11 min-w-11"
        aria-label="Refresh Encore"
        title="Refresh Encore"
        disabled={busy}
        onClick={() => void refresh()}
      >
        <RefreshCw className={busy ? "animate-spin" : ""} />
      </Button>
      {error && (
        <p role="status" className="text-sm">
          {error}
        </p>
      )}
      <span className="sr-only">{path}</span>
    </div>
  );
}
