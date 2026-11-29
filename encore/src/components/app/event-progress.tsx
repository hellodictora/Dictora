import { useState } from "react";
import { Button } from "@/components/ui/button";
import { agreedAgreement } from "@/lib/app/agreement-review";
import { correctEventProgress, saveEventProgress, type BookingViewer, type SavedInquiry } from "@/lib/app/availability-inquiry";
import {
  clearPendingProgress,
  eventProgressView,
  readPendingProgress,
  writePendingProgress,
  type PendingProgress,
  type ProgressStep,
} from "@/lib/app/event-progress";
import { useLocale } from "@/lib/app/locale";

/** One live step at a time. The organizer sees the latest status the server saved. */
export function EventProgress({
  inquiry,
  viewer,
  onUpdated,
}: {
  inquiry: SavedInquiry;
  viewer: BookingViewer;
  onUpdated: () => void;
}) {
  const { t } = useLocale();
  const confirmed = inquiry.status === "confirmed" && inquiry.calendarSecured === true;
  const agreement = agreedAgreement(inquiry.agreements, inquiry.agreedAgreementId);
  const service = agreement?.service || inquiry.acceptedQuote?.service || "";
  const timeZone = agreement?.timeZone || inquiry.acceptedQuote?.timeZone || "America/Chicago";
  const view = eventProgressView({
    service,
    entries: inquiry.progress ?? [],
    viewer,
    timeZone,
  });
  const [pending, setPending] = useState<PendingProgress | null>(() => {
    const stored = readPendingProgress();
    return stored?.inquiryKey === inquiry.inquiryKey ? stored : null;
  });
  const [saved, setSaved] = useState<string | null>(null);
  if (!confirmed) return null;
  const unsent = pending != null;
  const online = () => (typeof navigator === "undefined" ? true : navigator.onLine);

  function remember(next: PendingProgress) {
    writePendingProgress(next);
    setPending(next);
    return next;
  }

  function finish(notice: string | null) {
    clearPendingProgress();
    setPending(null);
    setSaved(notice);
    onUpdated();
  }

  function send(step: ProgressStep, attemptId: string) {
    const result = saveEventProgress(inquiry.inquiryKey, attemptId, step, new Date(), online());
    if (!result.saved) return;
    finish(result.notice);
  }

  function correct(entryId: string) {
    const result = correctEventProgress(inquiry.inquiryKey, entryId, new Date(), online());
    if (!result.saved) return;
    finish(null);
  }

  function retry() {
    if (!pending) return;
    if (pending.step === "correction" && pending.entryId) correct(pending.entryId);
    else if (pending.step !== "correction") send(pending.step, pending.id);
  }

  return (
    <section aria-label={t("Event progress")} data-event-progress className="mt-6 min-w-0 border-t border-border pt-5">
      <h3 className="font-serif text-3xl">{t("Event progress")}</h3>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        {t("Event progress does not settle a balance or release a payout.")}
      </p>
      {view.latestStatus ? (
        <>
          <p data-progress-status className="mt-4 font-serif text-3xl">
            {t(view.latestStatus)}
          </p>
          <p data-progress-time className="text-lg">
            {view.latestTime}
          </p>
        </>
      ) : (
        <p className="mt-4 text-lg">{t("No status saved yet.")}</p>
      )}
      {saved ? (
        <p data-progress-saved className="mt-3 text-base">
          {t(saved)}
        </p>
      ) : null}
      {unsent ? (
        <p data-progress-unsent className="mt-3 text-base" role="status">
          {t("This update is unsent.")}
        </p>
      ) : null}
      {viewer === "artist" && unsent ? (
        <Button type="button" className="mt-3 h-11 w-full sm:w-auto" data-progress-action="Retry" onClick={retry}>
          {t("Retry")}
        </Button>
      ) : null}
      {viewer === "artist" && !unsent && view.action && view.actionStep ? (
        <Button
          type="button"
          className="mt-3 h-11 w-full sm:w-auto"
          data-progress-action={view.action}
          onClick={() => {
            const next = remember({
              inquiryKey: inquiry.inquiryKey,
              id: crypto.randomUUID(),
              step: view.actionStep!,
              entryId: null,
            });
            send(view.actionStep!, next.id);
          }}
        >
          {t(view.action)}
        </Button>
      ) : null}
      {viewer === "artist" && !unsent && view.latestId ? (
        <Button
          type="button"
          variant="outline"
          className="mt-3 h-11 w-full sm:w-auto"
          data-progress-correct={view.latestId}
          onClick={() => {
            remember({
              inquiryKey: inquiry.inquiryKey,
              id: `correction:${view.latestId}`,
              step: "correction",
              entryId: view.latestId,
            });
            correct(view.latestId!);
          }}
        >
          {t("Correct this update")}
        </Button>
      ) : null}
      {view.history.length ? (
        <ol data-progress-history className="mt-5 grid gap-3">
          {view.history.map((item) => (
            <li key={item.id} data-progress-entry={item.step} data-progress-id={item.id} className="min-w-0">
              <p className="break-words text-lg">{t(item.status)}</p>
              <p className="text-sm text-muted-foreground">{item.time}</p>
              {item.corrected ? (
                <p className="text-sm">
                  {t("Corrected")} {item.correctedTime}
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
