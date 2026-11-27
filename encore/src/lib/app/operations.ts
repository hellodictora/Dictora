import { z } from "zod";
export const caseKinds = [
  "late",
  "no_show",
  "client_cancel",
  "artist_cancel",
  "force_majeure",
  "venue_time",
  "overtime",
  "damage",
  "reschedule",
  "safety",
  "support",
  "tip",
] as const;
export const policyKeys = [
  "late_minutes",
  "no_show_minutes",
  "cancellation_tiers",
  "artist_cancellation_penalty",
  "force_majeure_terms",
  "overtime_rate",
  "overtime_increment_minutes",
  "sla_first_response_minutes",
  "sla_resolution_minutes",
  "risk_threshold",
  "risk_weights",
  "reliability_weights",
  "geofence_radius_metres",
  "replacement_policy",
  "damage_policy",
  "overtime_terms",
  "sla_business_hours",
  "sla_severity_targets",
  "score_min_samples",
  "sanction_rules",
] as const;
export const operationSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("open"),
    data: z.object({
      bookingId: z.string().uuid().optional(),
      kind: z.enum(caseKinds),
      subject: z.string().trim().min(1).max(160),
      description: z.string().trim().min(1).max(4000),
      proposal: z
        .object({
          date: z.string().datetime().optional(),
          venue: z.string().max(500).optional(),
          minutes: z.number().int().min(1).max(1440).optional(),
          amount: z.number().positive().max(100000).optional(),
          replacementArtistId: z.string().uuid().optional(),
        })
        .default({}),
    }),
  }),
  z.object({
    action: z.enum(["reply", "approve", "decline", "assign", "resolve", "review", "evidence"]),
    data: z.object({
      caseId: z.string().uuid(),
      note: z.string().trim().max(4000).default(""),
      assignee: z.string().uuid().optional(),
    }),
  }),
  z.object({ action: z.enum(["block", "unblock"]), data: z.object({ userId: z.string().uuid() }) }),
  z.object({
    action: z.literal("policy"),
    data: z.object({
      values: z.record(
        z.enum(policyKeys),
        z.union([z.number().nonnegative().max(1000000), z.string().max(2000), z.null()]),
      ),
    }),
  }),
  z.object({
    action: z.literal("risk_review"),
    data: z.object({
      userId: z.string().uuid(),
      category: z.enum(["reliability", "risk", "review_hold", "duplicate_review"]),
      adjustment: z.number().min(-100).max(100).nullable(),
      reason: z.string().trim().min(1).max(2000),
      caseId: z.string().uuid(),
      supersedes: z.string().uuid().optional(),
    }),
  }),
]);
export const governanceSchema = z.object({
  action: z.enum(["severity", "appeal", "decide_appeal", "sanction"]),
  data: z.object({
    caseId: z.string().uuid().optional(),
    reviewId: z.string().uuid().optional(),
    appealId: z.string().uuid().optional(),
    userId: z.string().uuid().optional(),
    severity: z.enum(["low", "normal", "high", "urgent"]).optional(),
    decision: z
      .enum(["upheld", "corrected", "restrict_new_requests", "restrict_new_messages", "release"])
      .optional(),
    adjustment: z.number().min(-100).max(100).optional(),
    reason: z.string().trim().min(5).max(2000).optional(),
  }),
});
export function slaState(created: string, responseMinutes: number | null, now: number) {
  if (responseMinutes === null) return { state: "pending", due: null };
  const due = new Date(created).getTime() + responseMinutes * 60000;
  return { state: now > due ? "overdue" : "within_target", due };
}
export function supportClocks(
  created: string,
  response: string | null,
  resolved: string | null,
  first: number | null,
  resolution: number | null,
  now: number,
) {
  return {
    response: response ? { state: "answered", due: null } : slaState(created, first, now),
    resolution: resolved ? { state: "resolved", due: null } : slaState(created, resolution, now),
  };
}
export function activeReviews<T extends { id: string; supersedes: string | null }>(reviews: T[]) {
  const replaced = new Set(reviews.map((r) => r.supersedes).filter(Boolean));
  return reviews.filter((r) => !replaced.has(r.id));
}
export function weightedSignal(
  counts: Record<string, number>,
  weights: Record<string, number> | null,
) {
  if (!weights) return null;
  return Object.entries(weights).reduce(
    (total, [key, weight]) => total + (counts[key] ?? 0) * weight,
    0,
  );
}
export function tipAllocation(amount: number) {
  return {
    artist: Math.round(amount * 100) / 100,
    encoreFee: 0,
    activation: "stripe_pending" as const,
  };
}
export function configuredWeights(value: unknown): Record<string, number> | null {
  if (typeof value !== "string") return null;
  try {
    const parsed = z
      .record(z.string().max(40), z.number().min(-100).max(100))
      .parse(JSON.parse(value));
    return Object.keys(parsed).length ? parsed : null;
  } catch {
    return null;
  }
}
export function scrubSupportContext(value: string) {
  return value
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email removed]")
    .replace(/\+?\d[\d\s().-]{7,}\d/g, "[phone removed]")
    .replace(/https?:\/\/\S+/g, "[link removed]");
}
export const caseLabels: Record<(typeof caseKinds)[number], string> = {
  late: "Running late",
  no_show: "No-show / replacement",
  client_cancel: "Client cancellation",
  artist_cancel: "Artist cancellation",
  force_majeure: "Weather / force majeure",
  venue_time: "Venue / time change",
  overtime: "Overtime",
  damage: "Damage / incident",
  reschedule: "Reschedule",
  safety: "Safety report",
  support: "Support ticket",
  tip: "Post-event tip",
};
