import { queryOptions } from "@tanstack/react-query";
import { getFoundingPublic, getRecruitment } from "./founding.functions";
export const foundingQuery = () =>
  queryOptions({
    queryKey: ["encore", "founding-public"],
    queryFn: () => getFoundingPublic(),
    refetchInterval: 30000,
  });
export const recruitmentQuery = (userId: string) =>
  queryOptions({
    queryKey: ["encore", userId, "recruitment"],
    queryFn: () => getRecruitment(),
    refetchInterval: 30000,
  });
