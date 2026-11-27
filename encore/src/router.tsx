import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { AppError, AppNotFound } from "./components/app/states";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultErrorComponent: AppError,
    defaultNotFoundComponent: AppNotFound,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
