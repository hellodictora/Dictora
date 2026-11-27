import { z } from "zod";
const id = z.string().uuid();
const notes = z.string().trim().max(4000);
const money = z.number().min(0).max(1000000).nullable();
export const policySchema = z.object({
  feePercent: z.number().min(0).max(100).nullable(),
  flatFee: money,
  taxPercent: z.number().min(0).max(100).nullable(),
  attorneyFee: money,
  depositPercent: z.number().min(0).max(100).nullable(),
  travelRule: notes,
  cancellation: notes,
  rider: notes,
  liability: notes,
  confirmed: z.boolean(),
});
export const applicationSchema = z.object({
  stageName: z.string().trim().max(100),
  category: z.string().min(1).max(100),
  bio: z.string().max(10000),
  neighborhood: z.string().max(100),
  travelRadius: z.number().int().min(0).max(1000),
  bufferMinutes: z.number().int().min(0).max(1440),
  media: z.array(z.object({ path: z.string().max(500), src: z.string().max(2000) })).max(20),
  packages: z
    .array(
      z.object({
        name: z.string().max(100),
        price: z.number().min(0).max(1000000),
        duration: z.number().min(0.25).max(72),
        priceUnit: z.enum(["event", "guest"]),
        inclusions: z.array(z.string().max(500)).max(50),
        addOns: z
          .array(z.object({ name: z.string().max(100), price: z.number().min(0).max(1000000) }))
          .max(30),
      }),
    )
    .max(20),
  submit: z.boolean(),
  step: z.number().int().min(0).max(3).optional(),
});
export const phaseThreeSchemas = {
  remove_document: z.object({ id }),
  market_intervene: z.object({
    entity: z.enum(["gig", "bid"]),
    id,
    kind: z.enum(["cancel", "reassign", "message"]),
    artistId: id.optional(),
    notes: notes.min(5),
  }),
  application: applicationSchema,
  document: z.object({ path: z.string(), kind: z.enum(["id", "insurance"]) }),
  claim: z.object({ artistId: id, evidence: notes.min(10) }),
  claim_decide: z.object({ id, decision: z.enum(["approved", "rejected"]), notes }),
  application_decide: z.object({ id, decision: z.enum(["approved", "rejected"]), notes }),
  availability: z.object({
    startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    endsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    state: z.enum(["available", "blocked"]),
    weekday: z.number().int().min(0).max(6).nullable(),
    bufferMinutes: z.number().int().min(0).max(1440),
  }),
  policy: policySchema,
  template: z.object({ body: z.string().min(10).max(20000) }),
  assign: z.object({ id, attorneyId: id }),
  review_contract: z.object({
    id,
    version: z.number().int().positive(),
    decision: z.enum(["approved", "changes_requested", "redline"]),
    notes,
    body: z.string().max(20000).optional(),
  }),
  sign: z.object({
    id,
    version: z.number().int().positive(),
    typedName: z.string().trim().min(2).max(100),
    consent: z.literal(true),
  }),
  dispute: z.object({ bookingId: id, reason: notes.min(10), refundRequested: money }),
  evidence: z.object({ id, path: z.string(), notes }),
  dispute_resolve: z.object({
    id,
    status: z.enum(["investigating", "resolved", "closed"]),
    resolution: notes,
  }),
  flag: z.object({
    kind: z.enum(["review", "media", "message"]),
    targetId: id,
    reason: notes.min(5),
  }),
  moderate: z.object({ id, decision: z.enum(["dismissed", "removed"]), notes }),
  vip: z.object({
    userId: id,
    tier: z.enum(["Essential", "Signature", "Premier"]),
    perks: z.array(z.string().max(500)).max(30),
  }),
  intervene: z.object({
    bookingId: id,
    kind: z.enum(["cancel", "reassign", "message"]),
    artistId: id.optional(),
    notes: notes.min(5),
  }),
};
export type PhaseAction = keyof typeof phaseThreeSchemas;
export function safeReturnTo(value: unknown) {
  if (
    typeof value !== "string" ||
    !value.startsWith("/app") ||
    value.startsWith("//") ||
    /[\\\r\n]/.test(value)
  )
    return "/app";
  try {
    const url = new URL(value, "https://encore.invalid");
    return url.origin === "https://encore.invalid" ? url.pathname + url.search : "/app";
  } catch {
    return "/app";
  }
}
export function completeness(input: {
  stageName?: string;
  bio?: string;
  neighborhood?: string;
  category?: string;
  media?: unknown[];
  packages?: unknown[];
}) {
  return Math.round(
    ([
      Boolean(input.stageName),
      Boolean(input.bio && input.bio.length >= 50),
      Boolean(input.neighborhood),
      Boolean(input.category),
      Boolean(input.media?.length),
      Boolean(input.packages?.length),
    ].filter(Boolean).length /
      6) *
      100,
  );
}
