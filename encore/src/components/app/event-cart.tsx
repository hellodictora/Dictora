import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Trash2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { browseQuery } from "@/lib/app/public-queries";
import { moneyLabel } from "@/lib/app/marketplace";
import { policyEstimate, bookingEstimate } from "@/lib/app/pricing";
import { generateMarketplaceDraft } from "@/lib/app/concierge.functions";
import { useMarket } from "./market-hooks";
import { useProfit, useProfitAction } from "./profit-hooks";
import { EncoreProtection } from "./encore-protection";
import { useAppRole } from "./shell";
export function EventCart() {
  const { data } = useProfit();
  const { data: market } = useMarket();
  const { data: browse } = useSuspenseQuery(browseQuery());
  const { role } = useAppRole();
  const action = useProfitAction();
  const [selected, setSelected] = useState<string[]>([]);
  const [editing, setEditing] = useState<string | undefined>();
  const [draft, setDraft] = useState({
    name: "",
    date: "",
    time: "18:00",
    venue: "",
    guests: 50,
    preferences: "",
    companyId: "",
    insurance: false,
    referralCode: "",
  });
  const [rentals, setRentals] = useState<string[]>([]);
  const [pick, setPick] = useState("");
  const [ai, setAi] = useState("");
  const [matches, setMatches] = useState<{ slug: string; name: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const concierge = useServerFn(generateMarketplaceDraft);
  const choices = browse.artists.flatMap((a) => a.packages.map((p) => ({ ...p, artist: a })));
  const chosen = choices.filter((p) => selected.includes(p.id));
  const draftEstimate = policyEstimate(
    chosen.reduce((n, p) => n + p.price * (p.price_unit === "guest" ? draft.guests : 1), 0),
    browse.policy,
  );
  function add(id: string) {
    const p = choices.find((v) => v.id === id);
    if (!p) return;
    setSelected((old) => [
      ...old.filter((v) => choices.find((c) => c.id === v)?.artist.id !== p.artist.id),
      id,
    ]);
  }
  async function suggest() {
    setBusy(true);
    setAi("");
    try {
      const r = await concierge({
        data: {
          task: "booking",
          prompt: `Suggest complementary artists for ${draft.name || "my event"}. ${draft.preferences}`,
          context: `Already selected: ${chosen.map((p) => p.artist.stage_name + " (" + p.artist.category + ")").join(", ")}. Venue ${draft.venue}; ${draft.guests} guests. Draft only, no bookings or availability claims.`,
        },
      });
      setAi(r.ok ? r.text : r.error);
      setMatches(r.ok ? r.matches || [] : []);
    } catch {
      setAi("Concierge is unavailable. Your event draft is unchanged.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <p className="text-xs uppercase text-muted-foreground">One occasion. A cast of artists.</p>
      <h1 className="mt-3 font-serif text-4xl">Your events</h1>
      {role === "client" && (
        <form
          className="mt-8 space-y-6 border-b border-border pb-8"
          onSubmit={(e) => {
            e.preventDefault();
            action.mutate({
              action: "event_save",
              payload: {
                ...draft,
                id: editing,
                companyId: draft.companyId || null,
                packageIds: selected,
                rentalIds: rentals,
              },
            });
          }}
        >
          <h2 className="font-serif text-2xl">{editing ? "Edit event draft" : "Build an event"}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-sm">
              Event name
              <Input
                required
                maxLength={100}
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </label>
            <label className="text-sm">
              Date
              <Input
                required
                type="date"
                value={draft.date}
                onChange={(e) => setDraft({ ...draft, date: e.target.value })}
              />
            </label>
            <label className="text-sm">
              Time
              <Input
                required
                type="time"
                value={draft.time}
                onChange={(e) => setDraft({ ...draft, time: e.target.value })}
              />
            </label>
            <label className="text-sm">
              Venue
              <Input
                required
                maxLength={500}
                value={draft.venue}
                onChange={(e) => setDraft({ ...draft, venue: e.target.value })}
              />
            </label>
            <label className="text-sm">
              Guests
              <Input
                type="number"
                required
                min={1}
                max={10000}
                value={draft.guests}
                onChange={(e) => setDraft({ ...draft, guests: Number(e.target.value) })}
              />
            </label>
            <label className="text-sm">
              Company
              <select
                className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3"
                value={draft.companyId}
                onChange={(e) => setDraft({ ...draft, companyId: e.target.value })}
              >
                <option value="">Personal event</option>
                {data.companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block text-sm">
            Preferences
            <textarea
              maxLength={4000}
              className="mt-1 min-h-24 w-full rounded-md border border-input bg-background p-3"
              value={draft.preferences}
              onChange={(e) => setDraft({ ...draft, preferences: e.target.value })}
            />
          </label>
          <div className="flex flex-wrap items-end gap-3">
            <label className="min-w-0 flex-1 text-sm">
              Artist & package
              <select
                aria-label="Artist package"
                className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3"
                value={pick}
                onChange={(e) => setPick(e.target.value)}
              >
                <option value="">Choose a catalog artist</option>
                {choices.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.artist.stage_name} · {p.name} · {moneyLabel(p.price)}
                    {p.price_unit === "guest" ? "/guest" : ""}
                  </option>
                ))}
              </select>
            </label>
            <Button
              type="button"
              variant="outline"
              disabled={!pick || selected.length >= 20}
              onClick={() => add(pick)}
            >
              <Plus />
              Add artist
            </Button>
          </div>
          <ul className="divide-y divide-border">
            {chosen.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4 py-3">
                <span className="min-w-0 text-sm">
                  {p.artist.stage_name} · {p.name}
                  <span className="block text-muted-foreground">
                    {moneyLabel(p.price * (p.price_unit === "guest" ? draft.guests : 1))} artist
                    rate · availability unconfirmed
                  </span>
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${p.artist.stage_name}`}
                  onClick={() => setSelected((old) => old.filter((v) => v !== p.id))}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
          {!!chosen.length && (
            <dl className="space-y-2 text-sm">
              {[
                ["Client service fee", draftEstimate.fee],
                ["Provisional client subtotal", draftEstimate.subtotal],
                ["Artist fee", draftEstimate.artistFee],
                ["Provisional artist payout", draftEstimate.provisionalPayout],
                ["Provisional deposit at signing", draftEstimate.provisionalDeposit],
                ["Tax on fee", draftEstimate.tax],
                ["Travel", draftEstimate.travel],
                ["Attorney fee", null],
              ].map(([label, value]) => (
                <div key={String(label)} className="flex justify-between gap-3">
                  <dt>{label}</dt>
                  <dd>{value == null ? "Pending" : moneyLabel(Number(value))}</dd>
                </div>
              ))}
              <p className="text-xs text-muted-foreground">
                Pending charges excluded. Each artist is rounded separately when quoted; balance due
                before the event.
              </p>
            </dl>
          )}
          <div className="space-y-3">
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={draft.insurance}
                onChange={(e) => setDraft({ ...draft, insurance: e.target.checked })}
                className="mt-1"
              />
              <span>Optional event insurance · partner pending · price pending</span>
            </label>
            <label className="block max-w-sm text-sm">
              Referral code
              <Input
                maxLength={40}
                value={draft.referralCode}
                onChange={(e) => setDraft({ ...draft, referralCode: e.target.value.toUpperCase() })}
              />
            </label>
            {data.partners
              .filter((p) => p.kind === "rental" && p.published)
              .map((p) => (
                <label key={p.id} className="flex items-start gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={rentals.includes(p.id)}
                    onChange={(e) =>
                      setRentals((old) =>
                        e.target.checked ? [...old, p.id] : old.filter((v) => v !== p.id),
                      )
                    }
                  />
                  <span>
                    {p.name} · {p.price == null ? "Price pending" : moneyLabel(p.price)}
                    <span className="block text-muted-foreground">
                      {p.listing} · request only, not included in artist quotes
                    </span>
                  </span>
                </label>
              ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <Button disabled={!selected.length || action.isPending}>Save event draft</Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => void suggest()}>
              <Sparkles />
              {busy ? "Drafting…" : "Complementary artists"}
            </Button>
          </div>
          {ai && (
            <div className="space-y-3">
              <p className="whitespace-pre-wrap text-sm">{ai}</p>
              <p className="text-xs text-muted-foreground">
                Concierge draft · availability and terms unconfirmed
              </p>
              {matches.map((m) => {
                const p = choices.find((v) => v.artist.slug === m.slug);
                return p ? (
                  <Button
                    key={m.slug}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => add(p.id)}
                  >
                    <Plus />
                    {m.name}
                  </Button>
                ) : null;
              })}
            </div>
          )}
        </form>
      )}
      <section className="mt-8">
        <h2 className="font-serif text-2xl">Curated bundles</h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-3">
          {data.bundles
            .filter((b) => b.published)
            .map((b) => (
              <article key={b.id} className="rounded-md border border-border p-5">
                <h3 className="font-serif text-xl">{b.name}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{b.description}</p>
                <ul className="my-3 text-sm">
                  {b.package_ids.map((id) => (
                    <li key={id}>
                      {choices.find((p) => p.id === id)?.artist.stage_name || "Artist unavailable"}
                    </li>
                  ))}
                </ul>
                {role === "client" && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelected(b.package_ids);
                      setEditing(undefined);
                      setDraft({ ...draft, name: b.name });
                    }}
                  >
                    Use bundle
                  </Button>
                )}
              </article>
            ))}
        </div>
        {!data.bundles.some((b) => b.published) && (
          <p className="mt-3 text-sm text-muted-foreground">
            Curated bundles are awaiting ops review.
          </p>
        )}
      </section>
      <section className="mt-10 space-y-8">
        <h2 className="font-serif text-2xl">Event timeline</h2>
        {data.events.map((e) => {
          const lines = data.lines.filter((l) => l.event_id === e.id);
          const bookings = lines.map((l) => market.bookings.find((b) => b.id === l.booking_id));
          const totals = lines.map((l, i) => {
            const b = bookings[i];
            const p = choices.find((p) => p.id === l.package_id);
            if (b?.status === "cancelled") return 0;
            return b
              ? b.pricing_ready
                ? b.total
                : bookingEstimate(b, browse.policy).subtotal
              : p
                ? policyEstimate(p.price * (p.price_unit === "guest" ? e.guests : 1), browse.policy)
                    .subtotal
                : null;
          });
          const known = totals.length > 0 && totals.every((v) => v != null);
          const deposits = lines.map((l, i) => {
            const b = bookings[i];
            const p = choices.find((p) => p.id === l.package_id);
            if (b?.status === "cancelled") return 0;
            return b
              ? bookingEstimate(b, browse.policy).provisionalDeposit
              : p
                ? policyEstimate(p.price * (p.price_unit === "guest" ? e.guests : 1), browse.policy)
                    .provisionalDeposit
                : null;
          });
          const depositKnown = known && deposits.every((v) => v != null);
          return (
            <article key={e.id} className="border-b border-border pb-7">
              <div className="flex flex-wrap justify-between gap-4">
                <div>
                  <p className="text-xs uppercase text-muted-foreground">{e.status}</p>
                  <h3 className="mt-1 font-serif text-2xl">{e.name}</h3>
                  <p className="mt-2 text-sm">
                    {e.event_date} · {e.event_time} · {e.guests} guests · {e.venue}
                  </p>
                </div>
                <div>
                  <p className="font-serif text-2xl">
                    {known
                      ? moneyLabel(totals.reduce<number>((n, v) => n + (v || 0), 0))
                      : "Pricing pending"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Provisional combined subtotal · cancelled lines excluded · tax/travel pending ·
                    not charged
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Combined deposit at signing:{" "}
                    {depositKnown
                      ? `${moneyLabel(deposits.reduce<number>((n, v) => n + (v || 0), 0))} provisional`
                      : "pending"}
                  </p>
                </div>
              </div>
              <ol className="mt-5 divide-y divide-border">
                {lines.map((l, i) => (
                  <li key={l.id} className="flex flex-wrap justify-between gap-3 py-3 text-sm">
                    <span>
                      {choices.find((p) => p.id === l.package_id)?.artist.stage_name || "Artist"} ·{" "}
                      {bookings[i]?.status.replaceAll("_", " ") || "draft"}
                    </span>
                    <span>Quote → contract → payment → payout · separate per artist</span>
                  </li>
                ))}
              </ol>
              {e.insurance_requested && (
                <p className="mt-3 text-sm">
                  Insurance requested · partner and price pending · not included in total
                </p>
              )}
              {e.rental_ids.length > 0 && (
                <p className="mt-3 text-sm">
                  Equipment requests:{" "}
                  {e.rental_ids
                    .map((id) => data.partners.find((p) => p.id === id)?.name || "Partner pending")
                    .join(", ")}{" "}
                  · separate partner quote pending
                </p>
              )}
              {e.client_id === data.userId && e.status === "draft" && (
                <div className="mt-4 flex flex-wrap gap-3">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEditing(e.id);
                      setSelected(lines.map((l) => l.package_id));
                      setRentals(e.rental_ids);
                      setDraft({
                        name: e.name,
                        date: e.event_date,
                        time: e.event_time,
                        venue: e.venue,
                        guests: e.guests,
                        preferences: e.preferences,
                        companyId: e.company_id || "",
                        insurance: e.insurance_requested,
                        referralCode: data.partners.find((p) => p.id === e.referral_id)?.code || "",
                      });
                    }}
                  >
                    Edit draft
                  </Button>
                  <Button
                    disabled={action.isPending}
                    onClick={() =>
                      action.mutate({
                        action: "event_request",
                        payload: { id: e.id, token: crypto.randomUUID() },
                      })
                    }
                  >
                    Request all artists
                  </Button>
                </div>
              )}
              {e.status === "requested" && (
                <Button asChild variant="outline" className="mt-4">
                  <Link to="/app/bookings">Individual quotes & contracts</Link>
                </Button>
              )}
              <p className="mt-4 text-sm text-muted-foreground">
                Payments activate when Stripe is connected. ACH / bank payment for large balances
                awaits Stripe eligibility.
              </p>
            </article>
          );
        })}
        {!data.events.length && (
          <p className="text-sm text-muted-foreground">No saved events yet.</p>
        )}
      </section>
      <EncoreProtection />
      {action.error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {action.error.message}
        </p>
      )}
      {action.isSuccess && (
        <p role="status" className="mt-3 text-sm">
          Event changes saved.
        </p>
      )}
    </>
  );
}
