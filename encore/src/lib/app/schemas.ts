import { z } from "zod";
export const appRoleSchema = z.enum(["client", "artist", "ops", "attorney"]);
export type AppRole = z.infer<typeof appRoleSchema>;
export const signupSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(128),
  displayName: z.string().trim().min(1).max(100),
  accountType: z.enum(["client", "artist"]),
});
export const signupConsentSchema = signupSchema
  .extend({
    legalAcknowledged: z.literal(true),
    privacyAcknowledged: z.literal(true),
    artistAcknowledged: z.boolean(),
  })
  .refine(
    (v) => v.accountType !== "artist" || v.artistAcknowledged,
    "Please acknowledge the draft Artist Agreement.",
  );
export const profileSchema = z.object({ display_name: z.string().trim().min(1).max(100) });
export const grantRoleSchema = z.object({ userId: z.string().uuid(), role: appRoleSchema });
export const bookingStates = [
  "requested",
  "quoted",
  "accepted",
  "contract_pending",
  "attorney_review",
  "signed",
  "paid_deposit",
  "confirmed",
  "completed",
  "cancelled",
] as const;
export function canTransition(
  from: (typeof bookingStates)[number],
  to: (typeof bookingStates)[number],
) {
  if (from === "completed" || from === "cancelled") return false;
  if (to === "cancelled") return true;
  return bookingStates.indexOf(to) === bookingStates.indexOf(from) + 1;
}
export const priceSchema = z
  .object({
    artistRate: z.number().nonnegative(),
    encoreFee: z.number().nonnegative(),
    attorneyFee: z.number().nonnegative(),
    tax: z.number().nonnegative(),
    travel: z.number().nonnegative(),
  })
  .refine((v) => v.attorneyFee <= v.artistRate, "Attorney fee cannot exceed artist rate");
export function bookingPrice(input: z.infer<typeof priceSchema>) {
  const p = priceSchema.parse(input);
  return {
    total: p.artistRate + p.encoreFee + p.tax + p.travel,
    artistPayout: p.artistRate - p.attorneyFee,
  };
}
export function appHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} — Encore` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} — Encore` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
