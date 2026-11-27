import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { accountQuery } from "@/lib/app/queries";
import { profitQuery } from "@/lib/app/profit.queries";
import { profitAction } from "@/lib/app/profit.functions";
import type { ProfitAction } from "@/lib/app/profit";
export function useProfit() {
  const { data: account } = useSuspenseQuery(accountQuery());
  return useSuspenseQuery(profitQuery(account.userId));
}
export function useProfitAction() {
  const { data: account } = useSuspenseQuery(accountQuery());
  const qc = useQueryClient();
  const call = useServerFn(profitAction);
  return useMutation({
    mutationFn: (input: { action: ProfitAction; payload: unknown }) => call({ data: input }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["encore", account.userId] }),
  });
}
