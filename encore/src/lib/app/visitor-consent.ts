import { z } from "zod";

export const visitorConsentSchema = z.object({
  version: z.literal(1),
  analytics: z.boolean(),
  marketing: z.boolean(),
});
export type VisitorConsent = z.infer<typeof visitorConsentSchema>;
const key = "encore-visitor-consent-v1";
export function readVisitorConsent(): VisitorConsent | null {
  try {
    const value = visitorConsentSchema.safeParse(JSON.parse(localStorage.getItem(key) || "null"));
    return value.success ? value.data : null;
  } catch {
    return null;
  }
}
export function writeVisitorConsent(value: VisitorConsent) {
  try {
    localStorage.setItem(key, JSON.stringify(visitorConsentSchema.parse(value)));
  } catch {
    // Storage denial never grants tracking consent.
  }
}
