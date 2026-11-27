import { queryOptions } from "@tanstack/react-query";
import { getIntegrationWorkspace } from "./integrations.functions";
export const integrationWorkspaceQuery = (userId: string) =>
  queryOptions({
    queryKey: ["encore", "integrations", userId],
    queryFn: () => getIntegrationWorkspace(),
    staleTime: 30000,
  });
