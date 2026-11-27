import { z } from "zod";
export const notificationKinds = [
  "bookings",
  "contracts",
  "disputes",
  "reviews",
  "messages",
  "payments",
] as const;
export const preferenceSchema = z
  .object(
    Object.fromEntries(
      notificationKinds.map((k) => [k, z.object({ inApp: z.boolean(), email: z.boolean() })]),
    ),
  )
  .transform(
    (v) => v as Record<(typeof notificationKinds)[number], { inApp: boolean; email: boolean }>,
  );
export const defaultPreferences = () =>
  Object.fromEntries(notificationKinds.map((k) => [k, { inApp: true, email: false }])) as z.infer<
    typeof preferenceSchema
  >;
export const safeNotificationHref = (href: string) =>
  /^\/app(?:\/|\?|$)/.test(href) && !href.includes("\\") ? href : "/app/notifications";
const mark = z.object({
  type: z.enum(["bold", "italic", "strike", "code", "link"]),
  attrs: z
    .object({
      href: z
        .string()
        .max(2000)
        .refine((v) => /^https:\/\//.test(v) || /^\/app\//.test(v)),
      target: z.string().optional(),
      rel: z.string().optional(),
      class: z.string().nullable().optional(),
    })
    .optional(),
});
export type JournalNode = {
  type: string;
  text?: string | undefined;
  attrs?: { level?: number | undefined; start?: number | undefined } | undefined;
  marks?: z.infer<typeof mark>[] | undefined;
  content?: JournalNode[] | undefined;
};
export const journalNodeSchema: z.ZodType<JournalNode> = z.lazy(() =>
  z.object({
    type: z.enum([
      "doc",
      "paragraph",
      "heading",
      "text",
      "bulletList",
      "orderedList",
      "listItem",
      "blockquote",
      "hardBreak",
      "horizontalRule",
    ]),
    text: z.string().max(20000).optional(),
    attrs: z
      .object({
        level: z.number().int().min(1).max(3).optional(),
        start: z.number().int().min(1).optional(),
      })
      .optional(),
    marks: z.array(mark).max(5).optional(),
    content: z.array(journalNodeSchema).max(500).optional(),
  }),
);
export const articleSchema = z
  .object({
    id: z.string().uuid().optional(),
    title: z.string().trim().min(3).max(200),
    slug: z
      .string()
      .max(160)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    excerpt: z.string().trim().max(600),
    content: journalNodeSchema.refine((v) => JSON.stringify(v).length <= 100000),
    content_type: z.enum(["neighborhood", "event-planning", "artist-spotlight"]),
    status: z.enum(["draft", "scheduled", "published"]),
    publish_at: z.string().datetime().nullable(),
    cover_path: z.string().max(400).nullable(),
    cover_alt: z.string().max(300),
    artist_id: z.string().uuid().nullable(),
  })
  .superRefine((v, ctx) => {
    if (v.status !== "draft" && (!v.publish_at || v.excerpt.length < 10))
      ctx.addIssue({ code: "custom", message: "Add a publication date and excerpt." });
    if (v.status === "scheduled" && v.publish_at && Date.parse(v.publish_at) <= Date.now())
      ctx.addIssue({ code: "custom", message: "Choose a future publication date." });
    if (v.content_type === "artist-spotlight" && v.status !== "draft" && !v.artist_id)
      ctx.addIssue({ code: "custom", message: "Choose an artist for this spotlight." });
  });
export function isPublicArticle(
  a: { status: string; publish_at: string | null; example: boolean },
  now = Date.now(),
) {
  return (
    !a.example &&
    ["published", "scheduled"].includes(a.status) &&
    Boolean(a.publish_at && Date.parse(a.publish_at) <= now)
  );
}
export const paymentActivationMessage = "Payments activate when Stripe is connected.";
