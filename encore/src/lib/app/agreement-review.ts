/** Agreement versions for a booking. A sample is used when no approved template is stored. */

export const agreementTerms = [
  "Service hours",
  "Setup",
  "Price",
  "Deposit",
  "Balance due",
  "Cancellation",
] as const;

export type AgreementTerm = (typeof agreementTerms)[number];

export type AcceptedPaymentTerms = {
  depositCents: number;
  currency: "USD";
  balanceCents: number;
  dueDate: string;
};

export type AgreementChange = {
  field: "End time" | "Price";
  from: string;
  to: string;
};

export type AgreementSignature = {
  role: "guest" | "artist";
  name: string;
  at: string;
};

export type AgreementVersion = {
  id: string;
  version: number;
  issuedAt: string;
  issuedBy: "guest" | "artist" | "system";
  reviewer: "guest" | "artist";
  service: string;
  date: string;
  venue: string;
  start: string;
  end: string;
  timeZone: string;
  setup: string | null;
  included: string[];
  price: number;
  currency: string;
  deposit: string | null;
  balance: string | null;
  cancellation: string | null;
  /** Deposit, balance, and due date when the accepted terms include them. */
  payment: AcceptedPaymentTerms | null;
  changes: AgreementChange[];
  signatures: AgreementSignature[];
  /** True when this text is not an approved contract template. */
  sample: boolean;
};

const missing = "The agreement does not list this.";
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;

export function agreementVersionId(inquiryKey: string, version: number) {
  return `${inquiryKey}:agreement:${version}`;
}

export function agreementLink(id: string) {
  return `/app/bookings#agreement=${encodeURIComponent(id)}`;
}

export function openedAgreementId() {
  if (typeof window === "undefined") return null;
  const hash = window.location.hash.replace(/^#/, "");
  return new URLSearchParams(hash).get("agreement");
}

export function currentAgreement(versions: AgreementVersion[] | null | undefined) {
  if (!versions?.length) return null;
  return versions.reduce((latest, item) => (item.version > latest.version ? item : latest));
}

/** The terms in force. A newer unsigned revision stays a proposal until it is confirmed. */
export function agreedAgreement(
  versions: AgreementVersion[] | null | undefined,
  agreedId?: string | null,
) {
  if (!versions?.length) return null;
  if (agreedId) {
    const chosen = versions.find((item) => item.id === agreedId);
    if (chosen) return chosen;
  }
  const current = currentAgreement(versions);
  if (!current || current.version === 1 || current.signatures.length >= 2) return current;
  const earlier = versions.filter((item) => item.version < current.version);
  if (!earlier.length) return current;
  return earlier.reduce((latest, item) => (item.version > latest.version ? item : latest));
}

export function pendingAgreement(
  versions: AgreementVersion[] | null | undefined,
  agreedId?: string | null,
) {
  const current = currentAgreement(versions);
  const agreed = agreedAgreement(versions, agreedId);
  if (!current || !agreed || current.id === agreed.id) return null;
  if (current.version > agreed.version && current.signatures.length < 2) return current;
  return null;
}

export function agreementFromAcceptedQuote(input: {
  inquiryKey: string;
  service: string;
  date: string;
  venue: string;
  start: string;
  end: string;
  timeZone: string;
  setup: string | null;
  included: string[];
  price: number;
  currency: string;
  now: Date;
}): AgreementVersion {
  return {
    id: agreementVersionId(input.inquiryKey, 1),
    version: 1,
    issuedAt: input.now.toISOString(),
    issuedBy: "system",
    reviewer: "guest",
    service: input.service,
    date: input.date,
    venue: input.venue,
    start: input.start,
    end: input.end,
    timeZone: input.timeZone,
    setup: input.setup,
    included: input.included,
    price: input.price,
    currency: input.currency,
    deposit: null,
    balance: null,
    cancellation: null,
    payment: null,
    changes: [],
    signatures: [],
    sample: true,
  };
}

export function proposeRevision(
  current: AgreementVersion,
  inquiryKey: string,
  end: string,
  price: number,
  now: Date,
): { ok: true; version: AgreementVersion } | { ok: false; error: string } {
  if (!CLOCK.test(end) || !CLOCK.test(current.start)) return { ok: false, error: "Set the end time." };
  if (minutes(end) <= minutes(current.start)) {
    return { ok: false, error: "The end time needs to be after the start." };
  }
  if (!Number.isFinite(price) || price < 0 || price > 1_000_000) return { ok: false, error: "Enter the price." };
  if (end === current.end && price === current.price) {
    return { ok: false, error: "Change the end time or the price." };
  }
  const changes: AgreementChange[] = [];
  if (end !== current.end) changes.push({ field: "End time", from: clockLabel(current.end), to: clockLabel(end) });
  if (price !== current.price) {
    changes.push({
      field: "Price",
      from: money(current.price, current.currency),
      to: money(price, current.currency),
    });
  }
  const version = current.version + 1;
  return {
    ok: true,
    version: {
      ...current,
      id: agreementVersionId(inquiryKey, version),
      version,
      issuedAt: now.toISOString(),
      issuedBy: "artist",
      reviewer: "guest",
      end,
      price,
      changes,
      signatures: [],
    },
  };
}

export function fullySigned(version: AgreementVersion) {
  const roles = new Set(version.signatures.map((item) => item.role));
  return roles.has("guest") && roles.has("artist");
}

/** Before both parties sign, an older link opens the version that is awaiting approval. */
export function agreementToOpen(versions: AgreementVersion[], openedId: string | null) {
  const current = currentAgreement(versions);
  if (!current) return { agreement: null, notice: null };
  if (!openedId || openedId === current.id) return { agreement: current, notice: null };
  const older = versions.find((item) => item.id === openedId);
  if (!older) {
    return {
      agreement: current,
      notice: "This agreement version is not on this device. This is the version awaiting approval.",
    };
  }
  if (!fullySigned(current)) {
    return {
      agreement: current,
      notice: "You opened an earlier agreement. This is the version awaiting approval.",
    };
  }
  return { agreement: older, notice: null };
}

export function changePending(
  messages: { at: string; from: string; kind: string }[],
  agreement: AgreementVersion,
) {
  const last = messages.at(-1);
  return Boolean(
    last && last.from === "guest" && last.kind === "request" && last.at >= agreement.issuedAt,
  );
}

export function changeRequestBody(term: string, note: string) {
  const text = note.trim();
  if (!(agreementTerms as readonly string[]).includes(term)) return { error: "Choose the term to change." };
  if (!text || text.length > 4000) return { error: "Add a short note." };
  return { body: `${term}: ${text}` };
}

export function revisionNote(version: AgreementVersion) {
  const changes = version.changes.map((change) => `${change.field} ${change.from} → ${change.to}`).join(" ");
  return `Revised agreement, version ${version.version}. ${changes}`.trim();
}

export function serviceHours(version: Pick<AgreementVersion, "start" | "end" | "timeZone">) {
  const zone =
    version.timeZone === "America/Chicago"
      ? "Central Time"
      : version.timeZone === "America/New_York"
        ? "Eastern Time"
        : version.timeZone === "America/Denver"
          ? "Mountain Time"
          : version.timeZone === "America/Los_Angeles"
            ? "Pacific Time"
            : version.timeZone;
  return `${clockLabel(version.start)}–${clockLabel(version.end)} ${zone}`;
}

export function agreementFacts(version: AgreementVersion) {
  return [
    { label: "Service hours", value: serviceHours(version) },
    { label: "Setup", value: version.setup?.trim() || missing },
    { label: "Price", value: money(version.price, version.currency) },
    { label: "Deposit", value: version.deposit?.trim() || missing },
    { label: "Balance due", value: version.balance?.trim() || missing },
    { label: "Cancellation", value: version.cancellation?.trim() || missing },
  ];
}

export function agreementDocument(version: AgreementVersion, artistName: string, guestName: string) {
  const lines = [
    version.sample
      ? "SAMPLE — not an approved agreement. An approved template is not stored, and signing is not connected."
      : "Agreement",
    "",
    artistName,
    guestName,
    version.date,
    version.venue,
    version.service,
    "",
    ...agreementFacts(version).flatMap((fact) => [fact.label, fact.value, ""]),
  ];
  if (version.included.length) {
    lines.push("Included", ...version.included, "");
  }
  if (version.changes.length) {
    lines.push(
      "What changed",
      ...version.changes.map((change) => `${change.field} ${change.from} → ${change.to}`),
      "",
    );
  }
  lines.push(
    `Version ${version.version}`,
    version.signatures.length
      ? version.signatures.map((item) => `${item.role} · ${item.name} · ${item.at}`).join("\n")
      : "No signatures on this version.",
  );
  return lines.join("\n");
}

export function factsFromContractTerms(terms: unknown) {
  const record = terms && typeof terms === "object" && !Array.isArray(terms) ? (terms as Record<string, unknown>) : {};
  const totalValue = record["total"];
  const percentValue = record["depositPercent"];
  const cancellationValue = record["cancellation"];
  const total = typeof totalValue === "number" && Number.isFinite(totalValue) ? totalValue : null;
  const percent = typeof percentValue === "number" && Number.isFinite(percentValue) ? percentValue : null;
  const deposit = total != null && percent != null ? (total * percent) / 100 : null;
  const balance = total != null && deposit != null ? total - deposit : null;
  const cancellation = typeof cancellationValue === "string" ? cancellationValue.trim() : "";
  return [
    { label: "Service hours", value: missing },
    { label: "Setup", value: missing },
    { label: "Price", value: total == null ? missing : money(total, "USD") },
    {
      label: "Deposit",
      value: deposit == null ? missing : `${percent}% · ${money(deposit, "USD")}`,
    },
    { label: "Balance due", value: balance == null ? missing : money(balance, "USD") },
    { label: "Cancellation", value: cancellation || missing },
  ];
}

export function readAgreements(value: unknown): AgreementVersion[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const version = item as AgreementVersion;
    if (typeof version.id !== "string" || !Number.isInteger(version.version)) return [];
    if (typeof version.service !== "string" || typeof version.price !== "number") return [];
    return [
      {
        id: version.id,
        version: version.version,
        issuedAt: typeof version.issuedAt === "string" ? version.issuedAt : "",
        issuedBy: version.issuedBy === "artist" || version.issuedBy === "guest" ? version.issuedBy : "system",
        reviewer: version.reviewer === "artist" ? "artist" : "guest",
        service: version.service,
        date: typeof version.date === "string" ? version.date : "",
        venue: typeof version.venue === "string" ? version.venue : "",
        start: typeof version.start === "string" ? version.start : "",
        end: typeof version.end === "string" ? version.end : "",
        timeZone: typeof version.timeZone === "string" ? version.timeZone : "America/Chicago",
        setup: typeof version.setup === "string" && version.setup.trim() ? version.setup : null,
        included: Array.isArray(version.included)
          ? version.included.filter((line): line is string => typeof line === "string")
          : [],
        price: version.price,
        currency: typeof version.currency === "string" ? version.currency : "USD",
        deposit: typeof version.deposit === "string" && version.deposit.trim() ? version.deposit : null,
        balance: typeof version.balance === "string" && version.balance.trim() ? version.balance : null,
        cancellation:
          typeof version.cancellation === "string" && version.cancellation.trim() ? version.cancellation : null,
        payment: readPayment(version.payment),
        changes: readChanges(version.changes),
        signatures: readSignatures(version.signatures),
        sample: version.sample !== false,
      },
    ];
  });
}

function readPayment(value: unknown): AcceptedPaymentTerms | null {
  if (!value || typeof value !== "object") return null;
  const payment = value as Record<string, unknown>;
  const depositCents = payment["depositCents"];
  const balanceCents = payment["balanceCents"];
  const dueDate = payment["dueDate"];
  const currency = payment["currency"];
  if (typeof depositCents !== "number" || !Number.isInteger(depositCents) || depositCents < 0) return null;
  if (typeof balanceCents !== "number" || !Number.isInteger(balanceCents) || balanceCents < 0) return null;
  if (currency !== "USD" || typeof dueDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return null;
  return { depositCents, currency: "USD", balanceCents, dueDate };
}

function readChanges(value: unknown): AgreementChange[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const change = item as AgreementChange;
    if ((change.field !== "End time" && change.field !== "Price") || typeof change.from !== "string") return [];
    if (typeof change.to !== "string") return [];
    return [{ field: change.field, from: change.from, to: change.to }];
  });
}

function readSignatures(value: unknown): AgreementSignature[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const signature = item as AgreementSignature;
    if ((signature.role !== "guest" && signature.role !== "artist") || typeof signature.name !== "string") return [];
    return [
      {
        role: signature.role,
        name: signature.name,
        at: typeof signature.at === "string" ? signature.at : "",
      },
    ];
  });
}

function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function clockLabel(value: string) {
  const [hour = 0, minute = 0] = value.split(":").map(Number);
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

function minutes(value: string) {
  const [hour = 0, minute = 0] = value.split(":").map(Number);
  return hour * 60 + minute;
}
