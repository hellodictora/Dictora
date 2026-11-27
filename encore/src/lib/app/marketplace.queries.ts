import { queryOptions } from "@tanstack/react-query";
import { getMarketplace } from "./marketplace.functions";
export const marketQuery = (userId: string) =>
  queryOptions({ queryKey: ["encore", userId, "marketplace"], queryFn: () => getMarketplace() });
export type MarketData = Awaited<ReturnType<typeof getMarketplace>>;
