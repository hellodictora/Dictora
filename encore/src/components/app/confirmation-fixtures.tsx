import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/app/locale";
import { confirmationCases, simultaneousConfirmation, type GuestBookingView, type CalendarView } from "@/lib/app/booking-confirmation";
import { PersonFace } from "./person-face";

const guestFaces: Record<string, string> = {
  Ada: "/encore/assets/photos/studio-08.jpg",
  Bea: "/encore/assets/photos/studio-06.jpg",
};

type ShownCase = {
  id: string;
  title: string;
  calendar: CalendarView[];
  guests: GuestBookingView[];
  holds: [];
};

export function ConfirmationFixtures({ view }: { view: "calendar" | "guests" }) {
  const { t } = useLocale();
  const [race, setRace] = useState<ShownCase | null>(null);
  const [requested, setRequested] = useState<Record<string, boolean>>({});
  const cases = confirmationCases();
  const shown: ShownCase[] = race ? [...cases, race] : cases;
  useEffect(() => {
    void simultaneousConfirmation().then((result) =>
      setRace({
        id: result.id,
        title: result.title,
        calendar: result.calendar,
        guests: result.guests,
        holds: result.holds,
      }),
    );
  }, []);
  return (
    <div className="mt-8 space-y-10">
      <p className="max-w-2xl text-sm text-muted-foreground">
        {t("An inquiry leaves the date open. Encore does not place a temporary hold.")}
      </p>
      {shown.map((item) => (
        <section key={item.id} data-confirmation-case={item.id} className="min-w-0 border-t border-border pt-6">
          <h2 className="font-serif text-3xl">{t(item.title)}</h2>
          {view === "calendar" ? (
            <CalendarList entries={item.calendar} />
          ) : (
            <div className="mt-4 space-y-4">
              {item.guests.map((guest) => (
                <article key={guest.bookingId} className="min-w-0 border-b border-border pb-4">
                  <h3 className="flex min-w-0 items-center gap-3 font-serif text-2xl">
                    <PersonFace src={guestFaces[guest.guestName] ?? null} name={guest.guestName} />
                    <span className="min-w-0">{guest.guestName}</span>
                  </h3>
                  <p className="mt-1 break-words text-sm">{guest.artistName}</p>
                  <p className="mt-1 break-words text-sm">{guest.detail}</p>
                  <p className="mt-2 text-sm font-medium">{t(guest.statusLabel)}</p>
                  {guest.message ? <p className="mt-2 text-sm">{t(guest.message)}</p> : null}
                  {guest.action === "add-time" ? (
                    <p className="mt-2 text-sm">{t("Add the start and end time before confirming this time.")}</p>
                  ) : null}
                  {guest.action === "request-another-time" ? (
                    requested[guest.bookingId] ? (
                      <p className="mt-3 text-sm">{t("Another time requested.")}</p>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        className="mt-3 h-11"
                        onClick={() => setRequested((current) => ({ ...current, [guest.bookingId]: true }))}
                      >
                        {t("Request another time")}
                      </Button>
                    )
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}

function CalendarList({ entries }: { entries: CalendarView[] }) {
  const { t } = useLocale();
  if (!entries.length) {
    return <p className="mt-4 text-sm">{t("No confirmed booking. This date stays open.")}</p>;
  }
  return (
    <ul className="mt-4 space-y-3">
      {entries.map((entry) => (
        <li key={entry.bookingId} className="flex min-w-0 items-center gap-3 border-b border-border pb-3 text-sm">
          <PersonFace src={guestFaces[entry.guestName] ?? null} name={entry.guestName} className="size-10" />
          <span>
          <span className="block font-medium">{entry.guestName}</span>
          <span className="mt-1 block break-words">{entry.label}</span>
          <span className="mt-1 block">{t("Booked")}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function useConfirmationFixtures() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    setEnabled(window.location.hash === "#confirmation-fixtures");
  }, []);
  return enabled;
}
