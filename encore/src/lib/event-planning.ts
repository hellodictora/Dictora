import { z } from "zod";

export const eventPlanningSchema = z.object({
  eventType: z.string().trim().min(1).max(120),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((value) => {
      const parsed = new Date(`${value}T12:00:00Z`);
      return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
    }, "Enter a valid event date."),
  venue: z.string().trim().min(1).max(300),
  preferences: z.string().trim().min(1).max(4000),
});
export const checklistSchema = z.object({
  title: z.string(),
  items: z.array(z.object({ task: z.string(), timing: z.string(), detail: z.string() })),
  questions: z.array(z.string()),
});
export type PlanningInput = z.infer<typeof eventPlanningSchema>;
export type PlanningChecklist = z.infer<typeof checklistSchema>;
export type PlanningResult =
  { ok: true; checklist: PlanningChecklist } | { ok: false; error: string };
