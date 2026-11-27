import { createFileRoute, Outlet } from "@tanstack/react-router";
export const Route = createFileRoute("/app/artists")({
  staticData: { sitemap: false },
  component: () => <Outlet />,
});
