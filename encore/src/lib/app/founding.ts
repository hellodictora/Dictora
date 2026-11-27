import { z } from "zod";
const id = z.string().uuid();
const https = z
  .string()
  .trim()
  .max(2000)
  .url()
  .refine((s) => s.startsWith("https://"), "Use an HTTPS link.");
export const foundingSchemas = {
  apply: z
    .object({
      stageName: z.string().trim().min(1).max(100),
      category: z.string().min(1).max(100),
      neighborhood: z.string().trim().min(1).max(100),
      links: z.array(https).max(8),
      sampleUrl: https,
      contact: z.string().trim().min(3).max(255),
      artistId: id.nullable(),
      evidence: z.string().trim().max(4000),
      inviteCode: z
        .string()
        .trim()
        .max(24)
        .regex(/^([A-Fa-f0-9]{24})?$/),
    })
    .superRefine((v, c) => {
      if (v.artistId && v.evidence.length < 10)
        c.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["evidence"],
          message: "Add ownership evidence (at least 10 characters).",
        });
    }),
  decide: z.object({ id, decision: z.enum(["approved", "rejected"]), notes: z.string().max(4000) }),
  invite: z.object({
    label: z.string().trim().min(1).max(100),
    maxUses: z.number().int().min(1).max(100),
  }),
  invite_disable: z.object({ id }),
  fee: z.object({ percent: z.number().min(0).max(100).nullable() }),
};
export const foundingPublicSchema = z.object({
  filled: z.number(),
  remaining: z.number(),
  feePercent: z.number().nullable(),
  artists: z.array(z.object({ artistId: id, slot: z.number() })),
});
export function foundingFee(
  standard: number | null,
  reduced: number | null,
  expires: string | null,
  at: Date,
) {
  return standard != null && reduced != null && expires && new Date(expires) > at
    ? Math.min(standard, reduced)
    : standard;
}
export function foundingChecklist(
  artist: { bio?: string; media?: unknown; packages?: unknown[] } | undefined,
  availability: number,
) {
  return [
    {
      label: "Complete profile and photos",
      done: Boolean(artist?.bio && Array.isArray(artist.media) && artist.media.length),
    },
    { label: "Add packages", done: Boolean(artist?.packages?.length) },
    { label: "Set availability", done: availability > 0 },
    { label: "Connect payouts — coming at launch", done: false },
  ];
}
