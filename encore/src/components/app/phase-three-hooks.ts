import { queryOptions, useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { accountQuery } from "@/lib/app/queries";
import { getPhaseThree, getPhaseOps, phaseThreeAction } from "@/lib/app/phase-three.functions";
import type { PhaseAction } from "@/lib/app/phase-three";
export const phaseQuery = (userId: string) =>
  queryOptions({ queryKey: ["encore", userId, "phase3"], queryFn: () => getPhaseThree() });
export const phaseOpsQuery = (userId: string) =>
  queryOptions({ queryKey: ["encore", userId, "phase3-ops"], queryFn: () => getPhaseOps() });
export function usePhaseThree() {
  const { data } = useSuspenseQuery(accountQuery());
  return useSuspenseQuery(phaseQuery(data.userId));
}
export function usePhaseOps() {
  const { data } = useSuspenseQuery(accountQuery());
  return useSuspenseQuery(phaseOpsQuery(data.userId));
}
export function usePhaseAction() {
  const call = useServerFn(phaseThreeAction);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { action: PhaseAction; payload: unknown }) => call({ data: input }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["encore"] }),
  });
}
