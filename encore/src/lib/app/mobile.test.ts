import { describe, expect, it } from "vitest";
import { bookingCalendar, deletionSchema, deviceSchema, defaultPushPreferences } from "./mobile";
describe("mobile account and calendar rules", () => {
  it("requires DELETE and a password for account closure", () => {
    expect(deletionSchema.safeParse({ confirmation: "DELETE", password: "secret" }).success).toBe(
      true,
    );
    expect(deletionSchema.safeParse({ confirmation: "delete", password: "" }).success).toBe(false);
  });
  it("limits device tokens and accepts only native platforms", () => {
    const input = {
      installationId: "00000000-0000-4000-8000-000000000001",
      platform: "ios",
      token: "a".repeat(20),
      enabled: true,
      preferences: defaultPushPreferences(),
    };
    expect(deviceSchema.safeParse(input).success).toBe(true);
    expect(deviceSchema.safeParse({ ...input, platform: "web" }).success).toBe(false);
    expect(deviceSchema.safeParse({ ...input, token: "a".repeat(4097) }).success).toBe(false);
  });
  it("exports confirmed bookings only and escapes calendar fields", () => {
    const input = {
      id: "booking",
      status: "confirmed",
      date: "2026-12-01",
      time: "18:30",
      durationHours: 2,
      title: "Jazz, brunch",
      venue: "Venue\nHall",
    };
    const ics = bookingCalendar(input);
    expect(ics).toContain("DTSTART;TZID=America/Chicago:20261201T183000");
    expect(ics).toContain("DURATION:PT120M");
    expect(ics).toContain("SUMMARY:Jazz\\, brunch");
    expect(ics).toContain("LOCATION:Venue\\nHall");
    expect(() => bookingCalendar({ ...input, status: "requested" })).toThrow("Only confirmed");
    expect(() => bookingCalendar({ ...input, date: "2026-02-30" })).toThrow("must be confirmed");
    expect(() => bookingCalendar({ ...input, time: "25:00" })).toThrow("must be confirmed");
  });
});
