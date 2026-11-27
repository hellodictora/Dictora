/** Public identity only. No credentials or signing identifiers belong here. */
export const encoreMobile = {
  appName: "Encore",
  appId: "com.energycirclefirm.encore",
  origin: "https://zipseed-project-maker.lovable.app",
  startPath: "/app",
  ink: "#14202E",
  brass: "#C8A96A",
  appleTeamId: null as string | null,
  androidSigningSha256: [] as string[],
};

export function mobileLinkPath(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.origin !== encoreMobile.origin || url.username || url.password) return null;
    if (url.pathname === "/founding-artists") return url.pathname + url.search;
    if (/^\/app\/artists\/[^/]+$/.test(url.pathname)) return url.pathname;
    if (["/app/bookings", "/app/gigs", "/app/messages", "/app/contracts"].includes(url.pathname))
      return url.pathname + url.search;
    return null;
  } catch {
    return null;
  }
}

export function associationDocuments(teamId: string | null, fingerprints: string[]) {
  const ios =
    teamId && /^[A-Z0-9]{10}$/.test(teamId)
      ? [
          {
            appIDs: [`${teamId}.${encoreMobile.appId}`],
            components: [
              { "/": "/app/artists/*" },
              { "/": "/app/bookings" },
              { "/": "/app/gigs" },
              { "/": "/app/messages" },
              { "/": "/app/contracts" },
              { "/": "/founding-artists" },
            ],
          },
        ]
      : [];
  const android = fingerprints.filter((f) => /^([A-F0-9]{2}:){31}[A-F0-9]{2}$/.test(f));
  return {
    apple: { applinks: { details: ios } },
    android: android.length
      ? [
          {
            relation: ["delegate_permission/common.handle_all_urls"],
            target: {
              namespace: "android_app",
              package_name: encoreMobile.appId,
              sha256_cert_fingerprints: android,
            },
          },
        ]
      : [],
  };
}
