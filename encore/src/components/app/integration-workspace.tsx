import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { integrationLabels } from "@/lib/app/integrations";
import {
  getIntegrationWorkspace,
  saveIntegrationPreferences,
} from "@/lib/app/integrations.functions";
import { integrationWorkspaceQuery } from "@/lib/app/integrations.queries";
import { accountQuery } from "@/lib/app/queries";
import { CalendarFeed } from "./calendar-feed";
import { MarketManagement } from "./market-management";
import { SocialConnect } from "./social-connect";
import { TikTokImport } from "./tiktok-import";
import { GoogleCalendarSync } from "./google-calendar-sync";
import { PhoneVerification } from "./phone-verification";
import { InstagramConnect } from "./instagram-connect";
export function IntegrationWorkspace() {
  const { data: account } = useSuspenseQuery(accountQuery());
  const { data } = useSuspenseQuery(integrationWorkspaceQuery(account.userId));
  const [preferences, setPreferences] = useState(data.preferences);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const save = useServerFn(saveIntegrationPreferences);
  const qc = useQueryClient();
  return (
    <>
      <h1 className="font-serif text-4xl">Connections & privacy</h1>
      <form
        className="mt-8 max-w-xl space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setStatus("");
          try {
            await save({ data: preferences });
            await qc.invalidateQueries({ queryKey: ["encore", "integrations", account.userId] });
            setStatus("Preferences saved.");
          } catch {
            setStatus("Preferences could not save. Please try again.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="block text-sm" htmlFor="preferred-locale">
          Preferred language
        </label>
        <select
          id="preferred-locale"
          className="min-h-11 rounded-md border border-input bg-background px-3"
          value={preferences.locale}
          onChange={(e) =>
            setPreferences({ ...preferences, locale: e.target.value === "es" ? "es" : "en" })
          }
        >
          <option value="en">English</option>
          <option value="es">Español</option>
        </select>
        {(["analytics_consent", "marketing_consent", "sms_opt_in"] as const).map((key) => (
          <div key={key} className="flex min-h-11 items-center gap-3">
            <Checkbox
              id={key}
              checked={preferences[key]}
              className="size-5 min-h-5"
              onCheckedChange={(value) => setPreferences({ ...preferences, [key]: value === true })}
            />
            <label htmlFor={key} className="text-sm">
              {
                {
                  analytics_consent: "Allow optional product analytics",
                  marketing_consent: "Allow optional marketing measurement",
                  sms_opt_in: "Allow booking SMS when connected",
                }[key]
              }
            </label>
          </div>
        ))}
        <p className="text-sm text-muted-foreground">
          SMS delivery and optional tracking are not active. Email remains deferred.
        </p>
        <Button disabled={busy} type="submit">
          {busy ? "Saving…" : "Save preferences"}
        </Button>
        {status && (
          <p role="status" className="text-sm">
            {status}
          </p>
        )}
      </form>
      <section className="mt-10 border-t border-border pt-6">
        <h2 className="font-serif text-2xl">
          {data.ops ? "Owner setup" : "Artist & event connections"}
        </h2>
        <p className="mt-3 text-sm text-muted-foreground">
          Instagram requires a Professional Creator or Business account. Personal accounts must
          switch account type before connecting.
        </p>
        <ul className="mt-5 divide-y divide-border">
          {data.connections.map((connection) => (
            <li
              className="flex flex-wrap items-center justify-between gap-3 py-4"
              key={connection.id}
            >
              <span className="font-medium">{integrationLabels[connection.id]}</span>
              {(connection.id === "tiktok" || connection.id === "google_calendar") && (
                <SocialConnect connectorId={connection.id} />
              )}
              <span className="text-sm text-muted-foreground">
                Connect in settings · not active
              </span>
            </li>
          ))}
        </ul>
      </section>
      <CalendarFeed />
      <PhoneVerification />
      <InstagramConnect artist={account.roles.includes("artist")} />
      {account.roles.includes("artist") && <TikTokImport />}
      {account.roles.includes("artist") && <GoogleCalendarSync />}
      {data.ops && <MarketManagement markets={data.markets} userId={account.userId} />}
    </>
  );
}
