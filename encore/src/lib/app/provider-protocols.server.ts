import { z } from "zod";
const encoder = new TextEncoder();
function base64UrlDecode(value: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error("Invalid signature.");
  const raw = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
export async function verifyMetaDeletion(signedRequest: string, secret: string) {
  if (!secret || signedRequest.length > 8192) throw new Error("Invalid signature.");
  const [signature, payload, ...extra] = signedRequest.split(".");
  if (!signature || !payload || extra.length) throw new Error("Invalid signature.");
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  if (
    !(await crypto.subtle.verify("HMAC", key, base64UrlDecode(signature), encoder.encode(payload)))
  )
    throw new Error("Invalid signature.");
  const data = z
    .object({ algorithm: z.literal("HMAC-SHA256"), user_id: z.string().regex(/^\d{1,100}$/) })
    .parse(JSON.parse(new TextDecoder().decode(base64UrlDecode(payload))));
  return data.user_id;
}
export const smsStopWords = new Set([
  "STOP",
  "STOPALL",
  "UNSUBSCRIBE",
  "CANCEL",
  "END",
  "QUIT",
  "REVOKE",
  "OPTOUT",
]);
export function inboundSmsAction(body: string) {
  const word = body.trim().toUpperCase();
  return smsStopWords.has(word) ? "stop" : word === "HELP" || word === "INFO" ? "help" : "message";
}
/** Twilio signs the configured external URL followed by sorted form parameters. Never use a connector key as this secret. */
export async function verifyTwilioWebhook(
  url: string,
  form: URLSearchParams,
  signature: string,
  authToken: string,
) {
  if (!authToken || !signature || signature.length > 256) return false;
  const payload =
    url +
    [...new Set(form.keys())]
      .sort()
      .map((key) =>
        form
          .getAll(key)
          .sort()
          .map((value) => key + value)
          .join(""),
      )
      .join("");
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(authToken),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["verify"],
  );
  try {
    return await crypto.subtle.verify(
      "HMAC",
      key,
      Uint8Array.from(atob(signature), (c) => c.charCodeAt(0)),
      encoder.encode(payload),
    );
  } catch {
    return false;
  }
}
export const calendarEventSchema = z.object({
  id: z.string().min(1).max(1024),
  status: z.enum(["confirmed", "tentative", "cancelled"]).default("confirmed"),
  start: z.object({
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    dateTime: z.string().datetime({ offset: true }).optional(),
  }),
  end: z.object({
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    dateTime: z.string().datetime({ offset: true }).optional(),
  }),
  extendedProperties: z.object({ private: z.record(z.string()) }).optional(),
});
export function externalCalendarBlock(value: unknown) {
  const e = calendarEventSchema.parse(value);
  if (e.status === "cancelled" || e.extendedProperties?.private["encore_booking"]) return null;
  if (e.start.date && e.end.date) {
    if (e.end.date <= e.start.date) throw new Error("Invalid calendar interval.");
    return { externalId: e.id, startDate: e.start.date, endDateExclusive: e.end.date };
  }
  if (
    e.start.dateTime &&
    e.end.dateTime &&
    Date.parse(e.end.dateTime) > Date.parse(e.start.dateTime)
  )
    return { externalId: e.id, startsAt: e.start.dateTime, endsAt: e.end.dateTime };
  throw new Error("Invalid calendar interval.");
}
export const tiktokVideoSchema = z.object({
  id: z.string().regex(/^\d{1,100}$/),
  title: z.string().max(1000).optional(),
  share_url: z.string().url().max(2048),
});
export function selectedTikTokVideos(videos: unknown, ids: string[]) {
  const parsed = z.array(tiktokVideoSchema).max(100).parse(videos);
  return parsed
    .filter((v) => ids.includes(v.id))
    .map((v) => {
      const u = new URL(v.share_url);
      if (
        u.protocol !== "https:" ||
        !["www.tiktok.com", "tiktok.com"].includes(u.hostname) ||
        u.username ||
        u.password
      )
        throw new Error("Invalid TikTok media link.");
      return { externalId: v.id, title: v.title || "TikTok performance", url: u.href };
    });
}
