import { expect, it } from "vitest";
import { canRecordEventDay, eventDaySchema } from "./event-day";
it("event day never changes unconfirmed bookings", () =>
  expect(canRecordEventDay("started", "quoted", true, false, false)).toBe(false));
it("only artists record performance start", () => {
  expect(canRecordEventDay("started", "confirmed", true, false, false)).toBe(true);
  expect(canRecordEventDay("started", "confirmed", false, true, true)).toBe(false);
});
it("only clients confirm performance", () => {
  expect(canRecordEventDay("client_confirmed", "confirmed", false, true, false)).toBe(true);
  expect(canRecordEventDay("client_confirmed", "confirmed", true, false, true)).toBe(false);
});
it("unrelated users cannot request help", () =>
  expect(canRecordEventDay("help_requested", "confirmed", false, false, false)).toBe(false));
it("limits incident notes to 2000 characters", () =>
  expect(
    eventDaySchema.safeParse({
      bookingId: "00000000-0000-4000-8000-000000000001",
      kind: "incident",
      note: "x".repeat(2001),
    }).success,
  ).toBe(false));
