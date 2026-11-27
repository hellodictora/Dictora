export const funnelEvents = [
  "search",
  "artist_profile",
  "booking_request",
  "booking_confirmed",
] as const;
export function scrubMonitoringEvent<
  T extends {
    message?: string;
    request?: unknown;
    user?: unknown;
    breadcrumbs?: unknown;
    extra?: unknown;
    contexts?: unknown;
    exception?: unknown;
    tags?: unknown;
    transaction?: unknown;
  },
>(event: T): T {
  return {
    ...event,
    message: "Encore application error",
    request: undefined,
    user: undefined,
    breadcrumbs: undefined,
    extra: undefined,
    contexts: undefined,
    exception: undefined,
    tags: undefined,
    transaction: undefined,
  };
}
export function safeFunnelPath(path: string) {
  if (path === "/app/artists") return "search";
  if (/^\/app\/artists\/[^/]+$/.test(path)) return "artist_profile";
  return null;
}
