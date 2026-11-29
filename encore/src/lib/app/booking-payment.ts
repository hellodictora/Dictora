import type { AcceptedPaymentTerms } from "./agreement-review";
import { performanceRange, rangesOverlap } from "./booking-confirmation";

/**
 * Test-mode checkout. Stripe is not connected, so these events are signed
 * for tests only and no ledger row is written.
 */

export type PaymentAttempt = {
  id: string;
  agreementId: string;
  amountCents: number;
  currency: "USD";
  state: "processing" | "settled" | "failed" | "refund_pending" | "refunded";
};

export type PaymentEvent = {
  id: string;
  attemptId: string;
  type: "payment_succeeded" | "payment_failed" | "refund_succeeded";
  amountCents: number;
  signature: string;
};

export type PaymentHold = {
  agreementId: string;
  expiresAt: string;
};

export type PaymentSlot = {
  bookingId: string;
  artistId: string;
  guestName: string;
  date: string;
  start: string;
  end: string;
  timeZone: string;
};

export type PaymentWorld = {
  bookingId: string;
  artistId: string;
  artistName: string;
  guestName: string;
  agreementId: string;
  agreementVersion: number;
  terms: AcceptedPaymentTerms;
  hold: PaymentHold;
  slot: PaymentSlot;
  attempts: PaymentAttempt[];
  seenEvents: string[];
  calendar: PaymentSlot[];
  phase: "ready" | "pending" | "confirmed" | "declined" | "refund_pending" | "refunded";
  message: string | null;
};

export type CheckoutView = {
  deposit: string;
  currency: string;
  balance: string;
  dueDate: string;
  guest: string;
  artist: string;
  calendar: "Reserved" | "Not reserved";
  receipt: boolean;
  attemptId: string | null;
  attemptCount: number;
};

const taken = "This time is no longer open. The deposit is waiting for the provider to confirm a refund.";

export function attemptIdFor(bookingId: string, agreementId: string) {
  return `deposit:${bookingId}:${agreementId}`;
}

export function testEventSignature(event: Omit<PaymentEvent, "signature">) {
  return `test:${event.id}:${event.type}:${event.attemptId}:${event.amountCents}`;
}

export function verifyTestEvent(event: PaymentEvent) {
  const { signature, ...rest } = event;
  return signature === testEventSignature(rest);
}

export function paymentAmounts(terms: AcceptedPaymentTerms) {
  return {
    deposit: money(terms.depositCents),
    currency: terms.currency,
    balance: money(terms.balanceCents),
    dueDate: dueLabel(terms.dueDate),
    zero: terms.depositCents === 0,
  };
}

export function beginCheckout(world: PaymentWorld, agreementId: string, at: string) {
  if (agreementId !== world.agreementId || world.hold.agreementId !== world.agreementId) {
    return { world, error: "This agreement version is not the one to pay." };
  }
  const id = attemptIdFor(world.bookingId, world.agreementId);
  const existing = world.attempts.find((item) => item.id === id);
  if (!existing && Date.parse(at) >= Date.parse(world.hold.expiresAt)) {
    return { world, error: "This hold has expired." };
  }
  if (existing) {
    if (existing.state === "failed") {
      return {
        world: {
          ...world,
          phase: "pending" as const,
          message: "Payment pending. You can reopen this checkout.",
          attempts: world.attempts.map((item) =>
            item.id === id ? { ...item, state: "processing" as const } : item,
          ),
        },
        error: null,
      };
    }
    return { world, error: null };
  }
  const attempt: PaymentAttempt = {
    id,
    agreementId: world.agreementId,
    amountCents: world.terms.depositCents,
    currency: "USD",
    state: "processing",
  };
  return {
    world: {
      ...world,
      attempts: [...world.attempts, attempt],
      phase: "pending" as const,
      message: "Payment pending. You can reopen this checkout.",
    },
    error: null,
  };
}

export function applyProviderEvent(world: PaymentWorld, event: PaymentEvent) {
  if (!verifyTestEvent(event)) {
    return { world, error: "This payment event could not be verified." };
  }
  if (world.seenEvents.includes(event.id)) return { world, error: null };
  const attempt = world.attempts.find((item) => item.id === event.attemptId);
  if (!attempt) return { world, error: "This payment does not match an open checkout." };
  const seen = [...world.seenEvents, event.id];
  if (event.type === "payment_failed") {
    if (attempt.state !== "processing") return { world: { ...world, seenEvents: seen }, error: null };
    return {
      world: {
        ...world,
        seenEvents: seen,
        phase: "declined" as const,
        message: "The payment was declined.",
        attempts: world.attempts.map((item) =>
          item.id === attempt.id ? { ...item, state: "failed" as const } : item,
        ),
      },
      error: null,
    };
  }
  if (event.type === "refund_succeeded") {
    if (world.phase !== "refund_pending") return { world: { ...world, seenEvents: seen }, error: null };
    return {
      world: {
        ...world,
        seenEvents: seen,
        phase: "refunded" as const,
        message: "Refunded.",
        attempts: world.attempts.map((item) =>
          item.id === attempt.id ? { ...item, state: "refunded" as const } : item,
        ),
      },
      error: null,
    };
  }
  if (event.amountCents !== attempt.amountCents) {
    return { world, error: "This payment does not match the deposit." };
  }
  if (attempt.state === "settled" || world.phase === "confirmed") {
    return { world: { ...world, seenEvents: seen }, error: null };
  }
  const range = performanceRange({
    date: world.slot.date,
    start: world.slot.start,
    end: world.slot.end,
    timeZone: world.slot.timeZone,
    bufferMinutes: 0,
  });
  const takenBy =
    range == null
      ? true
      : world.calendar.some((slot) => {
          if (slot.artistId !== world.artistId || slot.bookingId === world.bookingId) return false;
          const other = performanceRange({
            date: slot.date,
            start: slot.start,
            end: slot.end,
            timeZone: slot.timeZone,
            bufferMinutes: 0,
          });
          return other != null && rangesOverlap(range, other);
        });
  if (takenBy) {
    return {
      world: {
        ...world,
        seenEvents: seen,
        phase: "refund_pending" as const,
        message: taken,
        attempts: world.attempts.map((item) =>
          item.id === attempt.id ? { ...item, state: "refund_pending" as const } : item,
        ),
      },
      error: null,
    };
  }
  return {
    world: {
      ...world,
      seenEvents: seen,
      phase: "confirmed" as const,
      message: world.terms.depositCents === 0 ? "No deposit is due." : "Deposit paid.",
      calendar: [...world.calendar, world.slot],
      attempts: world.attempts.map((item) =>
        item.id === attempt.id ? { ...item, state: "settled" as const } : item,
      ),
    },
    error: null,
  };
}

export function checkoutView(world: PaymentWorld): CheckoutView {
  const amounts = paymentAmounts(world.terms);
  const reserved = world.calendar.some((slot) => slot.bookingId === world.bookingId);
  const guest =
    world.phase === "ready"
      ? amounts.zero
        ? "No deposit is due."
        : "Review the deposit before checkout."
      : (world.message ?? "");
  const artist =
    world.phase === "confirmed"
      ? "Booking confirmed."
      : world.phase === "refund_pending" || world.phase === "refunded"
        ? "This time is no longer open."
        : "Waiting for the deposit.";
  return {
    deposit: amounts.deposit,
    currency: amounts.currency,
    balance: amounts.balance,
    dueDate: amounts.dueDate,
    guest,
    artist,
    calendar: reserved ? "Reserved" : "Not reserved",
    receipt: world.phase === "confirmed",
    attemptId: world.attempts[0]?.id ?? null,
    attemptCount: world.attempts.length,
  };
}

export type PaymentCase = {
  id: string;
  title: string;
  before: CheckoutView;
  pending: CheckoutView | null;
  result: CheckoutView;
  otherCalendar?: "Reserved" | "Not reserved";
};

export function paymentCases(): PaymentCase[] {
  return [
    runSuccess(),
    runDeclined(),
    runDuplicate(),
    runExpired(),
    runZero(),
  ];
}

function runSuccess(): PaymentCase {
  const world = harbor({ agreementId: "agreement-paid", depositCents: 120000, balanceCents: 120000 });
  const opened = beginCheckout(world, world.agreementId, "2027-06-01T18:00:00.000Z").world;
  const again = beginCheckout(opened, opened.agreementId, "2027-06-01T18:01:00.000Z").world;
  const paid = applyProviderEvent(again, successEvent(again, "evt-paid")).world;
  return {
    id: "paid",
    title: "Successful payment",
    before: checkoutView(world),
    pending: checkoutView(opened),
    result: checkoutView(paid),
  };
}

function runDeclined(): PaymentCase {
  const world = harbor({ agreementId: "agreement-declined", depositCents: 120000, balanceCents: 120000 });
  const opened = beginCheckout(world, world.agreementId, "2027-06-01T18:00:00.000Z").world;
  const declined = applyProviderEvent(
    opened,
    event(opened, "evt-declined", "payment_failed", opened.terms.depositCents),
  ).world;
  const reopened = beginCheckout(declined, declined.agreementId, "2027-06-01T18:05:00.000Z").world;
  return {
    id: "declined",
    title: "Declined payment",
    before: checkoutView(world),
    pending: checkoutView(reopened),
    result: checkoutView(declined),
  };
}

function runDuplicate(): PaymentCase {
  const world = harbor({ agreementId: "agreement-duplicate", depositCents: 120000, balanceCents: 120000 });
  const opened = beginCheckout(world, world.agreementId, "2027-06-01T18:00:00.000Z").world;
  const first = successEvent(opened, "evt-once");
  const once = applyProviderEvent(opened, first).world;
  const twice = applyProviderEvent(once, first).world;
  return {
    id: "duplicate",
    title: "Duplicate provider event",
    before: checkoutView(world),
    pending: null,
    result: checkoutView(twice),
  };
}

function runExpired(): PaymentCase {
  const world = harbor({
    agreementId: "agreement-expired",
    depositCents: 120000,
    balanceCents: 120000,
    expiresAt: "2027-06-01T18:30:00.000Z",
  });
  const other: PaymentSlot = {
    ...world.slot,
    bookingId: "booking-bea",
    guestName: "Bea",
  };
  const opened = beginCheckout(world, world.agreementId, "2027-06-01T18:00:00.000Z").world;
  const late = applyProviderEvent(
    { ...opened, calendar: [other] },
    successEvent(opened, "evt-late"),
  ).world;
  return {
    id: "expired",
    title: "Payment after the hold expires",
    before: checkoutView(world),
    pending: checkoutView(late),
    result: checkoutView(applyProviderEvent(late, event(late, "evt-refund", "refund_succeeded", late.terms.depositCents)).world),
    otherCalendar: "Reserved",
  };
}

function runZero(): PaymentCase {
  const world = harbor({ agreementId: "agreement-zero", depositCents: 0, balanceCents: 240000 });
  const opened = beginCheckout(world, world.agreementId, "2027-06-01T18:00:00.000Z").world;
  const paid = applyProviderEvent(opened, successEvent(opened, "evt-zero")).world;
  return {
    id: "zero",
    title: "Zero deposit",
    before: checkoutView(world),
    pending: null,
    result: checkoutView(paid),
  };
}

function harbor(input: {
  agreementId: string;
  depositCents: number;
  balanceCents: number;
  expiresAt?: string;
}): PaymentWorld {
  const slot: PaymentSlot = {
    bookingId: `booking-${input.agreementId}`,
    artistId: "artist-harbor",
    guestName: "Guest",
    date: "2027-06-12",
    start: "18:00",
    end: "20:00",
    timeZone: "America/Chicago",
  };
  return {
    bookingId: slot.bookingId,
    artistId: slot.artistId,
    artistName: "Harbor Light Quartet",
    guestName: "Guest",
    agreementId: input.agreementId,
    agreementVersion: 2,
    terms: {
      depositCents: input.depositCents,
      currency: "USD",
      balanceCents: input.balanceCents,
      dueDate: "2027-06-05",
    },
    hold: { agreementId: input.agreementId, expiresAt: input.expiresAt ?? "2027-06-01T19:00:00.000Z" },
    slot,
    attempts: [],
    seenEvents: [],
    calendar: [],
    phase: "ready",
    message: null,
  };
}

function successEvent(world: PaymentWorld, id: string): PaymentEvent {
  return event(world, id, "payment_succeeded", world.terms.depositCents);
}

function event(
  world: PaymentWorld,
  id: string,
  type: PaymentEvent["type"],
  amountCents: number,
): PaymentEvent {
  const attemptId = attemptIdFor(world.bookingId, world.agreementId);
  const rest = { id, attemptId, type, amountCents };
  return { ...rest, signature: testEventSignature(rest) };
}

function money(cents: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

function dueLabel(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1, 12)));
}
