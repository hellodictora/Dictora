/**
 * Day-of details for a confirmed booking. The performance window comes from
 * the agreement. Operational notes stay on the booking for its organizer and artist.
 */

export const scheduleKinds = [
  "arrival",
  "load-in",
  "soundcheck",
  "ceremony-cue",
  "portrait",
  "reception",
  "performance",
  "wrap-up",
] as const;

export type ScheduleKind = (typeof scheduleKinds)[number];
export type DetailViewer = "guest" | "artist";
export type DetailSource = "Organizer" | "Artist" | "Agreement";

type Activity = {
  kind: ScheduleKind;
  label: string;
  owner: "organizer" | "artist" | "agreement";
};

const music: Activity[] = [
  { kind: "arrival", label: "Arrival", owner: "organizer" },
  { kind: "load-in", label: "Load-in", owner: "artist" },
  { kind: "soundcheck", label: "Soundcheck", owner: "artist" },
  { kind: "ceremony-cue", label: "Ceremony cue", owner: "artist" },
  { kind: "performance", label: "Performance", owner: "agreement" },
  { kind: "wrap-up", label: "Wrap-up", owner: "artist" },
];

const photo: Activity[] = [
  { kind: "arrival", label: "Arrival", owner: "organizer" },
  { kind: "portrait", label: "Portrait session", owner: "artist" },
  { kind: "performance", label: "Performance", owner: "agreement" },
  { kind: "reception", label: "Reception start", owner: "organizer" },
  { kind: "wrap-up", label: "Wrap-up", owner: "artist" },
];

const general: Activity[] = [
  { kind: "arrival", label: "Arrival", owner: "organizer" },
  { kind: "performance", label: "Performance", owner: "agreement" },
  { kind: "wrap-up", label: "Wrap-up", owner: "artist" },
];

const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;

export const attentionFields = ["Entrance", "Arrival", "Day-of contact"] as const;
export type AttentionField = (typeof attentionFields)[number];

export type OperationalRevision = {
  id: string;
  field: AttentionField;
  previous: string;
  next: string;
  author: "Organizer";
  at: string;
  acknowledgedAt: string | null;
};

export type EventOperations = {
  address: string;
  entrance: string;
  parking: string;
  contactName: string;
  contactPhone: string;
  setupNeeds: string;
  arrival: string;
  schedule: { kind: Exclude<ScheduleKind, "performance" | "arrival">; time: string }[];
  revisions: OperationalRevision[];
};

export type OperationsPatch = {
  address?: string;
  entrance?: string;
  parking?: string;
  contactName?: string;
  contactPhone?: string;
  setupNeeds?: string;
  arrival?: string;
  times?: { kind: ScheduleKind; time: string }[];
};

export type ScheduleRow = {
  kind: ScheduleKind;
  label: string;
  time: string;
  by: DetailSource;
  missing: boolean;
};

export type EventDetailsView = {
  venueName: string;
  dateLabel: string;
  nextLabel: string;
  nextTime: string;
  directionsHref: string | null;
  entrance: string;
  entranceDiffers: boolean;
  mainAddress: string;
  parking: string;
  contactName: string;
  contactPhone: string;
  contactHref: string | null;
  setupNeeds: string;
  arrivalNeeded: boolean;
  arrivalAction: boolean;
  schedule: ScheduleRow[];
  fields: { kind: ScheduleKind; label: string }[];
  attention: AttentionItem[];
  notice: string | null;
};

export type AttentionItem = {
  id: string;
  field: AttentionField;
  previous: string;
  next: string;
  author: "Organizer";
  localTime: string;
  status: "Awaiting acknowledgment" | "Acknowledged";
  action: string | null;
};

export function emptyOperations(): EventOperations {
  return {
    address: "",
    entrance: "",
    parking: "",
    contactName: "",
    contactPhone: "",
    setupNeeds: "",
    arrival: "",
    schedule: [],
    revisions: [],
  };
}

export function serviceActivities(service: string): Activity[] {
  const text = service.toLowerCase();
  if (text.includes("photo") || text.includes("portrait")) return photo;
  if (/\b(quartet|strings?|ceremony|music|band|dj)\b/.test(text)) return music;
  return general;
}

export function usableAddress(value: string) {
  const text = value.trim();
  return (
    text.length >= 8 &&
    text.length <= 300 &&
    /\d/.test(text) &&
    /\b(street|st|avenue|ave|road|rd|boulevard|blvd|way|drive|dr|place|pl|lane|ln|parkway|pkwy)\b/i.test(
      text,
    )
  );
}

export function readOperations(value: unknown): EventOperations {
  const empty = emptyOperations();
  if (!value || typeof value !== "object") return empty;
  const record = value as Record<string, unknown>;
  const text = (key: string, max: number) =>
    typeof record[key] === "string" ? record[key].trim().slice(0, max) : "";
  const arrival = text("arrival", 5);
  const schedule = Array.isArray(record["schedule"])
    ? record["schedule"].flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const row = item as Record<string, unknown>;
        const kind = row["kind"];
        const time = row["time"];
        if (typeof kind !== "string" || typeof time !== "string" || !CLOCK.test(time)) return [];
        if (kind === "performance" || kind === "arrival" || !scheduleKinds.includes(kind as ScheduleKind))
          return [];
        return [{ kind: kind as EventOperations["schedule"][number]["kind"], time }];
      })
    : [];
  return {
    address: text("address", 300),
    entrance: text("entrance", 300),
    parking: text("parking", 500),
    contactName: text("contactName", 80),
    contactPhone: text("contactPhone", 40),
    setupNeeds: text("setupNeeds", 1000),
    arrival: CLOCK.test(arrival) ? arrival : "",
    schedule,
    revisions: readRevisions(record["revisions"]),
  };
}

export function withAttentionRevisions(previous: EventOperations, next: EventOperations, at: string) {
  const revisions = [...previous.revisions];
  const add = (field: AttentionField, before: string, after: string) => {
    if (before === after) return;
    revisions.push({
      id: `rev-${revisions.length + 1}`,
      field,
      previous: before || "Not set",
      next: after || "Not set",
      author: "Organizer",
      at,
      acknowledgedAt: null,
    });
  };
  add("Entrance", previous.entrance.trim(), next.entrance.trim());
  add("Arrival", previous.arrival ? clockLabel(previous.arrival) : "", next.arrival ? clockLabel(next.arrival) : "");
  add("Day-of contact", contactLabel(previous), contactLabel(next));
  return { ...next, revisions };
}

/** A click records acknowledgment only for the revision id the screen still has. */
export function acknowledgeAttention(operations: EventOperations, revisionId: string, at: string) {
  const revision = operations.revisions.find((item) => item.id === revisionId);
  const latest = revision
    ? [...operations.revisions].reverse().find((item) => item.field === revision.field)
    : undefined;
  if (!revision || !latest || latest.id !== revision.id || latest.acknowledgedAt) {
    return { operations, applied: false as const };
  }
  return {
    applied: true as const,
    operations: {
      ...operations,
      revisions: operations.revisions.map((item) =>
        item.id === revisionId ? { ...item, acknowledgedAt: at } : item,
      ),
    },
  };
}

export function bookingUpdateNotice(configured: boolean) {
  if (!configured) {
    return {
      delivered: false as const,
      reason: "This update is on the booking. Notifications are not connected.",
    };
  }
  return { delivered: true as const, reason: null };
}

export function applyOperations(
  service: string,
  current: EventOperations,
  viewer: DetailViewer,
  patch: OperationsPatch,
) {
  const activities = serviceActivities(service);
  const owned = new Set(
    activities.filter((item) => item.owner === (viewer === "guest" ? "organizer" : "artist")).map((item) => item.kind),
  );
  if (viewer === "artist" && organizerField(patch)) {
    return { operations: current, error: "The organizer adds the entrance, parking, and day-of contact." };
  }
  if (viewer === "guest" && (patch.setupNeeds != null || patch.times?.some((item) => item.kind !== "arrival" && item.kind !== "reception"))) {
    return { operations: current, error: "The artist records setup needs." };
  }
  const times = patch.times ?? [];
  for (const item of times) {
    if (item.kind === "performance" || !owned.has(item.kind)) {
      return { operations: current, error: "This time is not part of this service." };
    }
    if (item.time !== "" && !CLOCK.test(item.time)) return { operations: current, error: "Check the time." };
  }
  if (patch.arrival != null && patch.arrival !== "" && !CLOCK.test(patch.arrival)) {
    return { operations: current, error: "Check the time." };
  }
  if (patch.arrival != null && !owned.has("arrival")) {
    return { operations: current, error: "This time is not part of this service." };
  }
  const next = { ...current, schedule: current.schedule.filter((item) => !owned.has(item.kind)) };
  if (viewer === "guest") {
    if (patch.address != null) next.address = clip(patch.address, 300);
    if (patch.entrance != null) next.entrance = clip(patch.entrance, 300);
    if (patch.parking != null) next.parking = clip(patch.parking, 500);
    if (patch.contactName != null) next.contactName = clip(patch.contactName, 80);
    if (patch.contactPhone != null) next.contactPhone = clip(patch.contactPhone, 40);
    if (patch.arrival != null) next.arrival = patch.arrival;
  } else if (patch.setupNeeds != null) {
    next.setupNeeds = clip(patch.setupNeeds, 1000);
  }
  for (const item of times) {
    if (item.kind === "arrival") next.arrival = item.time;
    else if (item.kind !== "performance" && item.time) {
      next.schedule = [...next.schedule, { kind: item.kind, time: item.time }];
    }
  }
  return { operations: next, error: null };
}

export function eventDetailsView(input: {
  confirmed: boolean;
  service: string;
  venueName: string;
  dateLabel: string;
  performanceLabel: string;
  performanceStart: string;
  timeZone: string;
  operations: EventOperations;
  viewer: DetailViewer;
  notificationsConfigured: boolean;
}): EventDetailsView | null {
  if (!input.confirmed || !CLOCK.test(input.performanceStart)) return null;
  const activities = serviceActivities(input.service);
  const rows = activities.map((activity) => rowFor(activity, input));
  const missingArrival = rows.find((item) => item.kind === "arrival" && item.missing);
  const schedule = [
    ...(missingArrival ? [missingArrival] : []),
    ...rows
      .filter((item) => !item.missing)
      .sort(
        (a, b) => minutes(clockOf(a, input.performanceStart)) - minutes(clockOf(b, input.performanceStart)),
      ),
    ...rows.filter((item) => item.missing && item.kind !== "arrival"),
  ];
  const next = schedule.find((item) => !item.missing);
  if (!next) return null;
  const entrance = input.operations.entrance.trim();
  const mainAddress = input.operations.address.trim();
  const entranceUsable = usableAddress(entrance);
  const mainUsable = usableAddress(mainAddress);
  const entranceDiffers = entranceUsable && normalize(entrance) !== normalize(mainAddress);
  const directionsTarget = entranceDiffers ? entrance : mainUsable ? mainAddress : null;
  const phone = telHref(input.operations.contactPhone);
  return {
    venueName: input.venueName,
    dateLabel: input.dateLabel,
    nextLabel: next.label,
    nextTime: next.time,
    directionsHref: directionsTarget
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(directionsTarget)}`
      : null,
    entrance,
    entranceDiffers,
    mainAddress,
    parking: input.operations.parking.trim(),
    contactName: input.operations.contactName.trim(),
    contactPhone: input.operations.contactPhone.trim(),
    contactHref: phone,
    setupNeeds: input.operations.setupNeeds.trim(),
    arrivalNeeded: Boolean(missingArrival),
    arrivalAction: Boolean(missingArrival) && input.viewer === "guest",
    schedule,
    fields: activities
      .filter((item) => item.owner === (input.viewer === "guest" ? "organizer" : "artist") && item.kind !== "performance")
      .map((item) => ({ kind: item.kind, label: item.label })),
    attention: attentionItems(input.operations, input.viewer, input.timeZone),
    notice: input.operations.revisions.length ? bookingUpdateNotice(input.notificationsConfigured).reason : null,
  };
}

function attentionItems(operations: EventOperations, viewer: DetailViewer, timeZone: string): AttentionItem[] {
  const latest = new Map<AttentionField, OperationalRevision>();
  for (const item of operations.revisions) latest.set(item.field, item);
  const current = [...latest.values()];
  if (viewer === "guest") return current.reverse().map((item) => attentionItem(item, timeZone, false));
  const pending = current.filter((item) => !item.acknowledgedAt);
  const actionable = pending.at(-1);
  return pending.reverse().map((item) => attentionItem(item, timeZone, item.id === actionable?.id));
}

function attentionItem(item: OperationalRevision, timeZone: string, actionable: boolean): AttentionItem {
  return {
    id: item.id,
    field: item.field,
    previous: item.previous,
    next: item.next,
    author: item.author,
    localTime: localUpdateTime(item.at, timeZone),
    status: item.acknowledgedAt ? "Acknowledged" : "Awaiting acknowledgment",
    action: actionable ? acknowledgeLabel(item.field) : null,
  };
}

function acknowledgeLabel(field: AttentionField) {
  if (field === "Entrance") return "Acknowledge entrance change.";
  if (field === "Arrival") return "Acknowledge arrival change.";
  return "Acknowledge day-of contact change.";
}

function readRevisions(value: unknown): OperationalRevision[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const field = row["field"];
    const id = row["id"];
    const previous = row["previous"];
    const next = row["next"];
    const at = row["at"];
    if (typeof id !== "string" || typeof previous !== "string" || typeof next !== "string" || typeof at !== "string") {
      return [];
    }
    if (field !== "Entrance" && field !== "Arrival" && field !== "Day-of contact") return [];
    const acknowledgedAt = row["acknowledgedAt"];
    return [
      {
        id,
        field,
        previous,
        next,
        author: "Organizer" as const,
        at,
        acknowledgedAt: typeof acknowledgedAt === "string" ? acknowledgedAt : null,
      },
    ];
  });
}

function contactLabel(operations: EventOperations) {
  return [operations.contactName.trim(), operations.contactPhone.trim()].filter(Boolean).join(" · ");
}

function localUpdateTime(iso: string, timeZone: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(date);
}

function rowFor(
  activity: Activity,
  input: { operations: EventOperations; performanceLabel: string; performanceStart: string },
): ScheduleRow {
  if (activity.kind === "performance") {
    return {
      kind: activity.kind,
      label: activity.label,
      time: input.performanceLabel,
      by: "Agreement",
      missing: false,
    };
  }
  if (activity.kind === "arrival") {
    const time = input.operations.arrival;
    return {
      kind: activity.kind,
      label: activity.label,
      time: time ? clockLabel(time) : "Arrival time needed",
      by: "Organizer",
      missing: !time,
    };
  }
  const saved = input.operations.schedule.find((item) => item.kind === activity.kind);
  return {
    kind: activity.kind,
    label: activity.label,
    time: saved ? clockLabel(saved.time) : "Not scheduled",
    by: activity.owner === "artist" ? "Artist" : "Organizer",
    missing: !saved,
  };
}

function clockOf(row: ScheduleRow, performanceStart: string) {
  if (row.kind === "performance") return performanceStart;
  const match = row.time.match(/^(\d{1,2}):(\d{2}) (AM|PM)$/);
  if (!match) return performanceStart;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  if (match[3] === "PM" && hour < 12) hour += 12;
  if (match[3] === "AM" && hour === 12) hour = 0;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function organizerField(patch: OperationsPatch) {
  return (
    patch.address != null ||
    patch.entrance != null ||
    patch.parking != null ||
    patch.contactName != null ||
    patch.contactPhone != null ||
    patch.arrival != null
  );
}

function clip(value: string, max: number) {
  return value.trim().slice(0, max);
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

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function telHref(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return null;
  return `tel:+${digits.length === 10 ? `1${digits}` : digits}`;
}
