import { describe, it, expect } from "vitest";
import { eventPlanningSchema } from "./event-planning";
import { nvidiaStateForStatus } from "./encore-ai";

const event = {
  eventType: "Wedding",
  date: "2026-11-21",
  venue: "Marigny courtyard",
  preferences: "Jazz, 80 guests, accessible entry",
};
describe("Personalized event inputs", () => {
  for (const field of ["eventType", "date", "venue", "preferences"] as const) {
    it(`requires ${field}`, () =>
      expect(eventPlanningSchema.safeParse({ ...event, [field]: "" }).success).toBe(false));
  }
  it("preserves all supplied event details", () =>
    expect(eventPlanningSchema.parse(event)).toEqual(event));
  it("rejects invalid calendar dates", () =>
    expect(eventPlanningSchema.safeParse({ ...event, date: "2026-02-30" }).success).toBe(false));
});
describe("Safe NVIDIA connection states", () => {
  for (const status of [401, 403])
    it(`identifies authentication failure ${status}`, () =>
      expect(nvidiaStateForStatus(status)).toBe("authentication"));
  for (const status of [404, 410])
    it(`identifies model failure ${status}`, () =>
      expect(nvidiaStateForStatus(status)).toBe("model_unavailable"));
});
