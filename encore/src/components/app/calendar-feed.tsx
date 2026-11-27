import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { rotateCalendarFeed } from "@/lib/app/calendar-feed.functions";
export function CalendarFeed() {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const rotate = useServerFn(rotateCalendarFeed);
  async function change(revoke: boolean) {
    setBusy(true);
    setStatus("");
    try {
      const r = await rotate({ data: { revoke } });
      setUrl(r.path ? `${window.location.origin}${r.path}` : "");
      setStatus(
        revoke
          ? "Calendar access revoked."
          : "New private link created. Earlier links no longer work.",
      );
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
        Apple Calendar and Outlook · confirmed booking times only. Anyone with this private link can
        read those times.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button disabled={busy} onClick={() => void change(false)}>
          Create new calendar link
        </Button>
        <Button disabled={busy} variant="outline" onClick={() => void change(true)}>
          Revoke calendar access
        </Button>
      </div>
      {url && (
        <div className="mt-4">
          <label htmlFor="private-calendar-url" className="text-sm">
            Private subscription URL
          </label>
          <input
            id="private-calendar-url"
            readOnly
            value={url}
            className="mt-2 w-full rounded-md border border-input bg-background p-3 text-sm"
            onFocus={(e) => e.target.select()}
          />
        </div>
      )}
      {status && (
        <p role="status" className="mt-3 text-sm">
          {status}
        </p>
      )}
    </section>
  );
}
