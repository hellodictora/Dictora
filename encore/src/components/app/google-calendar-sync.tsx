import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { syncMyGoogleCalendar } from "@/lib/app/calendar-sync.functions";
export function GoogleCalendarSync() {
  const sync = useServerFn(syncMyGoogleCalendar);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  return (
    <section className="mt-8 border-t border-border pt-6">
      <h2 className="font-serif text-2xl">Google Calendar availability</h2>
      <Button
        className="mt-4"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const r = await sync();
            setStatus(
              r.status === "synced"
                ? `Synced ${r.imported} calendar blocks and ${r.exported} confirmed bookings.`
                : r.status === "conflicts"
                  ? `${r.conflicts} calendar conflicts need review. Existing bookings are unchanged.`
                  : r.status === "busy"
                    ? "A sync is already running."
                    : r.status === "reconnect_required"
                      ? "Reconnect Google Calendar to renew access."
                      : "Connect Google Calendar in settings first.",
            );
          } catch {
            setStatus("Calendar sync could not finish. Existing bookings are unchanged.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Syncing…" : "Sync Google Calendar"}
      </Button>
      <p role="status" className="mt-3 text-sm text-muted-foreground">
        {status}
      </p>
    </section>
  );
}
