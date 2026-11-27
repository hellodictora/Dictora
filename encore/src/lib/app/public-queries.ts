import { queryOptions } from "@tanstack/react-query";
import { getPublicBrowse } from "./public-catalog.functions";
export const browseQuery = () =>
  queryOptions({
    queryKey: ["encore", "public", "browse"],
    queryFn: () => getPublicBrowse(),
    staleTime: 60000,
  });
