import { queryOptions } from "@tanstack/react-query";
import { getPaymentReadiness } from "./payments.functions";
export const paymentsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["encore", userId, "payment-readiness"],
    queryFn: () => getPaymentReadiness(),
  });
