import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { browseQuery } from "@/lib/app/public-queries";
import { policyEstimate } from "@/lib/app/pricing";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CatalogArtist } from "./artist-grid";
import { packageEstimate, moneyLabel } from "@/lib/app/marketplace";
import { useMarketAction } from "./market-hooks";
import { useAppRole } from "./shell";
import { usePublicBrowse } from "./browse-context";
import { SignInAction } from "./sign-in-action";
import { useLocale } from "@/lib/app/locale";
export function BookingCard({
  artist,
  ask = true,
  date = "",
}: {
  artist: CatalogArtist;
  ask?: boolean;
  date?: string;
}) {
  const { t } = useLocale();
  const { data } = useSuspenseQuery(browseQuery());
  const rate = artist.packages.length ? Math.min(...artist.packages.map((p) => p.price)) : 0;
  return usePublicBrowse() ? (
    <aside
      id="book"
      className="flex scroll-mt-28 flex-col self-start rounded-md border border-border p-5"
    >
      <h2 className="order-2 font-serif text-2xl max-lg:sr-only lg:order-1">
        {t(ask ? "Ask about availability" : "Make it an Encore.")}
      </h2>
      <p className="order-3 mt-2 text-sm text-muted-foreground lg:order-2">
        {t(
          ask
            ? "The date still needs confirmation. A request is not a reservation."
            : "Request first. Review the artist’s quote before accepting.",
        )}
      </p>
      <div className="order-1 lg:order-3 lg:mt-5">
        <SignInAction
          block
          label={ask ? "Ask about availability" : "Sign in to request a booking"}
        />
      </div>
      <div className="order-4 mt-5">
        <Estimate rate={rate} policy={data.policy} />
      </div>
    </aside>
  ) : (
    <PrivateBookingCard artist={artist} ask={ask} date={date} />
  );
}
function Estimate({
  rate,
  policy,
}: {
  rate: number;
  policy: Parameters<typeof policyEstimate>[1];
}) {
  const q = policyEstimate(rate, policy);
  const { t } = useLocale();
  return (
    <dl className="space-y-2 border-t border-border pt-4 text-sm">
      {[
        ["Artist & selected add-ons", rate],
        ["Encore fee", q.fee],
        ["Taxes", q.tax],
        ["Travel", q.travel],
        ["Provisional client subtotal", q.subtotal],
        ["Provisional deposit at signing", q.provisionalDeposit],
        ["Final total", q.total],
      ].map(([label, value]) => (
        <div key={String(label)} className="flex justify-between gap-2">
          <dt>{t(String(label))}</dt>
          <dd>{value == null ? t("Pending") : moneyLabel(Number(value))}</dd>
        </div>
      ))}
      <p className="text-xs text-muted-foreground">
        {t("Balance due before the event. Pending tax and travel are not included.")}
      </p>
    </dl>
  );
}
function PrivateBookingCard({
  artist,
  ask,
  date,
}: {
  artist: CatalogArtist;
  ask: boolean;
  date: string;
}) {
  const { t } = useLocale();
  const { data: browse } = useSuspenseQuery(browseQuery());
  const [id, setId] = useState(artist.packages[0]?.id || "");
  const [guests, setGuests] = useState(50);
  const [extras, setExtras] = useState<string[]>([]);
  const mutation = useMarketAction();
  const navigate = useNavigate();
  const { role } = useAppRole();
  const selected = artist.packages.find((p) => p.id === id);
  const addOns =
    selected && Array.isArray(selected.add_ons)
      ? selected.add_ons.flatMap((v) =>
          v &&
          typeof v === "object" &&
          !Array.isArray(v) &&
          typeof v["name"] === "string" &&
          typeof v["price"] === "number"
            ? [{ name: v["name"], price: v["price"] }]
            : [],
        )
      : [];
  const rate = selected
    ? packageEstimate(
        selected.price,
        selected.price_unit ?? "",
        guests,
        addOns.filter((v) => extras.includes(v.name)).map((v) => v.price),
      )
    : 0;
  const label = ask ? "Ask about availability" : "Request to book";
  return (
    <aside
      id="book"
      className="flex scroll-mt-28 flex-col self-start rounded-md border border-border p-5"
    >
      <h2 className="order-2 font-serif text-2xl max-lg:sr-only lg:order-1">
        {t(ask ? "Ask about availability" : "Make it an Encore.")}
      </h2>
      <p className="order-3 mt-2 text-sm text-muted-foreground lg:order-2">
        {t(
          ask
            ? "The date still needs confirmation. A request is not a reservation."
            : "Request first. Review the artist’s quote before accepting.",
        )}
      </p>
      <Button
        className="order-1 h-12 w-full lg:order-3 lg:mt-5"
        form="artist-booking"
        disabled={!selected || role !== "client" || mutation.isPending}
        type="submit"
      >
        {t(mutation.isPending ? "Sending request…" : label)}
      </Button>
      <form
        id="artist-booking"
        className="order-4 mt-5 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          await mutation
            .mutateAsync({
              action: "request",
              payload: {
                packageId: id,
                guests,
                eventType: String(f.get("eventType")),
                date: String(f.get("date")),
                time: String(f.get("time")),
                venue: String(f.get("venue")),
                notes: String(f.get("notes") || ""),
                addOns: extras,
              },
            })
            .then(() => navigate({ to: "/app/bookings" }))
            .catch(() => {});
        }}
      >
        <label className="block text-sm">
          {t("Package")}
          <select
            aria-label="Booking package"
            value={id}
            onChange={(e) => {
              setId(e.target.value);
              setExtras([]);
            }}
            className="mt-2 h-11 w-full rounded-md border border-input bg-background px-2"
          >
            {artist.packages.map((p) => (
              <option value={p.id} key={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm">
            {t("Date")}
            <Input
              name="date"
              aria-label="Event date"
              type="date"
              required
              defaultValue={date || undefined}
            />
          </label>
          <label className="text-sm">
            {t("Time")}
            <Input name="time" aria-label="Event time" type="time" required defaultValue="18:00" />
          </label>
        </div>
        <label className="block text-sm">
          {t("Guests")}
          <Input
            aria-label="Event guests"
            type="number"
            min={1}
            max={10000}
            required
            value={guests}
            onChange={(e) => setGuests(Number(e.target.value) || 1)}
          />
        </label>
        <label className="block text-sm">
          {t("Event type")}
          <Input
            name="eventType"
            aria-label="Event type"
            placeholder="Wedding, birthday, dinner…"
            required
            maxLength={100}
          />
        </label>
        <label className="block text-sm">
          {t("Venue")}
          <Input
            name="venue"
            aria-label="Event venue"
            placeholder="Venue name and neighborhood"
            required
            maxLength={500}
          />
        </label>
        {addOns.length > 0 && (
          <fieldset>
            <legend className="text-sm">{t("Add-ons")}</legend>
            {addOns.map((v) => (
              <label key={v.name} className="mt-2 flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={extras.includes(v.name)}
                    onChange={(e) =>
                      setExtras((old) =>
                        e.target.checked ? [...old, v.name] : old.filter((n) => n !== v.name),
                      )
                    }
                  />
                  {v.name}
                </span>
                <span>{moneyLabel(v.price)}</span>
              </label>
            ))}
          </fieldset>
        )}
        <label className="block text-sm">
          {t("Notes")}
          <textarea
            name="notes"
            aria-label="Event notes"
            maxLength={4000}
            className="mt-2 min-h-20 w-full rounded-md border border-input bg-background p-3"
          />
        </label>
        <Estimate rate={rate} policy={browse.policy} />
        <p className="text-xs text-muted-foreground">
          {t("Same price for every client. VIP changes perks only. No payment is taken.")}
        </p>
        {role !== "client" && (
          <p className="text-xs text-muted-foreground">
            {t("Booking requests are available in the client view.")}
          </p>
        )}
        {mutation.error && (
          <p role="alert" className="text-sm text-destructive">
            {mutation.error.message}
          </p>
        )}
      </form>
    </aside>
  );
}
