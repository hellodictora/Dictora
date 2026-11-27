import type { CapacitorConfig } from "@capacitor/cli";
import { encoreMobile } from "./src/lib/mobile-config";

// External native build handoff: server.url is deliberately hosted because
// TanStack Start's SSR/functions cannot be copied into a static native bundle.
const config: CapacitorConfig = {
  appId: encoreMobile.appId,
  appName: encoreMobile.appName,
  webDir: "mobile-shell",
  server: {
    url: `${encoreMobile.origin}${encoreMobile.startPath}`,
    allowNavigation: [new URL(encoreMobile.origin).hostname],
    cleartext: false,
    errorPath: "offline.html",
  },
  ios: { contentInset: "automatic" },
  android: { allowMixedContent: false },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 1200,
      backgroundColor: encoreMobile.ink,
    },
    StatusBar: { backgroundColor: encoreMobile.ink },
  },
};
export default config;
