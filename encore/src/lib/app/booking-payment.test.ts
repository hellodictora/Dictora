import { describe, expect, it } from "vitest";
import {
  applyProviderEvent,
  beginCheckout,
  paymentCases,
  testEventSignature,
  type PaymentWorld,
} from "./booking-payment";

describe("test-mode booking payment", () => {
  it("runs the five checkout cases without a second deposit", () => {
    const cases = paymentCases();
    const paid = cases.find((item) => item.id === "paid");
    expect(paid?.before).toMatchObject({
      deposit: "$1,200.00",
      currency: "USD",
      balance: "$1,200.00",
      dueDate: "June 5, 2027",
      calendar: "Not reserved",
    });
    expect(paid?.pending?.guest).toBe("Payment pending. You can reopen this checkout.");
    expect(paid?.pending?.attemptCount).toBe(1);
    expect(paid?.result).toMatchObject({
      guest: "Deposit paid.",
      artist: "Booking confirmed.",
      calendar: "Reserved",
      receipt: true,
      attemptCount: 1,
    });

    const declined = cases.find((item) => item.id === "declined");
    expect(declined?.result.guest).toBe("The payment was declined.");
    expect(declined?.result.calendar).toBe("Not reserved");
    expect(declined?.result.artist).toBe("Waiting for the deposit.");
    expect(declined?.pending?.attemptId).toBe(declined?.result.attemptId);
    expect(declined?.pending?.attemptCount).toBe(1);

    const duplicate = cases.find((item) => item.id === "duplicate");
    expect(duplicate?.result.attemptCount).toBe(1);
    expect(duplicate?.result.calendar).toBe("Reserved");

    const expired = cases.find((item) => item.id === "expired");
    expect(expired?.pending?.guest).toBe(
      "This time is no longer open. The deposit is waiting for the provider to confirm a refund.",
    );
    expect(expired?.pending?.guest).not.toBe("Refunded.");
    expect(expired?.pending?.calendar).toBe("Not reserved");
    expect(expired?.otherCalendar).toBe("Reserved");
    expect(expired?.result.guest).toBe("Refunded.");

    const zero = cases.find((item) => item.id === "zero");
    expect(zero?.before.deposit).toBe("$0.00");
    expect(zero?.result).toMatchObject({
      deposit: "$0.00",
      balance: "$2,400.00",
      guest: "No deposit is due.",
      artist: "Booking confirmed.",
      calendar: "Reserved",
      receipt: true,
    });
  });

  it("rejects a bad signature, the wrong agreement, and an expired new checkout", () => {
    const world = paymentCases()[0];
    expect(world?.result.attemptId).toBeTruthy();
    const base = fresh();
    expect(beginCheckout(base, "other-version", "2027-06-01T18:00:00.000Z").error).toBe(
      "This agreement version is not the one to pay.",
    );
    expect(beginCheckout(base, base.agreementId, "2027-06-01T20:00:00.000Z").error).toBe(
      "This hold has expired.",
    );
    const opened = beginCheckout(base, base.agreementId, "2027-06-01T18:00:00.000Z").world;
    const event = {
      id: "evt-bad",
      attemptId: opened.attempts[0]!.id,
      type: "payment_succeeded" as const,
      amountCents: opened.terms.depositCents,
      signature: "not-a-provider-signature",
    };
    expect(event.signature).not.toBe(testEventSignature(event));
    expect(applyProviderEvent(opened, event).error).toBe("This payment event could not be verified.");
    expect(applyProviderEvent(opened, event).world.phase).toBe("pending");
  });
});

function fresh(): PaymentWorld {
  const opened = beginCheckout(
    {
      bookingId: "booking-check",
      artistId: "artist-harbor",
      artistName: "Harbor Light Quartet",
      guestName: "Guest",
      agreementId: "agreement-check",
      agreementVersion: 2,
      terms: { depositCents: 120000, currency: "USD", balanceCents: 120000, dueDate: "2027-06-05" },
      hold: { agreementId: "agreement-check", expiresAt: "2027-06-01T19:00:00.000Z" },
      slot: {
        bookingId: "booking-check",
        artistId: "artist-harbor",
        guestName: "Guest",
        date: "2027-06-12",
        start: "18:00",
        end: "20:00",
        timeZone: "America/Chicago",
      },
      attempts: [],
      seenEvents: [],
      calendar: [],
      phase: "ready",
      message: null,
    },
    "agreement-check",
    "2027-06-01T17:00:00.000Z",
  );
  return {
    ...opened.world,
    attempts: [],
    phase: "ready",
    message: null,
  };
}
