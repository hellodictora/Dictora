import { useLocale } from "@/lib/app/locale";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { closeEncoreAccount } from "@/lib/app/mobile.functions";
import { supabase } from "@/integrations/supabase/client";
export function DeleteAccount() {
  const { t, locale } = useLocale();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const close = useServerFn(closeEncoreAccount);
  const cache = useQueryClient();
  return (
    <section className="mt-10 border-t border-border pt-6">
      <h2 className="font-serif text-2xl">{t("Delete account")}</h2>
      <p className="my-3 max-w-xl text-sm text-muted-foreground">
        {t(
          "Your sign-in, profile, saved artists and device registrations will be removed or anonymized. Your artist listing will be unpublished. Booking, contract, signature and dispute evidence is retained; Encore’s retention policy still requires attorney review. This does not cancel bookings or resolve outstanding obligations.",
        )}
      </p>
      {!open ? (
        <Button variant="destructive" onClick={() => setOpen(true)}>
          {t("Delete my account")}
        </Button>
      ) : (
        <form
          className="max-w-md space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            setBusy(true);
            setMessage("");
            try {
              const result = await close({
                data: { confirmation: "DELETE", password: String(form.get("password")) },
              });
              setMessage(result.message);
              if (result.closed) {
                await cache.cancelQueries();
                cache.clear();
                await supabase.auth.signOut({ scope: "local" });
                window.location.assign(
                  `/account-deletion?closed=1&complete=${result.ok ? "1" : "0"}`,
                );
              }
            } catch (err) {
              setMessage(err instanceof Error ? err.message : "Deletion could not complete.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="block text-sm">
            {t("Current password")}
            <Input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              maxLength={128}
            />
          </label>
          <p className="text-sm">
            {t("Magic-link accounts can reset their password on the sign-in page first.")}
          </p>
          <label className="block text-sm">
            {t("Type DELETE to confirm")}
            <Input name="confirmation" required pattern="DELETE" maxLength={6} autoComplete="off" />
          </label>
          <div className="flex gap-3">
            <Button variant="destructive" disabled={busy}>
              {busy ? "Deleting…" : "Confirm account deletion"}
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => setOpen(false)}>
              {t("Cancel")}
            </Button>
          </div>
        </form>
      )}
      {message && (
        <p role="alert" className="mt-3 text-sm">
          {message}
        </p>
      )}
    </section>
  );
}
