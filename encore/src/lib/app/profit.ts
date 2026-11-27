import { z } from "zod";
const id = z.string().uuid();
const percent = z.number().min(0).max(100).nullable();
const amount = z.number().min(0).max(1000000).nullable();
export const profitPolicySchema = z.object({
  clientServicePercent: percent,
  artistFeePercent: percent,
  proArtistFeePercent: percent,
  instantPayoutPercent: percent,
  minimumFee: amount,
  processingPercent: percent,
  processingFlat: amount,
  enabled: z.boolean(),
  attorneyBilling: z.enum(["deduct", "collect_remit"]),
  counselConfirmed: z.boolean(),
});
export const eventSchema = z.object({
  id: id.optional(),
  name: z.string().trim().min(1).max(100),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  venue: z.string().trim().min(1).max(500),
  guests: z.number().int().min(1).max(10000),
  preferences: z.string().max(4000),
  packageIds: z.array(id).min(1).max(20),
  rentalIds: z.array(id).max(20),
  companyId: id.nullable(),
  insurance: z.boolean(),
  referralCode: z.string().max(40),
});
export const profitSchemas = {
  event_save: eventSchema,
  event_request: z.object({ id, token: id }),
  book_again: z.object({ bookingId: id }),
  bundle_save: z.object({
    name: z.string().trim().min(1).max(150),
    description: z.string().max(2000),
    packageIds: z.array(id).min(2).max(20),
    published: z.boolean(),
  }),
  bundle_publish: z.object({ id, published: z.boolean() }),
  interest: z.object({ plan: z.enum(["Essential", "Signature", "Premier", "Artist Pro"]) }),
  company_create: z.object({ name: z.string().trim().min(1).max(150) }),
  company_member: z.object({ id, userId: id }),
  company_remove: z.object({ id, userId: id }),
  company_approve: z.object({ id, approved: z.boolean() }),
  partner_save: z.object({
    name: z.string().trim().min(1).max(150),
    kind: z.enum(["hotel", "planner", "venue", "rental"]),
    code: z.string().max(40),
    payoutPercent: percent,
    listing: z.string().max(2000),
    price: amount,
    published: z.boolean(),
  }),
  partner_update: z.object({ id, payoutPercent: percent, price: amount, published: z.boolean() }),
  reminder_update: z.object({
    id,
    enabled: z.boolean(),
    nextOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),
  profit_policy: profitPolicySchema,
  reminder: z.object({ bookingId: id, enabled: z.boolean() }),
};
export type ProfitAction = keyof typeof profitSchemas;
export const roundMoney = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export function profitEconomics(input: {
  rate: number;
  clientPercent: number | null;
  artistPercent: number | null;
  minimum: number | null;
  attorney: number | null;
  total: number | null;
  processingPercent: number | null;
  processingFlat: number | null;
}) {
  const clientFee =
    input.clientPercent == null
      ? null
      : Math.max(roundMoney((input.rate * input.clientPercent) / 100), input.minimum ?? 0);
  const artistFee =
    input.artistPercent == null ? null : roundMoney((input.rate * input.artistPercent) / 100);
  const revenue = clientFee == null || artistFee == null ? null : roundMoney(clientFee + artistFee);
  const processing =
    input.total == null || input.processingPercent == null || input.processingFlat == null
      ? null
      : roundMoney((input.total * input.processingPercent) / 100 + input.processingFlat);
  const payout =
    artistFee == null || input.attorney == null
      ? null
      : roundMoney(input.rate - artistFee - input.attorney);
  const takeRate =
    revenue == null || !input.total ? null : roundMoney((revenue / input.total) * 100);
  const provisionalPayout = artistFee == null ? null : roundMoney(input.rate - artistFee);
  return { clientFee, artistFee, revenue, processing, payout, takeRate, provisionalPayout };
}
export const hasActivePro = (rows: { active: boolean; expires_at: string }[], now = Date.now()) =>
  rows.some((r) => r.active && new Date(r.expires_at).getTime() > now);
export function maskContact(text: string) {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[contact hidden]")
    .replace(/\+?\d[\d ()\-.]{7,}\d/g, "[contact hidden]")
    .replace(/(?:paypal\.me|venmo\.com|cash\.app)\/\S+/gi, "[payment handle hidden]")
    .replace(
      /(?:(?:venmo|cashapp|cash app|paypal|zelle)[\s:/@-]*[A-Z0-9_$@.-]+|\$[A-Z][A-Z0-9_]{2,}|@[A-Z0-9_]{3,})/gi,
      "[payment handle hidden]",
    );
}
export const paidOnEncore = (status: string) =>
  ["paid_deposit", "confirmed", "completed"].includes(status);
