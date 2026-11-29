/** The artist is the bookable resource. A temporary hold is not a product state. */

export type ConfirmationStatus = "requested" | "quoted" | "paid_deposit" | "confirmed" | "cancelled";

export type ConfirmationBooking = {
  id: string;
  artistId: string;
  artistName: string;
  guestId: string;
  guestName: string;
  date: string;
  start: string | null;
  end: string | null;
  timeZone: string;
  status: ConfirmationStatus;
  bufferMinutes: number;
  conflict: string | null;
};

export type CalendarBlock = {
  id: string;
  artistId: string;
  bookingId: string;
  start: string;
  end: string;
  state: "booked";
};

export type ConfirmationWorld = {
  bookings: ConfirmationBooking[];
  calendar: CalendarBlock[];
  tokens: Record<string, string>;
};

export type ConfirmResult = {
  bookingId: string;
  outcome: "confirmed" | "same" | "needs-time" | "taken" | "not-ready";
  message: string;
};

const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const takenMessage = "This time is no longer open. Request another time.";
export const needsTimeMessage = "Add the start and end time before confirming this time.";
export const sameBookingMessage = "This booking is already confirmed.";

export function emptyWorld(): ConfirmationWorld {
  return { bookings: [], calendar: [], tokens: {} };
}

export function performanceRange(input: {
  date: string;
  start: string;
  end: string;
  timeZone: string;
  bufferMinutes: number;
}) {
  if (!DATE.test(input.date) || !CLOCK.test(input.start) || !CLOCK.test(input.end)) return null;
  const start = zonedInstant(input.date, input.start, input.timeZone);
  const endDate = input.end <= input.start ? nextDate(input.date) : input.date;
  const end = zonedInstant(endDate, input.end, input.timeZone);
  if (start == null || end == null || end <= start) return null;
  const buffer = input.bufferMinutes > 0 ? input.bufferMinutes : 0;
  return {
    start: new Date(start - buffer * 60_000).toISOString(),
    end: new Date(end + buffer * 60_000).toISOString(),
    performanceStart: new Date(start).toISOString(),
    performanceEnd: new Date(end).toISOString(),
  };
}

export function rangesOverlap(left: { start: string; end: string }, right: { start: string; end: string }) {
  return Date.parse(left.start) < Date.parse(right.end) && Date.parse(right.start) < Date.parse(left.end);
}

/** A proposed performance time is checked against the calendar before it replaces the agreed time. */
export function timeChangeAvailable(input: {
  bookingId: string;
  artistId: string;
  date: string;
  start: string;
  end: string;
  timeZone: string;
  bufferMinutes: number;
  calendar: { artistId: string; bookingId: string; start: string; end: string }[];
}) {
  const range = performanceRange(input);
  if (!range) return { ok: false as const, error: needsTimeMessage };
  const taken = input.calendar.some(
    (block) =>
      block.artistId === input.artistId &&
      block.bookingId !== input.bookingId &&
      rangesOverlap(block, range),
  );
  if (taken) return { ok: false as const, error: takenMessage };
  return { ok: true as const };
}

/** Encore does not keep a temporary hold, so there is nobody waiting and no expiry. */
export function temporaryHolds(_world: ConfirmationWorld): [] {
  return [];
}

export function confirmBooking(
  world: ConfirmationWorld,
  bookingId: string,
  token: string,
): { world: ConfirmationWorld; result: ConfirmResult } {
  const known = world.tokens[token];
  if (known) {
    return {
      world,
      result: { bookingId: known, outcome: "same", message: sameBookingMessage },
    };
  }
  const booking = world.bookings.find((item) => item.id === bookingId);
  if (!booking) {
    return {
      world,
      result: { bookingId, outcome: "not-ready", message: "This booking is not ready to confirm." },
    };
  }
  if (booking.status === "confirmed") {
    return {
      world: { ...world, tokens: { ...world.tokens, [token]: booking.id } },
      result: { bookingId: booking.id, outcome: "same", message: sameBookingMessage },
    };
  }
  if (booking.status !== "paid_deposit") {
    return {
      world,
      result: { bookingId: booking.id, outcome: "not-ready", message: "This booking is not ready to confirm." },
    };
  }
  if (!booking.start || !booking.end) {
    return {
      world,
      result: { bookingId: booking.id, outcome: "needs-time", message: needsTimeMessage },
    };
  }
  const range = performanceRange({
    date: booking.date,
    start: booking.start,
    end: booking.end,
    timeZone: booking.timeZone,
    bufferMinutes: booking.bufferMinutes,
  });
  if (!range) {
    return {
      world,
      result: { bookingId: booking.id, outcome: "needs-time", message: needsTimeMessage },
    };
  }
  const conflict = world.calendar.find(
    (block) =>
      block.artistId === booking.artistId &&
      block.bookingId !== booking.id &&
      rangesOverlap(block, range),
  );
  if (conflict) {
    return {
      world: {
        ...world,
        bookings: world.bookings.map((item) =>
          item.id === booking.id ? { ...item, conflict: takenMessage } : item,
        ),
      },
      result: { bookingId: booking.id, outcome: "taken", message: takenMessage },
    };
  }
  const next: ConfirmationWorld = {
    tokens: { ...world.tokens, [token]: booking.id },
    bookings: world.bookings.map((item) =>
      item.id === booking.id ? { ...item, status: "confirmed", conflict: null } : item,
    ),
    calendar: [
      ...world.calendar,
      {
        id: `cal-${booking.id}`,
        artistId: booking.artistId,
        bookingId: booking.id,
        start: range.start,
        end: range.end,
        state: "booked",
      },
    ],
  };
  return {
    world: next,
    result: { bookingId: booking.id, outcome: "confirmed", message: "Booking confirmed." },
  };
}

export function createConfirmationGate() {
  const tails = new Map<string, Promise<void>>();
  return function run<T>(artistId: string, task: () => T): Promise<T> {
    const previous = tails.get(artistId) ?? Promise.resolve();
    let release: () => void = () => undefined;
    const current = new Promise<void>((resolve) => {
      release = resolve;
    });
    tails.set(
      artistId,
      previous.then(() => current),
    );
    return previous.then(() => {
      try {
        return task();
      } finally {
        release();
      }
    });
  };
}

export type GuestBookingView = {
  bookingId: string;
  guestName: string;
  artistName: string;
  statusLabel: string;
  detail: string;
  message: string | null;
  action: "request-another-time" | "add-time" | null;
};

export type CalendarView = {
  bookingId: string;
  guestName: string;
  label: string;
  state: "booked";
};

const statusLabels: Record<ConfirmationStatus, string> = {
  requested: "Request",
  quoted: "Quote received",
  paid_deposit: "Deposit paid",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
};

export function guestBookingViews(world: ConfirmationWorld): GuestBookingView[] {
  return world.bookings.map((booking) => ({
    bookingId: booking.id,
    guestName: booking.guestName,
    artistName: booking.artistName,
    statusLabel: statusLabels[booking.status],
    detail: bookingDetail(booking),
    message: booking.conflict,
    action: booking.conflict
      ? "request-another-time"
      : booking.status === "paid_deposit" && (!booking.start || !booking.end)
        ? "add-time"
        : null,
  }));
}

export function artistCalendarView(world: ConfirmationWorld, artistId: string): CalendarView[] {
  return world.calendar
    .filter((block) => block.artistId === artistId)
    .map((block) => {
      const booking = world.bookings.find((item) => item.id === block.bookingId);
      return {
        bookingId: block.bookingId,
        guestName: booking?.guestName ?? "",
        label: formatInstantRange(block.start, block.end, booking?.timeZone || "America/Chicago"),
        state: "booked" as const,
      };
    });
}

export function bookingDetail(booking: ConfirmationBooking) {
  if (!booking.start || !booking.end) return `${booking.date} · Time to be confirmed`;
  const range = performanceRange({ ...booking, start: booking.start, end: booking.end });
  if (!range) return `${booking.date} · Time to be confirmed`;
  return formatInstantRange(range.performanceStart, range.performanceEnd, booking.timeZone);
}

function formatInstantRange(start: string, end: string, timeZone: string) {
  const startDate = new Date(start);
  const endDate = new Date(end);
  const day = new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "short",
    day: "numeric",
  });
  const clock = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  });
  const sameDay = day.format(startDate) === day.format(endDate);
  const zone = timeZone === "America/Chicago" ? "Central Time" : timeZone;
  return sameDay
    ? `${day.format(startDate)}, ${clock.format(startDate)}–${clock.format(endDate)} ${zone}`
    : `${day.format(startDate)}, ${clock.format(startDate)}–${day.format(endDate)}, ${clock.format(endDate)} ${zone}`;
}

function nextDate(date: string) {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  return next.toISOString().slice(0, 10);
}

function zonedInstant(date: string, time: string, timeZone: string) {
  const local = `${date}T${time}`;
  let utc = Date.parse(`${local}:00Z`);
  if (Number.isNaN(utc)) return null;
  for (let pass = 0; pass < 2; pass += 1) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(utc));
    const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? "0");
    const seen = Date.UTC(read("year"), read("month") - 1, read("day"), read("hour"), read("minute"));
    utc += Date.parse(`${local}:00Z`) - seen;
  }
  return utc;
}

const harbor = {
  artistId: "11111111-1111-4111-8111-111111111111",
  artistName: "Harbor Light Quartet",
  timeZone: "America/Chicago",
  bufferMinutes: 0,
};

function booking(
  id: string,
  guestName: string,
  date: string,
  start: string | null,
  end: string | null,
  status: ConfirmationStatus,
): ConfirmationBooking {
  return {
    id,
    guestId: id,
    guestName,
    date,
    start,
    end,
    status,
    conflict: null,
    ...harbor,
  };
}

export function confirmationCases() {
  const inquiries = confirmNone({
    ...emptyWorld(),
    bookings: [
      booking("10000000-0000-4000-8000-000000000001", "Ada", "2027-06-12", null, null, "requested"),
      booking("10000000-0000-4000-8000-000000000002", "Bea", "2027-06-12", null, null, "requested"),
    ],
  });
  const split = applyAll(
    {
      ...emptyWorld(),
      bookings: [
        booking("20000000-0000-4000-8000-000000000001", "Ada", "2027-06-12", "14:00", "16:00", "paid_deposit"),
        booking("20000000-0000-4000-8000-000000000002", "Bea", "2027-06-12", "19:00", "21:00", "paid_deposit"),
      ],
    },
    [
      ["20000000-0000-4000-8000-000000000001", "20000000-0000-4000-8000-0000000000a1"],
      ["20000000-0000-4000-8000-000000000002", "20000000-0000-4000-8000-0000000000b1"],
    ],
  );
  const overnight = applyAll(
    {
      ...emptyWorld(),
      bookings: [
        booking("30000000-0000-4000-8000-000000000001", "Ada", "2027-06-12", "22:00", "01:00", "paid_deposit"),
        booking("30000000-0000-4000-8000-000000000002", "Bea", "2027-06-13", "00:30", "02:00", "paid_deposit"),
      ],
    },
    [
      ["30000000-0000-4000-8000-000000000001", "30000000-0000-4000-8000-0000000000a1"],
      ["30000000-0000-4000-8000-000000000002", "30000000-0000-4000-8000-0000000000b1"],
    ],
  );
  return [
    {
      id: "inquiries",
      title: "Two inquiries for the same date",
      world: inquiries,
      calendar: artistCalendarView(inquiries, harbor.artistId),
      guests: guestBookingViews(inquiries),
      holds: temporaryHolds(inquiries),
    },
    {
      id: "split",
      title: "Two performances on the same date",
      world: split.world,
      calendar: artistCalendarView(split.world, harbor.artistId),
      guests: guestBookingViews(split.world),
      holds: temporaryHolds(split.world),
    },
    {
      id: "overnight",
      title: "An overnight performance and the following morning",
      world: overnight.world,
      calendar: artistCalendarView(overnight.world, harbor.artistId),
      guests: guestBookingViews(overnight.world),
      holds: temporaryHolds(overnight.world),
    },
  ];
}

export async function simultaneousConfirmation() {
  let world: ConfirmationWorld = {
    ...emptyWorld(),
    bookings: [
      booking("40000000-0000-4000-8000-000000000001", "Ada", "2027-06-12", "18:00", "20:00", "paid_deposit"),
      booking("40000000-0000-4000-8000-000000000002", "Bea", "2027-06-12", "18:00", "20:00", "paid_deposit"),
    ],
  };
  const gate = createConfirmationGate();
  const artistId = harbor.artistId;
  const results = await Promise.all([
    gate(artistId, () => {
      const step = confirmBooking(world, "40000000-0000-4000-8000-000000000001", "40000000-0000-4000-8000-0000000000a1");
      world = step.world;
      return step.result;
    }),
    gate(artistId, () => {
      const step = confirmBooking(world, "40000000-0000-4000-8000-000000000002", "40000000-0000-4000-8000-0000000000b1");
      world = step.world;
      return step.result;
    }),
  ]);
  const retry = confirmBooking(world, "40000000-0000-4000-8000-000000000001", "40000000-0000-4000-8000-0000000000a1");
  return {
    id: "simultaneous",
    title: "Two confirms for the same time",
    results,
    world: retry.world,
    retry: retry.result,
    calendar: artistCalendarView(retry.world, artistId),
    guests: guestBookingViews(retry.world),
    holds: temporaryHolds(retry.world),
  };
}

function confirmNone(world: ConfirmationWorld) {
  return world;
}

function applyAll(world: ConfirmationWorld, steps: [string, string][]) {
  return steps.reduce(
    (current, [bookingId, token]) => {
      const step = confirmBooking(current.world, bookingId, token);
      return { world: step.world, results: [...current.results, step.result] };
    },
    { world, results: [] as ConfirmResult[] },
  );
}
