import { z } from "zod";

export const aiTasks = {
  booking: {
    role: "client",
    label: "Event & artist matches",
    placeholder: "Event type, date, neighborhood, guest count, budget and music preferences…",
  },
  bio: {
    role: "artist",
    label: "Profile bio",
    placeholder: "Artist name, genres, experience and what makes your shows special…",
  },
  bid: {
    role: "artist",
    label: "Gig bid response",
    placeholder: "Client request, your proposed package, rate and any questions…",
  },
  bookings: {
    role: "ops",
    label: "Booking summary",
    placeholder: "Paste booking details, messages and outstanding actions…",
  },
  contract: {
    role: "ops",
    label: "Contract summary",
    placeholder: "Paste the contract or clauses to summarize…",
  },
  attorney: {
    role: "ops",
    label: "Attorney review brief",
    placeholder: "Paste contract clauses and redlines for attorney review…",
  },
} as const;
export type AiTask = keyof typeof aiTasks;
export type AiRole = "client" | "artist" | "ops";
export const aiInputSchema = z.object({
  task: z.enum(["booking", "bio", "bid", "bookings", "contract", "attorney"]),
  prompt: z.string().trim().min(1).max(16000),
  context: z.string().max(24000).optional(),
});
export type AiInput = z.infer<typeof aiInputSchema>;
export type NvidiaState =
  | "ready"
  | "missing_key"
  | "authentication"
  | "model_unavailable"
  | "rate_limited"
  | "timeout"
  | "unreachable"
  | "error";
export type AiResult =
  { ok: true; text: string } | { ok: false; error: string; status?: NvidiaState };
export function nvidiaStateForStatus(status: number): NvidiaState {
  if (status === 401 || status === 403) return "authentication";
  if (status === 404 || status === 410) return "model_unavailable";
  if (status === 429) return "rate_limited";
  if (status === 408 || status === 504) return "timeout";
  return "error";
}
export function roleForDesign(name: string): AiRole {
  if (/Artist/.test(name)) return "artist";
  if (/Ops|Partner/.test(name)) return "ops";
  return "client";
}
export function defaultTask(role: AiRole): AiTask {
  return role === "artist" ? "bio" : role === "ops" ? "bookings" : "booking";
}
