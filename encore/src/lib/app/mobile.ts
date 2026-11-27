import { z } from "zod";
import { notificationKinds } from "./phase-four";
export const pushPreferencesSchema = z.object({
  bookings: z.boolean(),
  contracts: z.boolean(),
  disputes: z.boolean(),
  reviews: z.boolean(),
  messages: z.boolean(),
  payments: z.boolean(),
});
export const defaultPushPreferences = () =>
  Object.fromEntries(notificationKinds.map((k) => [k, true])) as z.infer<
    typeof pushPreferencesSchema
  >;
export const deviceSchema = z.object({
  installationId: z.string().uuid(),
  platform: z.enum(["ios", "android"]),
  token: z.string().min(16).max(4096),
  enabled: z.boolean(),
  preferences: pushPreferencesSchema,
});
export const deletionSchema = z.object({
  confirmation: z.literal("DELETE"),
  password: z.string().min(1).max(128),
});

const escapeIcs = (v: string) =>
  v.replaceAll("\\", "\\\\").replaceAll("\n", "\\n").replaceAll(",", "\\,").replaceAll(";", "\\;");
export function bookingCalendar(input: {
  id: string;
  status: string;
  date: string;
  time: string;
  durationHours: number;
  title: string;
  venue: string;
}) {
  if (input.status !== "confirmed")
    throw new Error("Only confirmed bookings can be added to your calendar.");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(input.date) ||
    !/^\d{2}:\d{2}$/.test(input.time) ||
    !Number.isFinite(input.durationHours) ||
    input.durationHours <= 0
  )
    throw new Error("Booking date, time and duration must be confirmed.");
  const date = input.date.replaceAll("-", "");
  const parsedDate = new Date(`${input.date}T00:00:00Z`);
  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== input.date ||
    Number(input.time.slice(0, 2)) > 23 ||
    Number(input.time.slice(3)) > 59 ||
    input.durationHours > 168
  )
    throw new Error("Booking date, time and duration must be confirmed.");
  const time = input.time.replace(":", "") + "00";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Encore//Confirmed bookings//EN",
    "BEGIN:VEVENT",
    `UID:${input.id}@encore`,
    `DTSTAMP:${new Date()
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "")}`,
    `DTSTART;TZID=America/Chicago:${date}T${time}`,
    `DURATION:PT${Math.round(input.durationHours * 60)}M`,
    `SUMMARY:${escapeIcs(input.title)}`,
    `LOCATION:${escapeIcs(input.venue)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return (
    lines
      .map((line) => {
        // RFC 5545 folds UTF-8 lines on octet boundaries without splitting characters.
        const parts: string[] = [];
        let part = "";
        let size = 0;
        for (const c of line) {
          const n = new TextEncoder().encode(c).length;
          if (size + n > 73) {
            parts.push(part);
            part = " ";
            size = 1;
          }
          part += c;
          size += n;
        }
        parts.push(part);
        return parts.join("\r\n");
      })
      .join("\r\n") + "\r\n"
  );
}
