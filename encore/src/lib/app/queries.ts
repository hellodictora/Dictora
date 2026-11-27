import { queryOptions } from "@tanstack/react-query";
import { getActivity, getAppContext, getCatalog, getArtist, getOpsSummary } from "./data.functions";
export const accountQuery = () =>
  queryOptions({ queryKey: ["encore", "account"], queryFn: () => getAppContext() });
export const catalogQuery = () =>
  queryOptions({ queryKey: ["encore", "catalog"], queryFn: () => getCatalog() });
export const activityQuery = () =>
  queryOptions({ queryKey: ["encore", "activity"], queryFn: () => getActivity() });
export const artistQuery = (slug: string) =>
  queryOptions({
    queryKey: ["encore", "artist", slug],
    queryFn: () => getArtist({ data: { slug } }),
  });
export const opsQuery = () =>
  queryOptions({ queryKey: ["encore", "ops"], queryFn: () => getOpsSummary() });
