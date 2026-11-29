import { describe, expect, it } from "vitest";
import {
  confirmationCases,
  confirmBooking,
  emptyWorld,
  timeChangeAvailable,
  performanceRange,
  simultaneousConfirmation,
  temporaryHolds,
  type ConfirmationBooking,
} from "./booking-confirmation";

const artist = {
  artistId: "11111111-1111-4111-8111-111111111111",
  artistName: "Harbor Light Quartet",
  timeZone: "America/Chicago",
  bufferMinutes: 0,
};

function offer(patch: Partial<ConfirmationBooking> & Pick<ConfirmationBooking, "id" | "start" | "end">): ConfirmationBooking {
  return {
    guestId: patch.id,
    guestName: "Ada",
    date: "2027-06-12",
    status: "paid_deposit",
    conflict: null,
    ...artist,
    ...patch,
  };
}

describe("booking confirmation", () => {
  it("leaves the date open for two inquiries and keeps no hold", () => {
    const [sameDate] = confirmationCases();
    expect(sameDate?.calendar).toEqual([]);
    expect(sameDate?.holds).toEqual([]);
    expect(temporaryHolds(sameDate!.world)).toEqual([]);
    expect(sameDate?.guests.map((guest) => [guest.guestName, guest.statusLabel, guest.detail])).toEqual([
      ["Ada", "Request", "2027-06-12 · Time to be confirmed"],
      ["Bea", "Request", "2027-06-12 · Time to be confirmed"],
    ]);
  });

  it("confirms two performances on one date when the times do not overlap", () => {
    const split = confirmationCases()[1];
    expect(split?.calendar.map((item) => [item.guestName, item.label, item.state])).toEqual([
      ["Ada", "Jun 12, 2:00 PM–4:00 PM Central Time", "booked"],
      ["Bea", "Jun 12, 7:00 PM–9:00 PM Central Time", "booked"],
    ]);
    expect(split?.guests.map((guest) => [guest.guestName, guest.statusLabel])).toEqual([
      ["Ada", "Confirmed"],
      ["Bea", "Confirmed"],
    ]);
  });

  it("keeps the following morning closed when an overnight performance runs into it", () => {
    const overnight = confirmationCases()[2];
    expect(overnight?.calendar).toEqual([
      {
        bookingId: "30000000-0000-4000-8000-000000000001",
        guestName: "Ada",
        label: "Jun 12, 10:00 PM–Jun 13, 1:00 AM Central Time",
        state: "booked",
      },
    ]);
    expect(overnight?.guests).toEqual([
      {
        bookingId: "30000000-0000-4000-8000-000000000001",
        guestName: "Ada",
        artistName: "Harbor Light Quartet",
        statusLabel: "Confirmed",
        detail: "Jun 12, 10:00 PM–Jun 13, 1:00 AM Central Time",
        message: null,
        action: null,
      },
      {
        bookingId: "30000000-0000-4000-8000-000000000002",
        guestName: "Bea",
        artistName: "Harbor Light Quartet",
        statusLabel: "Deposit paid",
        detail: "Jun 13, 12:30 AM–2:00 AM Central Time",
        message: "This time is no longer open. Request another time.",
        action: "request-another-time",
      },
    ]);
  });

  it("lets one simultaneous confirm win and returns the same booking on retry", async () => {
    const race = await simultaneousConfirmation();
    const outcomes = race.results.map((result) => result.outcome).sort();
    expect(outcomes).toEqual(["confirmed", "taken"]);
    expect(race.calendar).toHaveLength(1);
    expect(race.calendar[0]).toMatchObject({
      bookingId: "40000000-0000-4000-8000-000000000001",
      guestName: "Ada",
      label: "Jun 12, 6:00 PM–8:00 PM Central Time",
      state: "booked",
    });
    expect(race.retry).toMatchObject({
      bookingId: "40000000-0000-4000-8000-000000000001",
      outcome: "same",
    });
    expect(race.world.calendar).toHaveLength(1);
    expect(race.guests.map((guest) => [guest.guestName, guest.statusLabel, guest.action])).toEqual([
      ["Ada", "Confirmed", null],
      ["Bea", "Deposit paid", "request-another-time"],
    ]);
    expect(race.holds).toEqual([]);
  });

  it("asks for the missing time and applies a buffer only when one is configured", () => {
    const dated = confirmBooking(
      {
        ...emptyWorld(),
        bookings: [offer({ id: "50000000-0000-4000-8000-000000000001", start: null, end: null, status: "paid_deposit" })],
      },
      "50000000-0000-4000-8000-000000000001",
      "50000000-0000-4000-8000-0000000000a1",
    );
    expect(dated.result.outcome).toBe("needs-time");
    expect(dated.world.calendar).toEqual([]);

    const plain = performanceRange({
      date: "2027-06-12",
      start: "14:00",
      end: "16:00",
      timeZone: "America/Chicago",
      bufferMinutes: 0,
    });
    const buffered = performanceRange({
      date: "2027-06-12",
      start: "14:00",
      end: "16:00",
      timeZone: "America/Chicago",
      bufferMinutes: 30,
    });
    if (!plain || !buffered) throw new Error("Expected a performance range.");
    expect(Date.parse(buffered.start)).toBe(Date.parse(plain.start) - 30 * 60_000);
    expect(Date.parse(buffered.end)).toBe(Date.parse(plain.end) + 30 * 60_000);

    const first = confirmBooking(
      {
        ...emptyWorld(),
        bookings: [
          offer({ id: "50000000-0000-4000-8000-000000000002", start: "14:00", end: "16:00", bufferMinutes: 30 }),
          offer({
            id: "50000000-0000-4000-8000-000000000003",
            guestName: "Bea",
            start: "16:15",
            end: "17:00",
            bufferMinutes: 30,
          }),
        ],
      },
      "50000000-0000-4000-8000-000000000002",
      "50000000-0000-4000-8000-0000000000b1",
    );
    const second = confirmBooking(first.world, "50000000-0000-4000-8000-000000000003", "50000000-0000-4000-8000-0000000000c1");
    expect(second.result.outcome).toBe("taken");
  });

  it("does not let a different artist block the same clock time", () => {
    const first = confirmBooking(
      {
        ...emptyWorld(),
        bookings: [
          offer({ id: "60000000-0000-4000-8000-000000000001", start: "18:00", end: "20:00" }),
          offer({
            id: "60000000-0000-4000-8000-000000000002",
            artistId: "22222222-2222-4222-8222-222222222222",
            artistName: "Celeste Moreau",
            guestName: "Bea",
            start: "18:00",
            end: "20:00",
          }),
        ],
      },
      "60000000-0000-4000-8000-000000000001",
      "60000000-0000-4000-8000-0000000000a1",
    );
    const second = confirmBooking(first.world, "60000000-0000-4000-8000-000000000002", "60000000-0000-4000-8000-0000000000b1");
    expect(second.result.outcome).toBe("confirmed");
    expect(second.world.calendar).toHaveLength(2);
  });

  it("rechecks the calendar before a performance time can change", () => {
    const range = performanceRange({
      date: "2027-06-12",
      start: "18:00",
      end: "20:00",
      timeZone: "America/Chicago",
      bufferMinutes: 0,
    });
    const taken = timeChangeAvailable({
      bookingId: "harbor",
      artistId: artist.artistId,
      date: "2027-06-12",
      start: "19:00",
      end: "21:00",
      timeZone: "America/Chicago",
      bufferMinutes: 0,
      calendar: range
        ? [{ artistId: artist.artistId, bookingId: "other", start: range.start, end: range.end }]
        : [],
    });
    expect(taken.ok).toBe(false);
    const open = timeChangeAvailable({
      bookingId: "harbor",
      artistId: artist.artistId,
      date: "2027-06-12",
      start: "12:00",
      end: "14:00",
      timeZone: "America/Chicago",
      bufferMinutes: 0,
      calendar: range
        ? [{ artistId: artist.artistId, bookingId: "other", start: range.start, end: range.end }]
        : [],
    });
    expect(open.ok).toBe(true);
  });
});
