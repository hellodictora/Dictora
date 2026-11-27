import { queryOptions } from "@tanstack/react-query";
import { getOperations } from "./operations.functions";
export const operationsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["encore", userId, "operations-cases"],
    queryFn: () => getOperations(),
  });
