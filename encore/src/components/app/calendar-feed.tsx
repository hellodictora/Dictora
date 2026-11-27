import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { exportConfirmedCalendar, rotateCalendarFeed } from "@/lib/app/calendar-feed.functions";

export function CalendarFeed() {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const revoke = useServerFn(rotateCalendarFeed);
  const download = useServerFn(exportConfirmedCalendar);
  async function run(action: "download" | "revoke") {
    setBusy(true);
    setStatus("");
    try {
      if (action === "revoke") {
        await revoke({ data: { revoke: true } });
        setStatus("Older shared calendar links are revoked.");
        return;
      }
      const { ics } = await download();
      const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "encore-bookings.ics";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus("Your confirmed bookings downloaded to this device.");
    } catch {
      setStatus("Calendar settings could not update.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="mt-10 border-t border-border pt-6">
      <h2 className="font-serif text-2xl">Private calendar</h2>
      <p className="mt-3 text-sm text-muted-foreground">
        Download confirmed bookings for this signed-in account. Shared links no longer show booking
        times.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button disabled={busy} onClick={() => void run("download")}>
          Download confirmed bookings
        </Button>
        <Button disabled={busy} variant="outline" onClick={() => void run("revoke")}>
          Revoke old calendar links
        </Button>
      </div>
      {status && (
        <p role="status" className="mt-3 text-sm">
          {status}
        </p>
      )}
    </section>
  );
}
