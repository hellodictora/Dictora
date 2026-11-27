import { useLocale } from "@/lib/app/locale";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { accountQuery, activityQuery } from "@/lib/app/queries";
import { updateProfile } from "@/lib/app/data.functions";
import { appHead } from "@/lib/app/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MobileSettings } from "@/components/app/mobile-settings";
import { DeleteAccount } from "@/components/app/delete-account";
import { AccountLinking } from "@/components/app/account-linking";
export const Route = createFileRoute("/_authenticated/app/_workspace/account")({
  staticData: { sitemap: false },
  head: () => appHead("Account", "Manage your Encore account profile and view your access roles."),
  component: Account,
});
function Account() {
  const { t, locale } = useLocale();
  const { data } = useSuspenseQuery(accountQuery());
  const { data: activity } = useSuspenseQuery(activityQuery());
  const [name, setName] = useState(data.profile?.display_name || "");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const call = useServerFn(updateProfile);
  const qc = useQueryClient();
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setStatus("");
    try {
      await call({ data: { display_name: name } });
      await qc.invalidateQueries({ queryKey: ["encore", "account"] });
      setStatus("Your name is saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your name could not be saved.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h1 className="font-serif text-4xl">{t("Your account")}</h1>
      <form onSubmit={submit} className="mt-8 max-w-md space-y-4">
        <label htmlFor="account-name" className="block text-sm">
          {t("Display name")}
        </label>
        <Input
          id="account-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          required
        />
        <Button disabled={busy} type="submit">
          {t(busy ? "Saving…" : "Save changes")}
        </Button>
        {status && (
          <p role="status" className="text-sm">
            {t(status)}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {t(error)}
          </p>
        )}
      </form>
      <section className="mt-10 border-t border-border pt-6">
        <h2 className="font-serif text-2xl">{t("Your access")}</h2>
        <p className="mt-3 capitalize">{data.roles.join(" · ")}</p>
        <p className="mt-3 text-sm text-muted-foreground">
          {t("Account ID:")} {data.userId}
        </p>
      </section>
      <section className="mt-8 border-t border-border pt-6">
        <h2 className="font-serif text-2xl">{t("VIP membership")}</h2>
        <p className="mt-3">{activity.vip[0]?.tier || t("No active membership")}</p>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("VIP tiers change access and perks, never your price.")}
        </p>
      </section>
      <MobileSettings userId={data.userId} />
      <section className="mt-8 border-t border-border pt-6">
        <Button asChild variant="outline">
          <Link to="/app/connections">{t("Connections & privacy")}</Link>
        </Button>
      </section>
      <DeleteAccount />
      <AccountLinking />
    </>
  );
}
