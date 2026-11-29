/** Live status for a confirmed booking. It does not settle a balance or release a payout. */
export const progressSteps = ["arrived", "ready", "complete"] as const;
export type ProgressStep = (typeof progressSteps)[number];

export type ProgressEntry = {
  id: string;
  step: ProgressStep;
  at: string;
  actor: "Artist";
  correctedAt: string | null;
};

export type ProgressCopy = {
  action: string;
  saved: string;
  status: string;
};

const liveCopy: Record<ProgressStep, ProgressCopy> = {
  arrived: { action: "Mark arrived", saved: "Arrival saved.", status: "Arrived" },
  ready: { action: "Mark ready", saved: "Ready saved.", status: "Ready" },
  complete: {
    action: "Mark performance complete",
    saved: "Performance saved.",
    status: "Performance complete",
  },
};

const photoCopy: Record<ProgressStep, ProgressCopy> = {
  arrived: liveCopy.arrived,
  ready: {
    action: "Mark ready to photograph",
    saved: "Ready saved.",
    status: "Ready to photograph",
  },
  complete: {
    action: "Mark coverage complete",
    saved: "Coverage saved.",
    status: "Coverage complete",
  },
};

const serviceCopy: Record<ProgressStep, ProgressCopy> = {
  arrived: liveCopy.arrived,
  ready: liveCopy.ready,
  complete: {
    action: "Mark service complete",
    saved: "Service saved.",
    status: "Service complete",
  },
};

export function progressCopy(service: string) {
  const text = service.toLowerCase();
  if (text.includes("photo") || text.includes("portrait")) return photoCopy;
  if (/\b(quartet|strings?|ceremony|music|band|dj|performance)\b/.test(text)) return liveCopy;
  return serviceCopy;
}

export function readProgress(value: unknown): ProgressEntry[] {
  if (!Array.isArray(value)) return [];
  const steps = new Set<string>(progressSteps);
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as ProgressEntry;
    if (typeof row.id !== "string" || !steps.has(row.step) || typeof row.at !== "string") return [];
    return [
      {
        id: row.id.slice(0, 80),
        step: row.step,
        at: row.at,
        actor: "Artist" as const,
        correctedAt: typeof row.correctedAt === "string" ? row.correctedAt : null,
      },
    ];
  });
}

export function latestProgress(entries: ProgressEntry[]) {
  return [...entries].reverse().find((item) => !item.correctedAt) ?? null;
}

export function nextProgressStep(entries: ProgressEntry[]): ProgressStep | null {
  const latest = latestProgress(entries);
  if (!latest) return "arrived";
  const index = progressSteps.indexOf(latest.step);
  return progressSteps[index + 1] ?? null;
}

export function formatProgressTime(iso: string, timeZone: string) {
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

export type ProgressSaveResult = {
  entries: ProgressEntry[];
  saved: boolean;
  unsent: boolean;
  unchanged: boolean;
  error: string | null;
  entry: ProgressEntry | null;
  notice: string | null;
  settled: false;
  payoutReleased: false;
};

function untouched(entries: ProgressEntry[], error: string | null, unsent: boolean): ProgressSaveResult {
  return {
    entries,
    saved: false,
    unsent,
    unchanged: true,
    error,
    entry: null,
    notice: null,
    settled: false,
    payoutReleased: false,
  };
}

/** The first successful save for an attempt id is the only arrival, ready, or completion entry. */
export function applyProgressSave(
  entries: ProgressEntry[],
  attemptId: string,
  step: ProgressStep,
  at: string,
  online: boolean,
  service: string,
): ProgressSaveResult {
  if (!online) return untouched(entries, "This update is unsent.", true);
  const copy = progressCopy(service)[step];
  const existing = entries.find((item) => item.id === attemptId);
  if (existing) {
    return {
      entries,
      saved: true,
      unsent: false,
      unchanged: true,
      error: null,
      entry: existing,
      notice: copy.saved,
      settled: false,
      payoutReleased: false,
    };
  }
  const latest = latestProgress(entries);
  if (latest?.step === step) {
    return {
      entries,
      saved: true,
      unsent: false,
      unchanged: true,
      error: null,
      entry: latest,
      notice: copy.saved,
      settled: false,
      payoutReleased: false,
    };
  }
  if (nextProgressStep(entries) !== step) return untouched(entries, "Save the current step first.", false);
  const entry: ProgressEntry = { id: attemptId, step, at, actor: "Artist", correctedAt: null };
  return {
    entries: [...entries, entry],
    saved: true,
    unsent: false,
    unchanged: false,
    error: null,
    entry,
    notice: copy.saved,
    settled: false,
    payoutReleased: false,
  };
}

/** An accidental tap stays in the history and the previous step becomes current again. */
export function applyProgressCorrection(
  entries: ProgressEntry[],
  entryId: string,
  at: string,
  online: boolean,
): ProgressSaveResult {
  if (!online) return untouched(entries, "This update is unsent.", true);
  const target = entries.find((item) => item.id === entryId);
  if (!target) return untouched(entries, "This update cannot be corrected.", false);
  if (target.correctedAt) {
    return {
      entries,
      saved: true,
      unsent: false,
      unchanged: true,
      error: null,
      entry: target,
      notice: null,
      settled: false,
      payoutReleased: false,
    };
  }
  const latest = latestProgress(entries);
  if (!latest || latest.id !== target.id) return untouched(entries, "This update cannot be corrected.", false);
  const entry = { ...target, correctedAt: at };
  return {
    entries: entries.map((item) => (item.id === entryId ? entry : item)),
    saved: true,
    unsent: false,
    unchanged: false,
    error: null,
    entry,
    notice: null,
    settled: false,
    payoutReleased: false,
  };
}

export type ProgressHistoryItem = {
  id: string;
  step: ProgressStep;
  status: string;
  time: string;
  corrected: boolean;
  correctedTime: string | null;
};

export function eventProgressView(input: {
  service: string;
  entries: ProgressEntry[];
  viewer: "artist" | "guest";
  timeZone: string;
}) {
  const copy = progressCopy(input.service);
  const latest = latestProgress(input.entries);
  const step = input.viewer === "artist" ? nextProgressStep(input.entries) : null;
  return {
    latestStatus: latest ? copy[latest.step].status : null,
    latestTime: latest ? formatProgressTime(latest.at, input.timeZone) : null,
    latestId: latest?.id ?? null,
    action: step ? copy[step].action : null,
    actionStep: step,
    history: input.entries.map((item) => ({
      id: item.id,
      step: item.step,
      status: copy[item.step].status,
      time: formatProgressTime(item.at, input.timeZone),
      corrected: Boolean(item.correctedAt),
      correctedTime: item.correctedAt ? formatProgressTime(item.correctedAt, input.timeZone) : null,
    })),
  };
}

const PENDING_KEY = "encore-progress-pending";

export type PendingProgress = {
  inquiryKey: string;
  id: string;
  step: ProgressStep | "correction";
  entryId: string | null;
};

export function readPendingProgress(): PendingProgress | null {
  if (typeof window === "undefined") return null;
  try {
    const parsed = JSON.parse(window.sessionStorage.getItem(PENDING_KEY) || "null") as PendingProgress | null;
    if (!parsed || typeof parsed.inquiryKey !== "string" || typeof parsed.id !== "string") return null;
    if (parsed.step !== "correction" && !(progressSteps as readonly string[]).includes(parsed.step)) return null;
    return {
      inquiryKey: parsed.inquiryKey,
      id: parsed.id,
      step: parsed.step,
      entryId: typeof parsed.entryId === "string" ? parsed.entryId : null,
    };
  } catch {
    return null;
  }
}

export function writePendingProgress(pending: PendingProgress) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));
}

export function clearPendingProgress() {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(PENDING_KEY);
}
