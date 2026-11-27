import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { exportBookingCalendar } from "@/lib/app/mobile.functions";
export function CalendarExport({ bookingId }: { bookingId: string }) {
  const call = useServerFn(exportBookingCalendar);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="mt-3">
      <Button
        variant="outline"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            const { ics } = await call({ data: { id: bookingId } });
            const url = URL.createObjectURL(
              new Blob([ics], { type: "text/calendar;charset=utf-8" }),
            );
            const a = document.createElement("a");
            a.href = url;
            a.download = "encore-booking.ics";
            a.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          } catch (e) {
            setError(e instanceof Error ? e.message : "Calendar export unavailable.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <CalendarPlus />
        Add to calendar
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
