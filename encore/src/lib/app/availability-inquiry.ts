import { requestSchema } from "./marketplace";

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

export type InquiryStatus = "requested" | "quoted" | "unavailable";

export type InquiryMessage = {
  id: string;
  at: string;
  from: "guest" | "artist";
  kind: "request" | "quote" | "question" | "answer" | "unavailable";
  body: string;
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
};

export const sampleGuestName = "Guest";

export function eventTimeLabel(time: string | null) {
  return time && time.trim() ? time : "Time to be confirmed";
}

export function needsArtistReply(inquiry: SavedInquiry) {
  if (inquiry.status !== "requested") return false;
  const last = inquiry.messages.at(-1);
  return !last || last.from === "guest";
}

export function artistNextStep(inquiry: SavedInquiry) {
  if (inquiry.status === "quoted") return "Quote sent";
  if (inquiry.status === "unavailable") return "Unavailable";
  if (needsArtistReply(inquiry)) return "Reply";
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

export function mergeInquiryRequests(existing: SavedInquiry[], entry: SavedInquiry) {
  const prior = existing.find((item) => item.inquiryKey === entry.inquiryKey);
  const next = prior
    ? {
        ...entry,
        status: prior.status,
        messages: prior.messages.length ? prior.messages : entry.messages,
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
    return {
      ...item,
      status: status ?? item.status,
      messages: [...item.messages, message],
    };
  });
}

export function readInquiryRequests(): SavedInquiry[] {
  const store = storage();
  if (!store) return [];
  try {
    const raw = store.getItem(REQUESTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedInquiry[];
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const statuses = new Set<InquiryStatus>(["requested", "quoted", "unavailable"]);
    return parsed.flatMap((item) => {
      if (!item || !statuses.has(item.status) || typeof item.inquiryKey !== "string") return [];
      if (typeof item.artistId !== "string" || seen.has(item.inquiryKey)) return [];
      seen.add(item.inquiryKey);
      const messages = Array.isArray(item.messages) ? item.messages : [];
      return [{ ...item, time: item.time ?? null, guests: item.guests ?? null, messages }];
    });
  } catch {
    return [];
  }
}

export function saveInquiryRequest(entry: SavedInquiry) {
  const store = storage();
  if (!store) return;
  const next = mergeInquiryRequests(readInquiryRequests(), entry);
  try {
    store.setItem(REQUESTS_KEY, JSON.stringify(next));
  } catch {
    /* The confirmation still describes the request. */
  }
}

export function replyToInquiry(inquiryKey: string, message: InquiryMessage, status?: InquiryStatus) {
  const store = storage();
  if (!store) return null;
  const existing = readInquiryRequests();
  const current = existing.find((item) => item.inquiryKey === inquiryKey);
  if (!current || current.messages.some((saved) => saved.id === message.id)) return current ?? null;
  const next = appendInquiryMessage(existing, inquiryKey, message, status);
  try {
    store.setItem(REQUESTS_KEY, JSON.stringify(next));
  } catch {
    return null;
  }
  return next.find((item) => item.inquiryKey === inquiryKey) ?? null;
}

function storage() {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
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
