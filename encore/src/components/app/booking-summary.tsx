import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { currentAgreement, pendingAgreement } from "@/lib/app/agreement-review";
import { bookingSummary, type BookingViewer, type SavedInquiry } from "@/lib/app/availability-inquiry";
import { paymentAmounts } from "@/lib/app/booking-payment";
import { useLocale } from "@/lib/app/locale";
import { AgreementReview } from "./agreement-review";
import { EventDetails } from "./event-details";
import { EventProgress } from "./event-progress";
import { PersonFace } from "./person-face";

/** The accepted quote is the summary. One sentence says who acts, and one action is theirs. */
export function BookingSummary({
  inquiry,
  viewer,
  portrait,
  onUpdated,
  children,
}: {
  inquiry: SavedInquiry;
  viewer: BookingViewer;
  portrait?: string | null;
  onUpdated: () => void;
  children?: ReactNode;
}) {
  const { t } = useLocale();
  const summary = bookingSummary(inquiry, viewer);
  const payment = currentAgreement(inquiry.agreements)?.payment ?? null;
  const pending = pendingAgreement(inquiry.agreements, inquiry.agreedAgreementId);
  const amounts = payment ? paymentAmounts(payment) : null;
  if (!summary) return null;
  return (
    <section aria-label={t("Booking")} data-booking-summary={inquiry.inquiryKey} className="grid min-w-0 gap-2">
      <h2 className="flex min-w-0 items-center gap-3 font-serif text-3xl">
        <PersonFace src={portrait} name={summary.artistName} />
        <span className="min-w-0 break-words">{summary.artistName}</span>
      </h2>
      <p data-event-date className="text-sm">
        {summary.dateLabel}
      </p>
      <p data-event-time className="text-sm">
        {summary.timeLabel}
      </p>
      {pending ? (
        <p data-pending-revision className="max-w-2xl text-sm">
          {t("The agreed terms stay in place while this revision is pending.")}
        </p>
      ) : null}
      <p data-venue className="break-words text-sm">
        {summary.venue}
      </p>
      <p data-service className="break-words text-sm">
        {summary.service}
      </p>
      <p data-total className="font-serif text-4xl break-words">
        {summary.totalLabel}
      </p>
      <p data-next-step className="mt-3 text-sm">
        {t(summary.turn.sentence)}
      </p>
      {summary.turn.action ? (
        <Button
          type="button"
          className="mt-1 h-11 w-full sm:w-auto sm:justify-self-start"
          data-primary-action={summary.turn.action}
          onClick={() =>
            document
              .getElementById(
                summary.turn.action === "Update the agreement"
                  ? `revise-${inquiry.inquiryKey}`
                  : `agreement-${inquiry.inquiryKey}`,
              )
              ?.scrollIntoView({ block: "start" })
          }
        >
          {t(summary.turn.action)}
        </Button>
      ) : null}
      <EventProgress inquiry={inquiry} viewer={viewer} onUpdated={onUpdated} />
      <EventDetails inquiry={inquiry} viewer={viewer} onUpdated={onUpdated} />
      <div className="mt-4 divide-y divide-border border-y border-border">
        <AgreementReview inquiry={inquiry} viewer={viewer} onUpdated={onUpdated} />
        <details>
          <summary className="cursor-pointer py-3 text-sm font-medium">{t("Payment history")}</summary>
          <div className="grid gap-2 pb-4 text-sm">
            {amounts ? (
              <>
                <p>
                  {t("Deposit")} {amounts.deposit}
                </p>
                <p>
                  {t("Currency")} {amounts.currency}
                </p>
                <p>
                  {t("Balance due")} {amounts.balance}
                </p>
                <p>
                  {t("Due date")} {amounts.dueDate}
                </p>
                {amounts.zero ? <p>{t("No deposit is due.")}</p> : null}
              </>
            ) : (
              <p className="text-muted-foreground">
                {t("The accepted terms do not include a deposit, balance, or due date.")}
              </p>
            )}
            <p className="text-muted-foreground">
              {t("Payments activate when Stripe is connected. These test transactions are not a charge.")}
            </p>
          </div>
        </details>
        <details>
          <summary className="cursor-pointer py-3 text-sm font-medium">{t("Conversation")}</summary>
          <div className="grid min-w-0 gap-3 pb-4">{children}</div>
        </details>
      </div>
    </section>
  );
}

export function ArtistCalendar({ inquiries }: { inquiries: SavedInquiry[] }) {
  const { t } = useLocale();
  const entries = inquiries.flatMap((inquiry) => {
    const summary = bookingSummary(inquiry, "artist");
    return summary ? [{ inquiry, summary }] : [];
  });
  return (
    <section aria-label={t("Calendar")} className="mt-8">
      <h2 className="font-serif text-2xl">{t("Calendar")}</h2>
      {entries.length ? (
        <ul className="mt-3 divide-y divide-border border-y border-border">
          {entries.map(({ inquiry, summary }) => (
            <li key={inquiry.inquiryKey} data-calendar-step={summary.turn.step} className="grid gap-1 py-3 text-sm">
              <p className="break-words font-medium">{inquiry.guestName}</p>
              <p>{summary.dateLabel}</p>
              <p>{summary.timeLabel}</p>
              <p>{summary.venue}</p>
              <p>{summary.totalLabel}</p>
              <p className="font-medium">{t(summary.turn.step)}</p>
              <p>{t(summary.turn.sentence)}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">{t("No confirmed booking. This date stays open.")}</p>
      )}
    </section>
  );
}
