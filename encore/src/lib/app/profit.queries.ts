import { queryOptions } from "@tanstack/react-query";
import { getProfit } from "./profit.functions";
export const profitQuery = (userId: string) =>
  queryOptions({
    queryKey: ["encore", userId, "profit"],
    queryFn: () => getProfit(),
    staleTime: 30000,
  });
export type ProfitData = Awaited<ReturnType<typeof getProfit>>;
