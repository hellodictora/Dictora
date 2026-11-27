import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { verifyMyPhone } from "@/lib/app/phone-verification.functions";
export function PhoneVerification() {
  const verify = useServerFn(verifyMyPhone);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  return (
    <section className="mt-8 max-w-xl border-t border-border pt-6">
      <h2 className="font-serif text-2xl">Booking SMS</h2>
      <form
        className="mt-4 space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            const r = await verify({ data: { phone, code: sent ? code : undefined } });
            setStatus(
              r.status === "setup_needed"
                ? "Phone verification activates when Twilio is connected."
                : r.status === "verified"
                  ? "Phone verified. SMS still requires your opt-in and an active sender."
                  : r.status === "invalid_code"
                    ? "That code was not approved. Please try again."
                    : "Code sent.",
            );
            if (r.status === "code_sent") setSent(true);
          } catch {
            setStatus("Verification could not finish. Request a fresh code and try again.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="block text-sm">
          Phone number
          <input
            type="tel"
            autoComplete="tel"
            required
            value={phone}
            maxLength={16}
            onChange={(e) => {
              setPhone(e.target.value);
              setSent(false);
            }}
            placeholder="+1…"
            className="mt-2 block min-h-11 w-full rounded-md border border-input bg-background px-3"
          />
        </label>
        {sent && (
          <label className="block text-sm">
            Verification code
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              value={code}
              maxLength={10}
              onChange={(e) => setCode(e.target.value)}
              className="mt-2 block min-h-11 w-full rounded-md border border-input bg-background px-3"
            />
          </label>
        )}
        <Button disabled={busy}>
          {busy ? "Checking…" : sent ? "Verify phone" : "Send verification code"}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {status}
        </p>
      </form>
    </section>
  );
}
