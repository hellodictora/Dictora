import {
  agreementFromAcceptedQuote,
  changePending,
  agreedAgreement,
  currentAgreement,
  pendingAgreement,
  proposeRevision,
  readAgreements,
  revisionNote,
  type AgreementVersion,
} from "./agreement-review";
import { performanceRange, timeChangeAvailable } from "./booking-confirmation";
import {
  acknowledgeAttention,
  applyOperations,
  readOperations,
  withAttentionRevisions,
  type EventOperations,
  type OperationsPatch,
} from "./event-details";
import {
  applyProgressCorrection,
  applyProgressSave,
  readProgress,
  type ProgressEntry,
  type ProgressStep,
} from "./event-progress";
import { supabasePublicConfigured } from "./supabase-configured";
import { requestSchema } from "./marketplace";
import { bookingStates, canTransition } from "./schemas";

/** Event details carried from the roster. A missing guest count means the directory default was never chosen. */
export type RosterEvent = {
  date: string;
  location: string;
  guests: number | null;
};

export type InquiryDraft = {
  artistId: string;
  artistSlug: string;
  artistName: string;
  packageId: string;
  date: string;
  location: string;
  guests: number | null;
  message: string;
  inquiryKey: string;
  rosterDate: string;
  rosterLocation: string;
  rosterGuests: number | null;
};

export type InquiryRecord = InquiryDraft & { guests: number };

export type InquiryOutcome = {
  accepted: boolean;
  preview: boolean;
  duplicate: boolean;
  notified: boolean;
  contacted: boolean;
  artistName: string;
  date: string;
  guests: number;
  href: string;
  inquiryKey: string;
  error?: string;
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function rosterEvent(href: string): RosterEvent {
  const query = href.includes("?") ? href.slice(href.indexOf("?") + 1) : href.replace(/^\?/, "");
  const params = new URLSearchParams(query);
  const date = params.get("date") || "";
  const location = (params.get("where") || "").trim().slice(0, 500);
  const raw = params.get("guests");
  const chosen = params.get("guestsSet") === "true";
  const parsed = raw == null || raw === "" ? Number.NaN : Number(raw);
  const known =
    Number.isInteger(parsed) && parsed >= 1 && parsed <= 10000 && (chosen || parsed !== 1);
  return {
    date: DATE.test(date) ? date : "",
    location,
    guests: known ? parsed : null,
  };
}

export function inquiryReturnPath(slug: string) {
  return SLUG.test(slug) ? `/app/artists/${slug}` : "/app/artists";
}

export function startingPackage<T extends { id: string; price: number }>(packages: readonly T[]): T {
  const first = packages[0];
  if (!first) throw new Error("A package is required.");
  return packages.reduce((best, item) => (item.price < best.price ? item : best), first);
}

export function startInquiry(
  artist: { id: string; slug: string; stage_name: string; packageId: string },
  roster: RosterEvent,
  inquiryKey: string = crypto.randomUUID(),
): InquiryDraft {
  return {
    artistId: artist.id,
    artistSlug: artist.slug,
    artistName: artist.stage_name,
    packageId: artist.packageId,
    date: roster.date,
    location: roster.location,
    guests: roster.guests,
    message: "",
    inquiryKey,
    rosterDate: roster.date,
    rosterLocation: roster.location,
    rosterGuests: roster.guests,
  };
}

export function seedInquiry(
  artist: { id: string; slug: string; stage_name: string; packageId: string },
  roster: RosterEvent,
  options: { resume: boolean; existing: InquiryDraft | null },
) {
  const existing = options.existing?.artistSlug === artist.slug ? options.existing : null;
  const sameRoster =
    existing &&
    existing.rosterDate === roster.date &&
    existing.rosterLocation === roster.location &&
    existing.rosterGuests === roster.guests;
  if (existing && (options.resume || sameRoster)) return existing;
  return startInquiry(artist, roster);
}

export function editInquiry(
  draft: InquiryDraft,
  patch: Partial<Pick<InquiryDraft, "date" | "location" | "guests" | "message" | "packageId">>,
): InquiryDraft {
  return { ...draft, ...patch, inquiryKey: draft.inquiryKey };
}

export function validateInquiry(
  draft: InquiryDraft,
): { ok: true; record: InquiryRecord } | { ok: false; error: string } {
  if (!DATE.test(draft.date)) return { ok: false, error: "Choose the event date." };
  const location = draft.location.trim();
  if (!location || location.length > 500) return { ok: false, error: "Add the event location." };
  if (draft.guests == null) return { ok: false, error: "Confirm how many guests are coming." };
  if (!Number.isInteger(draft.guests) || draft.guests < 1 || draft.guests > 10000)
    return { ok: false, error: "Confirm how many guests are coming." };
  const message = draft.message.trim();
  if (message.length > 4000) return { ok: false, error: "The message is too long." };
  const request = requestSchema.safeParse({
    packageId: draft.packageId,
    eventType: "Availability",
    date: draft.date,
    time: "18:00",
    guests: draft.guests,
    venue: location,
    notes: message,
    addOns: [],
  });
  if (!request.success) return { ok: false, error: "Check the event details and try again." };
  return {
    ok: true,
    record: { ...draft, location, guests: draft.guests, message },
  };
}

/** The sign-in return path never carries the message or contact text. */
export function returnPathCarriesDraft(path: string, draft: InquiryDraft) {
  if (!draft.message.trim()) return false;
  return path.includes(draft.message.trim()) || path.includes("?");
}

export function createInquiryInbox() {
  const saved = new Map<string, InquiryOutcome>();
  const pending = new Map<string, Promise<InquiryOutcome>>();
  return {
    saved() {
      return [...saved.values()];
    },
    submit(
      record: InquiryRecord,
      mode: "sample" | "connected",
      deliver: (record: InquiryRecord) => Promise<BackendInquiry | { error: string }>,
    ) {
      const prior = saved.get(record.inquiryKey);
      if (prior) return Promise.resolve({ ...prior, duplicate: true });
      const inflight = pending.get(record.inquiryKey);
      if (inflight) return inflight;
      const run = settle(record, mode, deliver).then((outcome) => {
        if (outcome.accepted || outcome.preview) saved.set(record.inquiryKey, outcome);
        return outcome;
      });
      pending.set(record.inquiryKey, run);
      return run.finally(() => {
        pending.delete(record.inquiryKey);
      });
    },
  };
}

export type BackendInquiry = {
  id: string;
  artistName: string;
  date: string;
  guests: number;
  notified: boolean;
  duplicate?: boolean;
};

async function settle(
  record: InquiryRecord,
  mode: "sample" | "connected",
  deliver: (record: InquiryRecord) => Promise<BackendInquiry | { error: string }>,
): Promise<InquiryOutcome> {
  if (mode === "sample") {
    return {
      accepted: false,
      preview: true,
      duplicate: false,
      notified: false,
      contacted: false,
      artistName: record.artistName,
      date: record.date,
      guests: record.guests,
      href: "/app/bookings",
      inquiryKey: record.inquiryKey,
    };
  }
  const backend = await deliver(record);
  if ("error" in backend) {
    return {
      accepted: false,
      preview: false,
      duplicate: false,
      notified: false,
      contacted: false,
      artistName: record.artistName,
      date: record.date,
      guests: record.guests,
      href: "/app/bookings",
      inquiryKey: record.inquiryKey,
      error: backend.error,
    };
  }
  return {
    accepted: true,
    preview: false,
    duplicate: Boolean(backend.duplicate),
    notified: backend.notified === true,
    contacted: false,
    artistName: backend.artistName,
    date: backend.date,
    guests: backend.guests,
    href: "/app/bookings",
    inquiryKey: record.inquiryKey,
  };
}

const DRAFT_KEY = "encore-inquiry-draft";
const SAVED_KEY = "encore-inquiry-saved";
const RESUME_KEY = "encore-inquiry-resume";
const REQUESTS_KEY = "encore-inquiry-requests";

export type InquiryStatus = "requested" | "quoted" | "accepted" | "confirmed" | "unavailable";

export type QuoteTerm = {
  label: "Setup" | "Travel" | "Overtime";
  note: string;
  amount: number | null;
};

export type QuoteVersion = {
  id: string;
  version: number;
  service: string;
  start: string;
  end: string;
  timeZone: string;
  included: string[];
  price: number;
  currency: string;
  expiresAt: string | null;
  setup: QuoteTerm | null;
  travel: QuoteTerm | null;
  overtime: QuoteTerm | null;
};

export type InquiryMessage = {
  id: string;
  at: string;
  from: "guest" | "artist";
  kind: "request" | "quote" | "question" | "answer" | "unavailable";
  body: string;
  quote?: QuoteVersion;
};

export type SavedInquiry = {
  inquiryKey: string;
  artistId: string;
  artistName: string;
  artistSlug: string;
  guestName: string;
  date: string;
  time: string | null;
  location: string;
  guests: number | null;
  status: InquiryStatus;
  preview: boolean;
  messages: InquiryMessage[];
  directoryPrice?: number | null;
  acceptedQuoteId?: string | null;
  /** Frozen copy of the quote the guest accepted. Later revisions do not replace it. */
  acceptedQuote?: QuoteVersion | null;
  /** True only after the confirmation operation secures the calendar slot. */
  calendarSecured?: boolean;
  agreements?: AgreementVersion[];
  /** Entrance, parking, contact, and setup. Only the booking’s organizer and artist use these. */
  operations?: EventOperations;
  /** Agreement version whose time, price, and service are in force. */
  agreedAgreementId?: string | null;
  /** Artist arrival, ready, and completion. Corrections stay in this list. */
  progress?: ProgressEntry[];
};

export const sampleGuestName = "Guest";

export function eventTimeLabel(time: string | null) {
  return time && time.trim() ? time : "Time to be confirmed";
}

export function needsArtistReply(inquiry: SavedInquiry) {
  if (inquiry.status === "unavailable") return false;
  const last = inquiry.messages.at(-1);
  return !last || last.from === "guest";
}

export function artistNextStep(inquiry: SavedInquiry) {
  if (inquiry.status === "unavailable") return "Unavailable";
  if (acceptedQuoteOf(inquiry)) {
    const turn = inquiryTurn(inquiry, "artist");
    if (turn.step === "Update the agreement" || !needsArtistReply(inquiry)) return turn.sentence;
  }
  if (needsArtistReply(inquiry)) return currentQuote(inquiry) ? "Revise quote" : "Reply";
  if (inquiry.status === "quoted" || currentQuote(inquiry)) return "Quote sent";
  return "Waiting on guest";
}

export function artistQueue(records: SavedInquiry[], artistId: string) {
  return records
    .filter((item) => item.artistId === artistId)
    .sort(
      (a, b) =>
        Number(needsArtistReply(b)) - Number(needsArtistReply(a)) || a.date.localeCompare(b.date),
    );
}

export function bookingStatusLabel(status: string) {
  switch (status) {
    case "requested":
      return "Request";
    case "quoted":
      return "Quote received";
    case "accepted":
      return "Accepted";
    case "contract_pending":
      return "Contract in progress";
    case "attorney_review":
      return "Attorney review";
    case "signed":
      return "Signed";
    case "paid_deposit":
      return "Deposit paid";
    case "confirmed":
      return "Confirmed";
    case "completed":
      return "Completed";
    case "cancelled":
      return "Cancelled";
    case "unavailable":
      return "Unavailable";
    default:
      return status;
  }
}

export const quoteTimeZones = [
  { id: "America/Chicago", label: "Central Time" },
  { id: "America/New_York", label: "Eastern Time" },
  { id: "America/Denver", label: "Mountain Time" },
  { id: "America/Los_Angeles", label: "Pacific Time" },
] as const;

export const quoteCurrencies = ["USD", "CAD", "EUR", "GBP"] as const;

const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;

export type QuoteDraft = {
  service: string;
  start: string;
  end: string;
  timeZone: string;
  included: string;
  price: string;
  currency: string;
  expiresAt: string;
  setupNote: string;
  setupAmount: string;
  travelNote: string;
  travelAmount: string;
  overtimeNote: string;
  overtimeAmount: string;
};

export function quotesOf(inquiry: SavedInquiry): QuoteVersion[] {
  return inquiry.messages.flatMap((message) => (message.quote ? [message.quote] : []));
}

export function currentQuote(inquiry: SavedInquiry): QuoteVersion | null {
  return quotesOf(inquiry).at(-1) ?? null;
}

export function quoteTotal(quote: QuoteVersion) {
  return [quote.setup, quote.travel, quote.overtime].reduce(
    (sum, term) => sum + (typeof term?.amount === "number" ? term.amount : 0),
    quote.price,
  );
}

export function pricedTerms(quote: QuoteVersion) {
  return [quote.setup, quote.travel, quote.overtime].filter(
    (term): term is QuoteTerm => term != null && typeof term.amount === "number",
  );
}

export function unknownTerms(quote: QuoteVersion) {
  return [quote.setup, quote.travel, quote.overtime].filter(
    (term): term is QuoteTerm => term != null && term.amount == null,
  );
}

export function quoteMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function formatQuoteTime(quote: Pick<QuoteVersion, "start" | "end" | "timeZone">) {
  const zone = quoteTimeZones.find((item) => item.id === quote.timeZone)?.label ?? quote.timeZone;
  return `${clockLabel(quote.start)}–${clockLabel(quote.end)} ${zone}`;
}

export function quoteSummary(quote: QuoteVersion) {
  return `${quote.service} · ${formatQuoteTime(quote)} · ${quoteMoney(quoteTotal(quote), quote.currency)}`;
}

export function quoteNotes(quote: QuoteVersion) {
  const lines = [quoteSummary(quote)];
  for (const item of quote.included) lines.push(`Included · ${item}`);
  for (const term of pricedTerms(quote)) {
    lines.push(`${term.label} · ${quoteMoney(term.amount ?? 0, quote.currency)}${term.note ? ` · ${term.note}` : ""}`);
  }
  for (const term of unknownTerms(quote)) {
    lines.push(`Unknown cost · ${term.label}${term.note ? ` · ${term.note}` : ""}`);
  }
  return lines.join("\n");
}

export function quoteExpired(quote: QuoteVersion, now: Date) {
  if (!quote.expiresAt) return false;
  const instant = Date.parse(quote.expiresAt);
  return Number.isFinite(instant) && instant <= now.getTime();
}

export type QuoteState = "current" | "superseded" | "expired" | "missing";

export function quoteState(inquiry: SavedInquiry, quoteId: string, now: Date): QuoteState {
  const quote = quotesOf(inquiry).find((item) => item.id === quoteId);
  const latest = currentQuote(inquiry);
  if (!quote || !latest) return "missing";
  if (quote.id !== latest.id) return "superseded";
  if (quoteExpired(quote, now)) return "expired";
  return "current";
}

export function openedQuoteNotice(inquiry: SavedInquiry, openedId: string | null, now: Date) {
  if (!openedId) return null;
  return quoteState(inquiry, openedId, now) === "superseded"
    ? "You opened an earlier quote. This is the current quote."
    : null;
}

/** Accepting moves a quoted booking to accepted. Confirmation still requires the contract. */
export function quoteActionCopy() {
  const namesContract =
    canTransition("quoted", "accepted") && canTransition("accepted", "contract_pending");
  const action = "Accepting this quote does not take a payment and does not confirm the booking.";
  return namesContract ? `${action} The next step is the contract.` : action;
}

export function quoteAcceptedCopy() {
  return "Quote accepted. Accepting did not take a payment and did not confirm the booking. The next step is the contract.";
}

export type BookingViewer = "guest" | "artist";

export type BookingTurn = {
  confirmed: boolean;
  step: string;
  sentence: string;
  action: string | null;
};

const pendingStep: Record<
  string,
  {
    step: string;
    actor: BookingViewer | "attorney" | "backend";
    guest: string;
    artist: string;
    action: string | null;
  }
> = {
  quoted: {
    step: "Send a quote",
    actor: "artist",
    guest: "Waiting for a quote.",
    artist: "You send a quote next.",
    action: "Send a quote",
  },
  accepted: {
    step: "Accept the quote",
    actor: "guest",
    guest: "You accept the quote next.",
    artist: "Waiting for the guest to accept.",
    action: "Accept the quote",
  },
  contract_pending: {
    step: "Review agreement",
    actor: "guest",
    guest: "You review the agreement next.",
    artist: "Waiting for guest review.",
    action: "Review agreement",
  },
  attorney_review: {
    step: "Attorney review",
    actor: "attorney",
    guest: "Waiting for attorney review.",
    artist: "Waiting for attorney review.",
    action: null,
  },
  signed: {
    step: "Sign the agreement",
    actor: "guest",
    guest: "You sign the agreement next.",
    artist: "Waiting for the guest to sign.",
    action: "Sign the agreement",
  },
  paid_deposit: {
    step: "Pay the deposit",
    actor: "guest",
    guest: "You pay the deposit next.",
    artist: "Waiting for the deposit.",
    action: "Pay the deposit",
  },
  confirmed: {
    step: "Confirm the time",
    actor: "backend",
    guest: "The time still needs to be confirmed.",
    artist: "The time still needs to be confirmed.",
    action: null,
  },
};

/** The next required status comes from the configured booking sequence. */
export function nextRequiredStatus(status: string) {
  if (!(bookingStates as readonly string[]).includes(status)) return null;
  const from = status as (typeof bookingStates)[number];
  const index = bookingStates.indexOf(from);
  const to = bookingStates[index + 1];
  if (!to || to === "cancelled" || to === "completed") return null;
  return canTransition(from, to) ? to : null;
}

export function bookingTurn(
  status: string,
  viewer: BookingViewer,
  calendarSecured: boolean,
): BookingTurn {
  if ((status === "confirmed" || status === "completed") && calendarSecured) {
    return {
      confirmed: true,
      step: "Booking confirmed.",
      sentence: "Booking confirmed.",
      action: null,
    };
  }
  if (status === "confirmed" || status === "completed") {
    return {
      confirmed: false,
      step: "Confirm the time",
      sentence: "The time still needs to be confirmed.",
      action: null,
    };
  }
  const pending = pendingStep[nextRequiredStatus(status) ?? ""];
  if (!pending) {
    return {
      confirmed: false,
      step: bookingStatusLabel(status),
      sentence: status === "cancelled" ? "This booking was cancelled." : "The next step is still open.",
      action: null,
    };
  }
  return {
    confirmed: false,
    step: pending.step,
    sentence: viewer === "guest" ? pending.guest : pending.artist,
    action: pending.actor === viewer ? pending.action : null,
  };
}

export function acceptedQuoteOf(inquiry: SavedInquiry): QuoteVersion | null {
  if (inquiry.acceptedQuote) return inquiry.acceptedQuote;
  if (!inquiry.acceptedQuoteId) return null;
  return quotesOf(inquiry).find((quote) => quote.id === inquiry.acceptedQuoteId) ?? null;
}

function progressStatus(inquiry: SavedInquiry) {
  if (!acceptedQuoteOf(inquiry)) return inquiry.status;
  if (inquiry.status === "requested" || inquiry.status === "quoted") return "accepted";
  return inquiry.status;
}

export function eventDateLabel(date: string, timeZone: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1, 18)));
}

export function inquiryTurn(inquiry: SavedInquiry, viewer: BookingViewer): BookingTurn {
  const agreement = currentAgreement(inquiry.agreements);
  if (agreement && changePending(inquiry.messages, agreement)) {
    return viewer === "artist"
      ? {
          confirmed: false,
          step: "Update the agreement",
          sentence: "You update the agreement next.",
          action: "Update the agreement",
        }
      : {
          confirmed: false,
          step: "Update the agreement",
          sentence: "Waiting for a revised agreement.",
          action: null,
        };
  }
  if (agreement && agreement.version > 1 && agreement.signatures.length < 2) {
    return viewer === agreement.reviewer
      ? {
          confirmed: false,
          step: "Review agreement",
          sentence: "You review this version next.",
          action: "Review agreement",
        }
      : {
          confirmed: false,
          step: "Review agreement",
          sentence: "Waiting for guest review of this version.",
          action: null,
        };
  }
  return bookingTurn(progressStatus(inquiry), viewer, inquiry.calendarSecured === true);
}

export function bookingSummary(inquiry: SavedInquiry, viewer: BookingViewer) {
  const quote = acceptedQuoteOf(inquiry);
  if (!quote) return null;
  const agreement = agreedAgreement(inquiry.agreements, inquiry.agreedAgreementId);
  const timeSource = agreement
    ? { start: agreement.start, end: agreement.end, timeZone: agreement.timeZone }
    : quote;
  const total = agreement ? agreement.price : quoteTotal(quote);
  const currency = agreement?.currency ?? quote.currency;
  return {
    artistName: inquiry.artistName,
    dateLabel: eventDateLabel(inquiry.date, timeSource.timeZone),
    timeLabel: formatQuoteTime(timeSource),
    venue: inquiry.location,
    service: agreement?.service ?? quote.service,
    totalLabel: quoteMoney(total, currency),
    total,
    turn: inquiryTurn(inquiry, viewer),
  };
}

export function decideQuoteAcceptance(
  existing: SavedInquiry[],
  inquiryKey: string,
  quoteId: string,
  now: Date,
) {
  const inquiry = existing.find((item) => item.inquiryKey === inquiryKey);
  if (!inquiry) return { records: existing, error: "This quote cannot be accepted." };
  const state = quoteState(inquiry, quoteId, now);
  if (state === "superseded") {
    return { records: existing, error: "This quote was replaced. It cannot be accepted." };
  }
  if (state === "expired") {
    return { records: existing, error: "This quote expired. It cannot be accepted." };
  }
  if (state !== "current") return { records: existing, error: "This quote cannot be accepted." };
  if (inquiry.status === "unavailable") {
    return { records: existing, error: "This quote cannot be accepted." };
  }
  const source = quotesOf(inquiry).find((item) => item.id === quoteId);
  const snapshot = source ? readQuote(source) : undefined;
  if (!snapshot) return { records: existing, error: "This quote cannot be accepted." };
  if (inquiry.acceptedQuoteId === quoteId && inquiry.acceptedQuote) {
    return { records: existing, error: null };
  }
  return {
    records: existing.map((item) => {
      if (item.inquiryKey !== inquiryKey) return item;
      const agreements = item.agreements?.length
        ? item.agreements
        : [
            agreementFromAcceptedQuote({
              inquiryKey,
              service: snapshot.service,
              date: item.date,
              venue: item.location,
              start: snapshot.start,
              end: snapshot.end,
              timeZone: snapshot.timeZone,
              setup: setupLabel(snapshot.setup),
              included: snapshot.included,
              price: quoteTotal(snapshot),
              currency: snapshot.currency,
              now,
            }),
          ];
      return {
        ...item,
        acceptedQuoteId: quoteId,
        acceptedQuote: snapshot,
        status: "accepted" as const,
        agreements,
      };
    }),
    error: null,
  };
}

export function draftFromQuote(quote: QuoteVersion | null): QuoteDraft {
  return {
    service: quote?.service ?? "",
    start: quote?.start ?? "",
    end: quote?.end ?? "",
    timeZone: quote?.timeZone || "America/Chicago",
    included: quote?.included.join("\n") ?? "",
    price: quote ? String(quote.price) : "",
    currency: quote?.currency ?? "USD",
    expiresAt: quote?.expiresAt ? localInput(quote.expiresAt, quote.timeZone) : "",
    setupNote: quote?.setup?.note ?? "",
    setupAmount: quote?.setup?.amount != null ? String(quote.setup.amount) : "",
    travelNote: quote?.travel?.note ?? "",
    travelAmount: quote?.travel?.amount != null ? String(quote.travel.amount) : "",
    overtimeNote: quote?.overtime?.note ?? "",
    overtimeAmount: quote?.overtime?.amount != null ? String(quote.overtime.amount) : "",
  };
}

export function composeQuote(
  draft: QuoteDraft,
  version: number,
  id: string,
  now: Date,
): { ok: true; quote: QuoteVersion } | { ok: false; error: string } {
  const service = draft.service.trim();
  if (!service || service.length > 200) return { ok: false, error: "Name the service." };
  if (!CLOCK.test(draft.start) || !CLOCK.test(draft.end)) {
    return { ok: false, error: "Set the start and end time." };
  }
  if (minutes(draft.end) <= minutes(draft.start)) {
    return { ok: false, error: "The end time needs to be after the start." };
  }
  if (!quoteTimeZones.some((zone) => zone.id === draft.timeZone)) {
    return { ok: false, error: "Choose the event time zone." };
  }
  const price = Number(draft.price);
  if (!Number.isFinite(price) || price < 0 || price > 1_000_000) {
    return { ok: false, error: "Enter the price." };
  }
  if (!quoteCurrencies.includes(draft.currency as (typeof quoteCurrencies)[number])) {
    return { ok: false, error: "Choose the currency." };
  }
  const included = draft.included
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 20);
  if (included.some((line) => line.length > 200)) return { ok: false, error: "Check the extra terms." };
  const setup = termFrom("Setup", draft.setupNote, draft.setupAmount);
  const travel = termFrom("Travel", draft.travelNote, draft.travelAmount);
  const overtime = termFrom("Overtime", draft.overtimeNote, draft.overtimeAmount);
  if ("error" in (setup ?? {})) return { ok: false, error: "Check the extra terms." };
  if ("error" in (travel ?? {})) return { ok: false, error: "Check the extra terms." };
  if ("error" in (overtime ?? {})) return { ok: false, error: "Check the extra terms." };
  let expiresAt: string | null = null;
  if (draft.expiresAt.trim()) {
    expiresAt = zonedLocalToIso(draft.expiresAt.trim(), draft.timeZone);
    if (!expiresAt) return { ok: false, error: "Check the expiration." };
    if (Date.parse(expiresAt) <= now.getTime()) {
      return { ok: false, error: "The expiration needs to be in the future." };
    }
  }
  return {
    ok: true,
    quote: {
      id,
      version,
      service,
      start: draft.start,
      end: draft.end,
      timeZone: draft.timeZone,
      included,
      price,
      currency: draft.currency,
      expiresAt,
      setup: setup && !("error" in setup) ? setup : null,
      travel: travel && !("error" in travel) ? travel : null,
      overtime: overtime && !("error" in overtime) ? overtime : null,
    },
  };
}

export function mergeInquiryRequests(existing: SavedInquiry[], entry: SavedInquiry) {
  const prior = existing.find((item) => item.inquiryKey === entry.inquiryKey);
  const next = prior
    ? {
        ...entry,
        status: prior.status,
        messages: prior.messages.length ? prior.messages : entry.messages,
        ...(entry.directoryPrice != null || prior.directoryPrice != null
          ? { directoryPrice: entry.directoryPrice ?? prior.directoryPrice ?? null }
          : {}),
        ...(prior.acceptedQuoteId ? { acceptedQuoteId: prior.acceptedQuoteId } : {}),
        ...(prior.acceptedQuote ? { acceptedQuote: prior.acceptedQuote } : {}),
        ...(prior.calendarSecured ? { calendarSecured: true } : {}),
        ...(prior.agreements?.length ? { agreements: prior.agreements } : {}),
        ...(prior.operations ? { operations: prior.operations } : {}),
        ...(prior.agreedAgreementId ? { agreedAgreementId: prior.agreedAgreementId } : {}),
        ...((entry.progress ?? prior.progress) ? { progress: entry.progress ?? prior.progress } : {}),
      }
    : entry;
  return [next, ...existing.filter((item) => item.inquiryKey !== entry.inquiryKey)];
}

export function appendInquiryMessage(
  existing: SavedInquiry[],
  inquiryKey: string,
  message: InquiryMessage,
  status?: InquiryStatus,
) {
  return existing.map((item) => {
    if (item.inquiryKey !== inquiryKey) return item;
    if (item.messages.some((saved) => saved.id === message.id)) return item;
    const keepAccepted = item.status === "accepted" || Boolean(item.acceptedQuote);
    return {
      ...item,
      status: status === "unavailable" ? "unavailable" : keepAccepted ? item.status : (status ?? item.status),
      messages: [...item.messages, message],
    };
  });
}

export function readInquiryRequests(): SavedInquiry[] {
  const raw = readRequestRaw();
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as SavedInquiry[];
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const statuses = new Set<InquiryStatus>([
      "requested",
      "quoted",
      "accepted",
      "confirmed",
      "unavailable",
    ]);
    return parsed.flatMap((item) => {
      if (!item || !statuses.has(item.status) || typeof item.inquiryKey !== "string") return [];
      if (typeof item.artistId !== "string" || seen.has(item.inquiryKey)) return [];
      seen.add(item.inquiryKey);
      const messages = readMessages(item.messages);
      const directoryPrice =
        typeof item.directoryPrice === "number" && Number.isFinite(item.directoryPrice)
          ? item.directoryPrice
          : null;
      const acceptedQuoteId = typeof item.acceptedQuoteId === "string" ? item.acceptedQuoteId : null;
      const acceptedQuote = readQuote(item.acceptedQuote) ?? null;
      const calendarSecured = item.calendarSecured === true;
      const agreements = readAgreements(item.agreements);
      const operations = readOperations(item.operations);
      const agreedAgreementId = typeof item.agreedAgreementId === "string" ? item.agreedAgreementId : null;
      const progress = readProgress(item.progress);
      return [
        {
          ...item,
          time: item.time ?? null,
          guests: item.guests ?? null,
          messages,
          ...(directoryPrice != null ? { directoryPrice } : {}),
          ...(acceptedQuoteId ? { acceptedQuoteId } : {}),
          ...(acceptedQuote ? { acceptedQuote } : {}),
          ...(calendarSecured ? { calendarSecured } : {}),
          ...(agreements.length ? { agreements } : {}),
          operations,
          ...(agreedAgreementId ? { agreedAgreementId } : {}),
          ...(progress.length ? { progress } : {}),
        },
      ];
    });
  } catch {
    return [];
  }
}

export function saveInquiryRequest(entry: SavedInquiry) {
  const next = mergeInquiryRequests(readInquiryRequests(), entry);
  writeRequests(JSON.stringify(next));
}

export function replyToInquiry(inquiryKey: string, message: InquiryMessage, status?: InquiryStatus) {
  const existing = readInquiryRequests();
  const current = existing.find((item) => item.inquiryKey === inquiryKey);
  if (!current || current.messages.some((saved) => saved.id === message.id)) return current ?? null;
  const next = appendInquiryMessage(existing, inquiryKey, message, status);
  if (!writeRequests(JSON.stringify(next))) return null;
  return next.find((item) => item.inquiryKey === inquiryKey) ?? null;
}

export function saveInquiryEventDetails(
  inquiryKey: string,
  viewer: BookingViewer,
  patch: OperationsPatch,
) {
  const existing = readInquiryRequests();
  const inquiry = existing.find((item) => item.inquiryKey === inquiryKey);
  if (!inquiry || inquiry.status !== "confirmed" || inquiry.calendarSecured !== true) {
    return { error: "Event details open when the booking is confirmed.", notice: null };
  }
  const agreement = agreedAgreement(inquiry.agreements, inquiry.agreedAgreementId);
  if (!agreement) return { error: "Event details open when the booking is confirmed.", notice: null };
  const current = readOperations(inquiry.operations);
  const saved = applyOperations(agreement.service, current, viewer, patch);
  if (saved.error) return { error: saved.error, notice: null };
  const at = new Date().toISOString();
  const operations =
    viewer === "guest" ? withAttentionRevisions(current, saved.operations, at) : saved.operations;
  const next = existing.map((item) =>
    item.inquiryKey === inquiryKey ? { ...item, operations } : item,
  );
  if (!writeRequests(JSON.stringify(next))) return { error: "Event details could not be saved.", notice: null };
  return { error: null, notice: bookingNotice() };
}

export function acknowledgeInquiryRevision(inquiryKey: string, revisionId: string, at = new Date()) {
  const existing = readInquiryRequests();
  const inquiry = existing.find((item) => item.inquiryKey === inquiryKey);
  if (!inquiry) return { error: "This booking is not open.", applied: false };
  const operations = readOperations(inquiry.operations);
  const result = acknowledgeAttention(operations, revisionId, at.toISOString());
  if (!result.applied) return { error: null, applied: false };
  const next = existing.map((item) =>
    item.inquiryKey === inquiryKey ? { ...item, operations: result.operations } : item,
  );
  if (!writeRequests(JSON.stringify(next))) return { error: "Event details could not be saved.", applied: false };
  return { error: null, applied: true };
}

export function acceptPendingRevision(inquiryKey: string) {
  const existing = readInquiryRequests();
  const inquiry = existing.find((item) => item.inquiryKey === inquiryKey);
  const pending = pendingAgreement(inquiry?.agreements, inquiry?.agreedAgreementId);
  const agreed = agreedAgreement(inquiry?.agreements, inquiry?.agreedAgreementId);
  if (!inquiry || !pending || !agreed) return { error: "This revision is not ready to confirm." };
  const timeChanged = pending.start !== agreed.start || pending.end !== agreed.end;
  if (timeChanged) {
    const calendar = existing.flatMap((item) => {
      if (item.inquiryKey === inquiry.inquiryKey || item.calendarSecured !== true) return [];
      const terms = agreedAgreement(item.agreements, item.agreedAgreementId);
      if (!terms || item.artistId !== inquiry.artistId) return [];
      const range = performanceRange({
        date: item.date,
        start: terms.start,
        end: terms.end,
        timeZone: terms.timeZone,
        bufferMinutes: 0,
      });
      return range ? [{ artistId: item.artistId, bookingId: item.inquiryKey, start: range.start, end: range.end }] : [];
    });
    const open = timeChangeAvailable({
      bookingId: inquiry.inquiryKey,
      artistId: inquiry.artistId,
      date: inquiry.date,
      start: pending.start,
      end: pending.end,
      timeZone: pending.timeZone,
      bufferMinutes: 0,
      calendar,
    });
    if (!open.ok) return { error: open.error };
  }
  const next = existing.map((item) =>
    item.inquiryKey === inquiryKey ? { ...item, agreedAgreementId: pending.id } : item,
  );
  if (!writeRequests(JSON.stringify(next))) return { error: "This revision is not ready to confirm." };
  return { error: null };
}

function progressService(inquiry: SavedInquiry) {
  return agreedAgreement(inquiry.agreements, inquiry.agreedAgreementId)?.service ?? inquiry.acceptedQuote?.service ?? "";
}

function progressClosed(saved: boolean, unsent: boolean, error: string | null) {
  return {
    saved,
    unsent,
    error,
    entry: null,
    notice: null,
    settled: false as const,
    payoutReleased: false as const,
  };
}

/** Saves one progress step. A repeated attempt returns the entry the server already stored. */
export function saveEventProgress(
  inquiryKey: string,
  attemptId: string,
  step: ProgressStep,
  at = new Date(),
  online = typeof navigator === "undefined" ? true : navigator.onLine,
) {
  const existing = readInquiryRequests();
  const inquiry = existing.find((item) => item.inquiryKey === inquiryKey);
  if (!inquiry) return progressClosed(false, false, "This booking is not open.");
  if (inquiry.status !== "confirmed" || inquiry.calendarSecured !== true) {
    return progressClosed(false, false, "Event progress opens when the booking is confirmed.");
  }
  const applied = applyProgressSave(
    inquiry.progress ?? [],
    attemptId,
    step,
    at.toISOString(),
    online,
    progressService(inquiry),
  );
  if (!applied.saved) return progressClosed(false, applied.unsent, applied.error);
  if (!applied.unchanged) {
    const next = existing.map((item) =>
      item.inquiryKey === inquiryKey ? { ...item, progress: applied.entries } : item,
    );
    if (!writeRequests(JSON.stringify(next))) return progressClosed(false, true, "This update is unsent.");
  }
  return {
    saved: true as const,
    unsent: false,
    error: null,
    entry: applied.entry,
    notice: applied.notice,
    settled: false as const,
    payoutReleased: false as const,
  };
}

/** The artist can correct the latest saved step. The earlier entry remains in the history. */
export function correctEventProgress(
  inquiryKey: string,
  entryId: string,
  at = new Date(),
  online = typeof navigator === "undefined" ? true : navigator.onLine,
) {
  const existing = readInquiryRequests();
  const inquiry = existing.find((item) => item.inquiryKey === inquiryKey);
  if (!inquiry) return progressClosed(false, false, "This booking is not open.");
  if (inquiry.status !== "confirmed" || inquiry.calendarSecured !== true) {
    return progressClosed(false, false, "Event progress opens when the booking is confirmed.");
  }
  const applied = applyProgressCorrection(inquiry.progress ?? [], entryId, at.toISOString(), online);
  if (!applied.saved) return progressClosed(false, applied.unsent, applied.error);
  if (!applied.unchanged) {
    const next = existing.map((item) =>
      item.inquiryKey === inquiryKey ? { ...item, progress: applied.entries } : item,
    );
    if (!writeRequests(JSON.stringify(next))) return progressClosed(false, true, "This update is unsent.");
  }
  return {
    saved: true as const,
    unsent: false,
    error: null,
    entry: applied.entry,
    notice: null,
    settled: false as const,
    payoutReleased: false as const,
  };
}

function bookingNotice() {
  return supabasePublicConfigured()
    ? null
    : "This update is on the booking. Notifications are not connected.";
}

export function acceptInquiryQuote(inquiryKey: string, quoteId: string, now = new Date()) {
  const decision = decideQuoteAcceptance(readInquiryRequests(), inquiryKey, quoteId, now);
  if (decision.error) return decision;
  writeRequests(JSON.stringify(decision.records));
  return decision;
}

export function requestAgreementChange(
  inquiryKey: string,
  from: "guest" | "artist",
  body: string,
  now = new Date(),
) {
  return replyToInquiry(inquiryKey, {
    id: crypto.randomUUID(),
    at: now.toISOString(),
    from,
    kind: "request",
    body,
  });
}

export function reviseInquiryAgreement(inquiryKey: string, end: string, price: number, now = new Date()) {
  const existing = readInquiryRequests();
  const inquiry = existing.find((item) => item.inquiryKey === inquiryKey);
  const agreement = currentAgreement(inquiry?.agreements);
  if (!inquiry || !agreement) return { records: existing, error: "This agreement cannot be revised." };
  const proposed = proposeRevision(agreement, inquiryKey, end, price, now);
  if (!proposed.ok) return { records: existing, error: proposed.error };
  const withVersion = existing.map((item) =>
    item.inquiryKey === inquiryKey
      ? { ...item, agreements: [...(item.agreements ?? []), proposed.version] }
      : item,
  );
  const records = appendInquiryMessage(withVersion, inquiryKey, {
    id: `${proposed.version.id}:note`,
    at: now.toISOString(),
    from: "artist",
    kind: "answer",
    body: revisionNote(proposed.version),
  });
  writeRequests(JSON.stringify(records));
  return { records, error: null };
}

function setupLabel(term: { note: string; amount: number | null } | null) {
  if (!term || (!term.note.trim() && term.amount == null)) return null;
  if (term.amount == null) return term.note.trim();
  return `${term.note.trim()} · ${quoteMoney(term.amount, "USD")}`.trim();
}

export function quoteLink(quoteId: string) {
  return `/app/bookings#quote=${encodeURIComponent(quoteId)}`;
}

export function openedQuoteId() {
  if (typeof window === "undefined") return null;
  const fromQuery = new URLSearchParams(window.location.search).get("quote");
  if (fromQuery) return fromQuery;
  const hash = window.location.hash.replace(/^#/, "");
  return new URLSearchParams(hash).get("quote");
}

function storage() {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function requestStores() {
  if (typeof window === "undefined") return [];
  const stores: Storage[] = [];
  for (const store of [window.localStorage, window.sessionStorage]) {
    try {
      const probe = "__encore_probe";
      store.setItem(probe, "1");
      store.removeItem(probe);
      stores.push(store);
    } catch {
      /* This store is blocked. The other may still hold the request. */
    }
  }
  return stores;
}

function readRequestRaw() {
  for (const store of requestStores()) {
    const raw = store.getItem(REQUESTS_KEY);
    if (raw) return raw;
  }
  return null;
}

function writeRequests(json: string) {
  const stores = requestStores();
  if (!stores.length) return false;
  let wrote = false;
  for (const store of stores) {
    try {
      store.setItem(REQUESTS_KEY, json);
      wrote = true;
    } catch {
      /* The other store may still hold the request. */
    }
  }
  return wrote;
}

function readMessages(value: unknown): InquiryMessage[] {
  if (!Array.isArray(value)) return [];
  const kinds = new Set(["request", "quote", "question", "answer", "unavailable"]);
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const message = item as InquiryMessage;
    if (typeof message.id !== "string" || typeof message.body !== "string") return [];
    if (message.from !== "guest" && message.from !== "artist") return [];
    if (!kinds.has(message.kind)) return [];
    const quote = message.kind === "quote" ? readQuote(message.quote) : undefined;
    return [
      {
        id: message.id,
        at: typeof message.at === "string" ? message.at : "",
        from: message.from,
        kind: message.kind,
        body: message.body,
        ...(quote ? { quote } : {}),
      },
    ];
  });
}

function readQuote(value: unknown): QuoteVersion | undefined {
  if (!value || typeof value !== "object") return undefined;
  const quote = value as QuoteVersion;
  if (typeof quote.id !== "string" || typeof quote.service !== "string") return undefined;
  if (typeof quote.price !== "number" || !Number.isFinite(quote.price)) return undefined;
  return {
    id: quote.id,
    version: Number.isInteger(quote.version) ? quote.version : 1,
    service: quote.service,
    start: typeof quote.start === "string" ? quote.start : "",
    end: typeof quote.end === "string" ? quote.end : "",
    timeZone: typeof quote.timeZone === "string" ? quote.timeZone : "America/Chicago",
    included: Array.isArray(quote.included)
      ? quote.included.filter((item): item is string => typeof item === "string")
      : [],
    price: quote.price,
    currency: typeof quote.currency === "string" ? quote.currency : "USD",
    expiresAt: typeof quote.expiresAt === "string" ? quote.expiresAt : null,
    setup: readTerm(quote.setup, "Setup"),
    travel: readTerm(quote.travel, "Travel"),
    overtime: readTerm(quote.overtime, "Overtime"),
  };
}

function readTerm(value: unknown, label: QuoteTerm["label"]): QuoteTerm | null {
  if (!value || typeof value !== "object") return null;
  const term = value as { note?: unknown; amount?: unknown };
  const note = typeof term.note === "string" ? term.note.trim() : "";
  const amount = typeof term.amount === "number" && Number.isFinite(term.amount) ? term.amount : null;
  if (!note && amount == null) return null;
  return { label, note, amount };
}

function termFrom(
  label: QuoteTerm["label"],
  note: string,
  amount: string,
): QuoteTerm | { error: string } | null {
  const text = note.trim();
  if (!text && amount.trim() === "") return null;
  if (amount.trim() === "") return { label, note: text, amount: null };
  const value = Number(amount);
  if (!Number.isFinite(value) || value < 0 || value > 1_000_000) return { error: "Check the extra terms." };
  return { label, note: text, amount: value };
}

function minutes(value: string) {
  const [hour = 0, minute = 0] = value.split(":").map(Number);
  return hour * 60 + minute;
}

function clockLabel(value: string) {
  const [hour = 0, minute = 0] = value.split(":").map(Number);
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

function localInput(iso: string, timeZone: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

function zonedLocalToIso(local: string, timeZone: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null;
  let utc = Date.parse(`${local}:00Z`);
  if (Number.isNaN(utc)) return null;
  for (let i = 0; i < 2; i += 1) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(utc));
    const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? "0");
    const seen = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
    const desired = Date.parse(`${local}:00Z`);
    utc += desired - seen;
  }
  return new Date(utc).toISOString();
}

export function markInquiryResume(slug: string) {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(RESUME_KEY, slug);
  } catch {
    /* The return path still brings the guest back to this artist. */
  }
}

export function takeInquiryResume(slug: string) {
  const store = storage();
  if (!store) return false;
  try {
    const marked = store.getItem(RESUME_KEY) === slug;
    if (marked) store.removeItem(RESUME_KEY);
    return marked;
  } catch {
    return false;
  }
}

export function readInquiryDraft(slug: string): InquiryDraft | null {
  const store = storage();
  if (!store) return null;
  try {
    const raw = store.getItem(DRAFT_KEY);
    if (!raw) return null;
    const draft = JSON.parse(raw) as InquiryDraft;
    if (draft.artistSlug !== slug || typeof draft.inquiryKey !== "string") return null;
    return draft;
  } catch {
    return null;
  }
}

export function writeInquiryDraft(draft: InquiryDraft) {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    /* The form state still holds the draft when storage is blocked. */
  }
}

export function readInquiryOutcome(key: string): InquiryOutcome | null {
  const store = storage();
  if (!store) return null;
  try {
    const raw = store.getItem(SAVED_KEY);
    if (!raw) return null;
    const outcome = JSON.parse(raw) as InquiryOutcome;
    return outcome.inquiryKey === key ? outcome : null;
  } catch {
    return null;
  }
}

export function writeInquiryOutcome(outcome: InquiryOutcome) {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(SAVED_KEY, JSON.stringify(outcome));
  } catch {
    /* The screen still shows the result. */
  }
}
