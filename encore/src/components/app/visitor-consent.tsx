import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  readVisitorConsent,
  writeVisitorConsent,
  type VisitorConsent,
} from "@/lib/app/visitor-consent";
import { ConsentedTelemetry } from "./consented-telemetry";

export function VisitorPrivacy() {
  const [consent, setConsent] = useState<VisitorConsent | null>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);
  useEffect(() => {
    const saved = readVisitorConsent();
    setConsent(saved);
    setAnalytics(saved?.analytics ?? false);
    setMarketing(saved?.marketing ?? false);
    setOpen(!saved);
    setReady(true);
  }, []);
  function save(value: VisitorConsent) {
    writeVisitorConsent(value);
    setConsent(value);
    setAnalytics(value.analytics);
    setMarketing(value.marketing);
    setOpen(false);
  }
  if (!ready) return null;
  return (
    <>
      <ConsentedTelemetry
        analytics={consent?.analytics === true}
        marketing={consent?.marketing === true}
        accountAttribution={false}
      />
      <div className="mx-auto max-w-7xl px-5 pb-5">
        <Button variant="ghost" onClick={() => setOpen(!open)} aria-expanded={open}>
          Privacy choices
        </Button>
        {open && (
          <section aria-label="Privacy choices" className="mt-3 border-t border-border py-5">
            <h2 className="font-serif text-2xl">Your privacy choices</h2>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Essential account and security storage stays on. Optional analytics and marketing
              measurement are off unless you choose them.
            </p>
            <div className="mt-4 flex flex-wrap gap-5">
              <label className="flex min-h-11 items-center gap-3">
                <Checkbox
                  className="size-5 min-h-5 shrink-0"
                  checked={analytics}
                  onCheckedChange={(v) => setAnalytics(v === true)}
                />
                Optional analytics
              </label>
              <label className="flex min-h-11 items-center gap-3">
                <Checkbox
                  className="size-5 min-h-5 shrink-0"
                  checked={marketing}
                  onCheckedChange={(v) => setMarketing(v === true)}
                />
                Marketing measurement
              </label>
            </div>
            <div className="mt-3 flex flex-wrap gap-3">
              <Button
                variant="outline"
                onClick={() => save({ version: 1, analytics: false, marketing: false })}
              >
                Reject optional
              </Button>
              <Button onClick={() => save({ version: 1, analytics, marketing })}>
                Save choices
              </Button>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
