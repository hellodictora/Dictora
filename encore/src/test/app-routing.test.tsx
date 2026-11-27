import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
  it("keeps catalog browsing public and private actions beneath the auth gate", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/").some((match) => match.routeId === "/_authenticated")).toBe(
      false,
    );
    for (const path of [
      "/app/bookings",
      "/app/support",
      "/app/events",
      "/app/profit",
      "/app/gigs",
      "/app/messages",
      "/app/account",
      "/app/artist",
      "/app/ops",
      "/app/contracts",
      "/app/notifications",
      "/app/journal-manage",
      "/app/disputes",
      "/app/wishlists",
    ]) {
      const matches = router.matchRoutes(path);
      expect(matches.some((match) => match.routeId === "/_authenticated")).toBe(true);
      expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
    }
    for (const path of [
      "/auth",
      "/reset-password",
      "/app",
      "/app/artists",
      "/app/artists/marlo",
      "/app/journal",
      "/app/journal/reviewed-story",
      "/app/legal/terms",
      "/app/legal/privacy",
      "/app/legal/artist-agreement",
      "/app/legal/cancellation",
      "/app/legal/cookies",
    ]) {
      expect(router.matchRoutes(path).some((match) => match.routeId === "/_authenticated")).toBe(
        false,
      );
    }
  });
});
