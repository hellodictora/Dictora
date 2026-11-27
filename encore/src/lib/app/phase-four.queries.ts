import { queryOptions } from "@tanstack/react-query";
import {
  getNotificationCenter,
  getJournalWorkspace,
  getPublicJournal,
} from "./phase-four.functions";
export const notificationsQuery = (
  userId: string,
  offset = 0,
  cursor?: { time: string; id: string },
) =>
  queryOptions({
    queryKey: ["encore", userId, "notifications", offset, cursor],
    queryFn: () => getNotificationCenter({ data: { offset, cursor } }),
  });
export const journalWorkspaceQuery = (userId: string) =>
  queryOptions({
    queryKey: ["encore", userId, "journal-workspace"],
    queryFn: () => getJournalWorkspace(),
  });
export const journalQuery = () =>
  queryOptions({
    queryKey: ["encore", "public-journal"],
    queryFn: () => getPublicJournal(),
    staleTime: 0,
  });
