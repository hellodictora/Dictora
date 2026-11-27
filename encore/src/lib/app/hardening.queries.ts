import { queryOptions } from "@tanstack/react-query";
import { getOpsHealth } from "./hardening.functions";
export const healthQuery = (userId: string) =>
  queryOptions({
    queryKey: ["encore", userId, "health"],
    queryFn: () => getOpsHealth(),
    refetchInterval: 30000,
  });
