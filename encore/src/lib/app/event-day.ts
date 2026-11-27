import { z } from "zod";
export const eventDayKinds = [
  "on_my_way",
  "arrived",
  "started",
  "ended",
  "client_confirmed",
  "incident",
  "help_requested",
] as const;
export const eventDaySchema = z.object({
  bookingId: z.string().uuid(),
  kind: z.enum(eventDayKinds),
  note: z.string().trim().max(2000).default(""),
});
export function canRecordEventDay(
  kind: string,
  status: string,
  isArtist: boolean,
  isClient: boolean,
  isOps: boolean,
) {
  if (status !== "confirmed") return false;
  if (["on_my_way", "arrived", "started", "ended"].includes(kind)) return isArtist;
  if (kind === "client_confirmed") return isClient;
  return ["incident", "help_requested"].includes(kind) && (isArtist || isClient || isOps);
}
