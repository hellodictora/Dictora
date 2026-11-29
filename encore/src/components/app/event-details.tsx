import { useState } from "react";
import { Button } from "@/components/ui/button";
import { agreedAgreement } from "@/lib/app/agreement-review";
import {
  acknowledgeInquiryRevision,
  eventDateLabel,
  formatQuoteTime,
  saveInquiryEventDetails,
  type BookingViewer,
  type SavedInquiry,
} from "@/lib/app/availability-inquiry";
import { supabasePublicConfigured } from "@/lib/app/supabase-configured";
import {
  emptyOperations,
  eventDetailsView,
  type ScheduleKind,
} from "@/lib/app/event-details";
import { useLocale } from "@/lib/app/locale";

/** Confirmed bookings only. Notes stay with the organizer and artist, outside the conversation. */
export function EventDetails({
  inquiry,
  viewer,
  onUpdated,
}: {
  inquiry: SavedInquiry;
  viewer: BookingViewer;
  onUpdated: () => void;
}) {
  const { t } = useLocale();
  const agreement = agreedAgreement(inquiry.agreements, inquiry.agreedAgreementId);
  const confirmed = inquiry.status === "confirmed" && inquiry.calendarSecured === true;
  const view =
    agreement && confirmed
      ? eventDetailsView({
          confirmed,
          service: agreement.service,
          venueName: agreement.venue || inquiry.location,
          dateLabel: eventDateLabel(agreement.date || inquiry.date, agreement.timeZone),
          performanceLabel: formatQuoteTime(agreement),
          performanceStart: agreement.start,
          timeZone: agreement.timeZone,
          operations: inquiry.operations ?? emptyOperations(),
          viewer,
          notificationsConfigured: supabasePublicConfigured(),
        })
      : null;
  if (!view) return null;
  return (
    <section aria-label={t("Event details")} data-event-details className="mt-8 min-w-0">
      <h3 className="font-serif text-3xl">{t("Event details")}</h3>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        {t("Visible to the organizer and the artist on this booking.")}
      </p>
      {view.attention.length ? (
        <div className="mt-5 grid max-w-3xl gap-4">
          {view.notice ? <p className="text-sm text-muted-foreground">{t(view.notice)}</p> : null}
          {view.attention.map((item) => (
            <article key={item.id} data-revision={item.id} className="border-t border-border pt-4">
              <h4 className="font-serif text-2xl">{t(item.field)}</h4>
              <p className="mt-2 break-words text-lg">
                {t("Previous")} {item.previous === "Not set" ? t("Not set") : item.previous}
              </p>
              <p className="break-words text-lg">
                {t("New")} {item.next === "Not set" ? t("Not set") : item.next}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{t(item.author)}</p>
              <p className="text-sm text-muted-foreground">{item.localTime}</p>
              <p data-revision-status={item.id} className="mt-2 text-base">
                {t(item.status)}
              </p>
              {item.action ? (
                <Button
                  type="button"
                  className="mt-3 h-11"
                  data-acknowledge={item.id}
                  onClick={() => {
                    acknowledgeInquiryRevision(inquiry.inquiryKey, item.id);
                    onUpdated();
                  }}
                >
                  {t(item.action)}
                </Button>
              ) : null}
            </article>
          ))}
        </div>
      ) : null}
      <div className="mt-5 max-w-3xl">
        <p data-venue-name className="break-words font-serif text-4xl">
          {view.venueName}
        </p>
        <p data-event-day className="mt-2 text-xl">
          {view.dateLabel}
        </p>
        <p className="mt-5 text-sm text-muted-foreground">{t("Next")}</p>
        <p data-next-activity className="break-words font-serif text-3xl">
          {t(view.nextLabel)}
        </p>
        <p className="text-xl">{view.nextTime}</p>
        {view.arrivalNeeded ? (
          <div className="mt-4">
            <p data-arrival-needed className="text-lg">
              {t("Arrival time needed")}
            </p>
            <p className="text-sm text-muted-foreground">{t("Organizer")}</p>
            {view.arrivalAction ? (
              <Button
                type="button"
                className="mt-3 h-11"
                onClick={() => document.getElementById(`arrival-${inquiry.inquiryKey}`)?.focus()}
              >
                {t("Add arrival time")}
              </Button>
            ) : null}
          </div>
        ) : null}
        {view.directionsHref ? (
          <Button asChild className="mt-4 h-11">
            <a data-directions href={view.directionsHref} target="_blank" rel="noreferrer">
              {t("Directions")}
            </a>
          </Button>
        ) : null}
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-2 lg:items-start">
        <div className="contents lg:grid lg:content-start lg:gap-6">
          <div className="order-1 min-w-0 lg:order-none" data-entrance>
            {view.entrance ? (
              <>
                <p className="text-sm text-muted-foreground">{t("Entrance")}</p>
                <p className="mt-1 break-words font-serif text-3xl">{view.entrance}</p>
                {view.entranceDiffers ? (
                  <p className="mt-2 break-words text-base">
                    {t("This is the entrance, on a different street from the main address.")}
                  </p>
                ) : null}
                <Source by="Organizer" />
              </>
            ) : (
              <p className="text-lg">{t("Entrance needed")}</p>
            )}
          </div>
          <div className="order-2 min-w-0 lg:order-none">
            <p className="text-sm text-muted-foreground">{t("Day-of contact")}</p>
            {view.contactName ? <p className="mt-1 break-words text-2xl">{view.contactName}</p> : null}
            {view.contactHref ? (
              <Button asChild className="mt-3 h-11">
                <a data-contact-action href={view.contactHref}>
                  {t("Call")} {view.contactName || t("Day-of contact")}
                </a>
              </Button>
            ) : (
              <p className="mt-1 text-lg">{t("Day-of contact needed")}</p>
            )}
            <Source by="Organizer" />
          </div>
          <div className="order-4 min-w-0 lg:order-none">
            {view.mainAddress ? (
              <div className="mb-5">
                <p className="text-sm text-muted-foreground">{t("Main address")}</p>
                <p className="mt-1 break-words text-lg">{view.mainAddress}</p>
                <Source by="Organizer" />
              </div>
            ) : null}
            {view.parking ? (
              <div className="mb-5">
                <p className="text-sm text-muted-foreground">{t("Parking")}</p>
                <p className="mt-1 break-words text-lg">{view.parking}</p>
                <Source by="Organizer" />
              </div>
            ) : null}
            {view.setupNeeds ? (
              <div className="mb-5">
                <p className="text-sm text-muted-foreground">{t("Setup needs")}</p>
                <p className="mt-1 break-words text-lg">{view.setupNeeds}</p>
                <Source by="Artist" />
              </div>
            ) : null}
            <DetailForm inquiry={inquiry} viewer={viewer} onUpdated={onUpdated} />
          </div>
        </div>
        <ol data-schedule className="order-3 min-w-0 divide-y divide-border border-y border-border lg:order-none">
          {view.schedule.map((item) => (
            <li key={item.kind} data-activity={item.kind} className="py-4">
              <p className="font-serif text-2xl">{t(item.label)}</p>
              <p data-performance-time={item.kind === "performance" ? item.time : undefined} className="mt-1 text-lg">
                {item.missing ? t(item.time) : item.time}
              </p>
              <Source by={item.by} />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function DetailForm({
  inquiry,
  viewer,
  onUpdated,
}: {
  inquiry: SavedInquiry;
  viewer: BookingViewer;
  onUpdated: () => void;
}) {
  const { t } = useLocale();
  const agreement = agreedAgreement(inquiry.agreements, inquiry.agreedAgreementId);
  const operations = inquiry.operations ?? emptyOperations();
  const view = agreement
    ? eventDetailsView({
        confirmed: true,
        service: agreement.service,
        venueName: agreement.venue || inquiry.location,
        dateLabel: "",
        performanceLabel: formatQuoteTime(agreement),
        performanceStart: agreement.start,
        timeZone: agreement.timeZone,
        operations,
        viewer,
        notificationsConfigured: supabasePublicConfigured(),
      })
    : null;
  const [address, setAddress] = useState(operations.address);
  const [entrance, setEntrance] = useState(operations.entrance);
  const [parking, setParking] = useState(operations.parking);
  const [contactName, setContactName] = useState(operations.contactName);
  const [contactPhone, setContactPhone] = useState(operations.contactPhone);
  const [setupNeeds, setSetupNeeds] = useState(operations.setupNeeds);
  const [times, setTimes] = useState<Partial<Record<ScheduleKind, string>>>(() => {
    const initial: Partial<Record<ScheduleKind, string>> = {};
    if (operations.arrival) initial.arrival = operations.arrival;
    for (const item of operations.schedule) initial[item.kind] = item.time;
    return initial;
  });
  const [error, setError] = useState("");
  if (!view) return null;
  const details = view;
  function save() {
    const timed = details.fields
      .filter((item) => item.kind !== "arrival")
      .map((item) => ({ kind: item.kind, time: times[item.kind] ?? "" }));
    const result =
      viewer === "guest"
        ? saveInquiryEventDetails(inquiry.inquiryKey, viewer, {
            address,
            entrance,
            parking,
            contactName,
            contactPhone,
            arrival: times.arrival ?? "",
            times: timed,
          })
        : saveInquiryEventDetails(inquiry.inquiryKey, viewer, {
            setupNeeds,
            times: timed,
          });
    setError(result.error ?? "");
    if (!result.error) onUpdated();
  }
  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      {viewer === "guest" ? (
        <>
          <Field label={t("Street address")} value={address} onChange={setAddress} />
          <Field label={t("Entrance")} value={entrance} onChange={setEntrance} multiline />
          <Field label={t("Parking")} value={parking} onChange={setParking} multiline />
          <Field label={t("Day-of contact")} value={contactName} onChange={setContactName} />
          <Field label={t("Phone")} value={contactPhone} onChange={setContactPhone} />
        </>
      ) : (
        <Field label={t("Setup needs")} value={setupNeeds} onChange={setSetupNeeds} multiline />
      )}
      {view.fields.map((item) => (
        <label key={item.kind} className="grid gap-2 text-sm">
          {t(item.label)}
          <input
            id={item.kind === "arrival" ? `arrival-${inquiry.inquiryKey}` : undefined}
            aria-label={t(item.label)}
            type="time"
            value={times[item.kind] ?? ""}
            onChange={(event) => setTimes((current) => ({ ...current, [item.kind]: event.target.value }))}
            className="h-11 w-full rounded-md border border-input bg-background px-3"
          />
        </label>
      ))}
      <Button type="submit" className="h-11 w-full sm:w-auto sm:justify-self-start">
        {t(viewer === "guest" ? "Save event details" : "Save setup")}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {t(error)}
        </p>
      ) : null}
    </form>
  );
}

function Field({
  label,
  value,
  onChange,
  multiline,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
}) {
  const className = "w-full rounded-md border border-input bg-background px-3";
  return (
    <label className="grid gap-2 text-sm">
      {label}
      {multiline ? (
        <textarea
          aria-label={label}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`min-h-24 ${className} py-3`}
        />
      ) : (
        <input
          aria-label={label}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`h-11 ${className}`}
        />
      )}
    </label>
  );
}

function Source({ by }: { by: string }) {
  const { t } = useLocale();
  return <p className="mt-1 text-sm text-muted-foreground">{t(by)}</p>;
}
