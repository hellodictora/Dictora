import { CursorList } from "./cursor-list";
import { useState } from "react";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { browseQuery } from "@/lib/app/public-queries";
import { acceptCompany } from "@/lib/app/profit.functions";
import { moneyLabel } from "@/lib/app/marketplace";
import { profitEconomics } from "@/lib/app/profit";
import { bookingEstimate } from "@/lib/app/pricing";
import { useProfit, useProfitAction } from "./profit-hooks";
import { useMarket } from "./market-hooks";
import { useAppRole } from "./shell";
import { EncoreProtection } from "./encore-protection";
import { useHydrated } from "@tanstack/react-router";
import { isNativeEncore } from "@/lib/mobile";
const numeric = (f: FormData, key: string) =>
  f.get(key) === "" || f.get(key) == null ? null : Number(f.get(key));
export function ProfitWorkspace() {
  const { data } = useProfit();
  const { data: market } = useMarket();
  const { data: browse } = useSuspenseQuery(browseQuery());
  const { role } = useAppRole();
  const action = useProfitAction();
  const accept = useServerFn(acceptCompany);
  const qc = useQueryClient();
  const [tab, setTab] = useState("plans");
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState("");
  const choices = browse.artists.flatMap((a) => a.packages.map((p) => ({ ...p, artist: a })));
  const p = data.policy;
  const hydrated = useHydrated();
  const native = hydrated && isNativeEncore();
  const report =
    data.report && typeof data.report === "object" && !Array.isArray(data.report)
      ? data.report
      : {};
  const flags = Array.isArray(report["flags"]) ? report["flags"] : [];
  const referrals = Array.isArray(report["partners"]) ? report["partners"] : [];
  return (
    <>
      <p className="text-xs uppercase text-muted-foreground">Encore connections</p>
      <h1 className="mt-3 font-serif text-4xl">More occasions. More Encore.</h1>
      <nav
        aria-label="Encore growth views"
        className="my-6 flex gap-2 overflow-x-auto border-b border-border pb-4"
      >
        {[
          "plans",
          "companies",
          "reminders",
          ...(role === "ops" ? ["bundles", "partners", "pricing", "leakage"] : []),
        ].map((t) => (
          <Button
            key={t}
            variant={tab === t ? "default" : "ghost"}
            className="shrink-0 capitalize"
            aria-pressed={tab === t}
            onClick={() => setTab(t)}
          >
            {t}
          </Button>
        ))}
      </nav>
      {tab === "reminders" && (
        <section>
          <h2 className="font-serif text-2xl">Annual event reminders</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            In-app reminders follow your booking notification preferences. Email stays deferred.
          </p>
          {data.reminders
            .filter((r) => r.user_id === data.userId)
            .map((r) => (
              <form
                key={`${r.id}:${r.next_on}:${r.enabled}`}
                className="mt-5 flex flex-wrap items-end gap-3 border-b border-border pb-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  action.mutate({
                    action: "reminder_update",
                    payload: {
                      id: r.id,
                      enabled: f.get("enabled") === "on",
                      nextOn: String(f.get("nextOn")),
                    },
                  });
                }}
              >
                <label className="text-sm">
                  Next reminder
                  <Input name="nextOn" type="date" required defaultValue={r.next_on} />
                </label>
                <label className="flex gap-2 text-sm">
                  <input type="checkbox" name="enabled" defaultChecked={r.enabled} />
                  Enabled
                </label>
                <Button disabled={action.isPending}>Save reminder</Button>
              </form>
            ))}
          {!data.reminders.some((r) => r.user_id === data.userId) && (
            <p className="mt-5 text-sm">No annual reminders yet.</p>
          )}
        </section>
      )}
      {tab === "plans" && (
        <>
          <div className="grid gap-6 md:grid-cols-3">
            {["Essential", "Signature", "Premier"].map((tier, i) => (
              <article key={tier} className="rounded-md border border-border p-6">
                <p className="text-xs uppercase text-muted-foreground">Client VIP</p>
                <h2 className="mt-2 font-serif text-2xl">{tier}</h2>
                <ul className="my-5 space-y-2 text-sm">
                  <li>Priority access</li>
                  {i > 0 && <li>Dedicated planner</li>}
                  {i > 1 && (
                    <li>
                      Early holds for Mardi Gras, Jazz Fest and wedding season · subject to artist
                      availability
                    </li>
                  )}
                </ul>
                <p className="text-sm">Subscription price pending</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Activates when Stripe is connected.
                </p>
                <p className="mt-3 text-xs text-muted-foreground">
                  Perks only. Every client pays the same booking price.
                </p>
                {role === "client" && (
                  <Button
                    className="mt-4"
                    variant="outline"
                    disabled={
                      action.isPending ||
                      data.interest.some((v) => v.user_id === data.userId && v.plan === tier)
                    }
                    onClick={() =>
                      action.mutate({
                        action: "interest",
                        payload: { plan: tier as "Essential" | "Signature" | "Premier" },
                      })
                    }
                  >
                    {data.interest.some((v) => v.user_id === data.userId && v.plan === tier)
                      ? "Interest recorded"
                      : "Notify me when available"}
                  </Button>
                )}
              </article>
            ))}
          </div>
          <section className="mt-10 border-y border-border py-7">
            <h2 className="font-serif text-3xl">Artist Pro</h2>
            {native ? (
              <p className="mt-3 text-sm">Manage on encore web</p>
            ) : (
              <p className="mt-3 text-sm">Monthly plan · price pending</p>
            )}
            <ul className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <li>Boosted placement, labeled Featured</li>
              <li>Advanced analytics</li>
              <li>Faster payouts · eligibility and timing pending Stripe</li>
              <li>
                Optional lower artist fee ·{" "}
                {p?.pro_artist_fee_percent == null
                  ? "pending ops configuration"
                  : `${p.pro_artist_fee_percent}%`}
              </li>
            </ul>
            <p className="mt-4 text-sm text-muted-foreground">
              Activates when Stripe is connected.
            </p>
            {role === "artist" && !native && (
              <Button
                variant="outline"
                className="mt-4"
                disabled={
                  action.isPending ||
                  data.interest.some((v) => v.user_id === data.userId && v.plan === "Artist Pro")
                }
                onClick={() =>
                  action.mutate({ action: "interest", payload: { plan: "Artist Pro" } })
                }
              >
                Notify me when available
              </Button>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="outline" disabled>
                Instant payout ·{" "}
                {p?.instant_payout_percent == null
                  ? "fee pending"
                  : `${p.instant_payout_percent}% fee`}
              </Button>
              <Button asChild variant="outline">
                <Link to="/app/artist">Artist analytics & earnings</Link>
              </Button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Instant payouts activate when Stripe is connected; no payout has been requested.
            </p>
          </section>
          {role === "ops" && (
            <p className="mt-4 text-sm">
              Subscription interest: {data.interest.length} · Active Pro entitlements:{" "}
              {data.pro.filter((v) => v.active && new Date(v.expires_at) > new Date()).length}
            </p>
          )}
        </>
      )}
      {tab === "companies" && (
        <>
          {role === "client" && (
            <form
              className="mb-8 flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                action.mutate({
                  action: "company_create",
                  payload: { name: String(new FormData(e.currentTarget).get("name")) },
                });
              }}
            >
              <label className="text-sm">
                Company name
                <Input name="name" required maxLength={150} />
              </label>
              <Button disabled={action.isPending}>Create company workspace</Button>
            </form>
          )}
          {data.members
            .filter((m) => m.user_id === data.userId && !m.accepted)
            .map((m) => (
              <div key={m.company_id} className="my-4 flex flex-wrap items-center gap-3">
                <p className="text-sm">Pending company invitation</p>
                <Button
                  onClick={() => {
                    void accept({ data: { id: m.company_id } })
                      .then(() => qc.invalidateQueries({ queryKey: ["encore", data.userId] }))
                      .catch(() => setError("Invitation could not be accepted."));
                  }}
                >
                  Accept invitation
                </Button>
              </div>
            ))}
          <CursorList rows={data.companies} rowKey={(row) => String(row.id)}>
            {(c) => (
              <article key={c.id} className="border-b border-border py-6">
                <h2 className="font-serif text-2xl">{c.name}</h2>
                <p className="mt-2 text-sm">
                  {data.members.filter((m) => m.company_id === c.id && m.accepted).length} members ·{" "}
                  {c.net30_approved
                    ? "Net-30 approved by ops; invoicing activates when Stripe is connected."
                    : "Net-30 awaits ops approval."}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Invoices and bank payments activate when Stripe is connected.
                </p>
                {c.owner_id === data.userId && (
                  <form
                    className="mt-4 flex flex-wrap items-end gap-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      action.mutate({
                        action: "company_member",
                        payload: {
                          id: c.id,
                          userId: String(new FormData(e.currentTarget).get("userId")),
                        },
                      });
                    }}
                  >
                    <label className="text-sm">
                      Encore client account ID
                      <Input name="userId" required placeholder="Account ID" />
                    </label>
                    <Button variant="outline" disabled={action.isPending}>
                      Invite member
                    </Button>
                  </form>
                )}
                {role === "ops" && (
                  <Button
                    className="mt-4"
                    variant="outline"
                    disabled={action.isPending}
                    onClick={() =>
                      action.mutate({
                        action: "company_approve",
                        payload: { id: c.id, approved: !c.net30_approved },
                      })
                    }
                  >
                    {c.net30_approved ? "Revoke net-30" : "Approve net-30"}
                  </Button>
                )}
                {(c.owner_id === data.userId || role === "ops") && (
                  <ul className="mt-4 space-y-2">
                    {data.members
                      .filter((m) => m.company_id === c.id)
                      .map((m) => (
                        <li key={m.user_id} className="flex flex-wrap items-center gap-3 text-sm">
                          <span>
                            {m.user_id === c.owner_id ? "Owner" : "Member"} ·{" "}
                            {m.accepted ? "Accepted" : "Invitation pending"}
                          </span>
                          {c.owner_id === data.userId && m.user_id !== c.owner_id && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={action.isPending}
                              onClick={() =>
                                action.mutate({
                                  action: "company_remove",
                                  payload: { id: c.id, userId: m.user_id },
                                })
                              }
                            >
                              Remove member
                            </Button>
                          )}
                        </li>
                      ))}
                  </ul>
                )}
                <h3 className="mt-5 text-sm font-medium">Booking history</h3>
                {data.events
                  .filter((e) => e.company_id === c.id)
                  .map((e) => (
                    <div key={e.id} className="mt-3 text-sm">
                      <Link to="/app/events" className="underline">
                        {e.name}
                      </Link>{" "}
                      · {e.event_date} · {e.status}
                      {market.bookings
                        .filter((b) => b.event_id === e.id)
                        .map((b) => (
                          <p key={b.id} className="mt-1 text-muted-foreground">
                            {b.artists?.stage_name} · {b.status} ·{" "}
                            {b.pricing_ready ? moneyLabel(b.total || 0) : "Pricing pending"}
                            {b.client_id === data.userId &&
                              ["completed", "cancelled"].includes(b.status) && (
                                <Button
                                  size="sm"
                                  variant="link"
                                  onClick={() =>
                                    action.mutate({
                                      action: "book_again",
                                      payload: { bookingId: b.id },
                                    })
                                  }
                                >
                                  Book again
                                </Button>
                              )}
                          </p>
                        ))}
                    </div>
                  ))}
              </article>
            )}
          </CursorList>
          {!data.companies.length && (
            <p className="text-sm text-muted-foreground">No company workspace yet.</p>
          )}
        </>
      )}
      {role === "ops" && tab === "bundles" && (
        <>
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              action.mutate({
                action: "bundle_save",
                payload: {
                  name: String(f.get("name")),
                  description: String(f.get("description")),
                  packageIds: selected,
                  published: f.get("published") === "on",
                },
              });
            }}
          >
            <h2 className="font-serif text-2xl">Build a catalog bundle</h2>
            <label className="block max-w-xl text-sm">
              Bundle name
              <Input name="name" required maxLength={150} list="bundle-names" />
              <datalist id="bundle-names">
                <option value="Second-line wedding exit" />
                <option value="Corporate night" />
                <option value="Jazz brunch" />
              </datalist>
            </label>
            <label className="block text-sm">
              Description
              <Input name="description" maxLength={2000} />
            </label>
            <div className="max-h-80 overflow-y-auto border-y border-border py-3">
              {choices.map((c) => (
                <label key={c.id} className="flex items-start gap-3 py-2 text-sm">
                  <input
                    type="checkbox"
                    checked={selected.includes(c.id)}
                    onChange={(e) =>
                      setSelected((old) =>
                        e.target.checked
                          ? [
                              ...old.filter(
                                (id) => choices.find((p) => p.id === id)?.artist.id !== c.artist.id,
                              ),
                              c.id,
                            ]
                          : old.filter((id) => id !== c.id),
                      )
                    }
                  />
                  <span>
                    {c.artist.stage_name} · {c.name}
                  </span>
                </label>
              ))}
            </div>
            <label className="flex gap-3 text-sm">
              <input type="checkbox" name="published" />
              Publish after review
            </label>
            <Button disabled={selected.length < 2 || action.isPending}>Save bundle</Button>
          </form>
          {data.bundles.map((b) => (
            <article
              key={b.id}
              className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b border-border py-5"
            >
              <div>
                <h3 className="font-serif text-xl">{b.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {b.package_ids.length} artists · {b.published ? "Published" : "Draft"}
                </p>
              </div>
              <Button
                variant="outline"
                disabled={action.isPending}
                onClick={() =>
                  action.mutate({
                    action: "bundle_publish",
                    payload: { id: b.id, published: !b.published },
                  })
                }
              >
                {b.published ? "Unpublish" : "Publish"}
              </Button>
            </article>
          ))}
        </>
      )}
      {role === "ops" && tab === "partners" && (
        <>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              action.mutate({
                action: "partner_save",
                payload: {
                  name: String(f.get("name")),
                  kind: String(f.get("kind")) as "hotel" | "planner" | "venue" | "rental",
                  code: String(f.get("code")),
                  payoutPercent: numeric(f, "payoutPercent"),
                  price: numeric(f, "price"),
                  listing: String(f.get("listing")),
                  published: f.get("published") === "on",
                },
              });
            }}
          >
            <h2 className="font-serif text-2xl">Referral & equipment partners</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm">
                Partner name
                <Input required name="name" maxLength={150} />
              </label>
              <label className="text-sm">
                Kind
                <select
                  name="kind"
                  className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3"
                >
                  <option value="hotel">Hotel concierge</option>
                  <option value="planner">Wedding planner</option>
                  <option value="venue">Venue</option>
                  <option value="rental">Rider / equipment rental</option>
                </select>
              </label>
              <label className="text-sm">
                Referral code
                <Input
                  name="code"
                  maxLength={40}
                  placeholder="Uppercase code, or blank for rentals"
                />
              </label>
              <label className="text-sm">
                Partner payout %
                <Input
                  name="payoutPercent"
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  placeholder="Pending"
                />
              </label>
              <label className="text-sm">
                Rental price
                <Input name="price" type="number" min={0} step="0.01" placeholder="Pending" />
              </label>
              <label className="text-sm">
                Listing details
                <Input name="listing" maxLength={2000} />
              </label>
            </div>
            <label className="flex gap-3 text-sm">
              <input type="checkbox" name="published" />
              Publish listing/code
            </label>
            <Button disabled={action.isPending}>Save partner</Button>
          </form>
          <CursorList rows={data.partners} rowKey={(row) => String(row.id)}>
            {(r) => (
              <article key={r.id} className="border-b border-border py-5">
                <h3 className="font-serif text-xl">{r.name}</h3>
                <p className="text-sm">
                  {r.kind} · {r.code || "No referral code"} ·{" "}
                  {r.price == null ? "Price pending" : moneyLabel(r.price)} ·{" "}
                  {r.published ? "Published" : "Draft"}
                </p>
                <form
                  className="mt-4 flex flex-wrap items-end gap-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    action.mutate({
                      action: "partner_update",
                      payload: {
                        id: r.id,
                        payoutPercent: numeric(f, "payoutPercent"),
                        price: numeric(f, "price"),
                        published: f.get("published") === "on",
                      },
                    });
                  }}
                >
                  <label className="text-sm">
                    Partner payout %
                    <Input
                      name="payoutPercent"
                      type="number"
                      min={0}
                      max={100}
                      step="0.01"
                      placeholder="Pending"
                      defaultValue={(() => {
                        const row = referrals.find(
                          (v) =>
                            v && typeof v === "object" && !Array.isArray(v) && v["id"] === r.id,
                        );
                        return row &&
                          typeof row === "object" &&
                          !Array.isArray(row) &&
                          typeof row["payoutPercent"] === "number"
                          ? row["payoutPercent"]
                          : "";
                      })()}
                    />
                  </label>
                  <label className="text-sm">
                    Rental price
                    <Input
                      name="price"
                      type="number"
                      min={0}
                      max={1000000}
                      step="0.01"
                      defaultValue={r.price ?? ""}
                      placeholder="Pending"
                    />
                  </label>
                  <label className="flex gap-2 text-sm">
                    <input name="published" type="checkbox" defaultChecked={r.published} />
                    Published
                  </label>
                  <Button variant="outline" disabled={action.isPending}>
                    Update partner
                  </Button>
                </form>
                {referrals.map((v) =>
                  v && typeof v === "object" && !Array.isArray(v) && v["id"] === r.id ? (
                    <p key={r.id} className="mt-2 text-sm text-muted-foreground">
                      Attributions: {String(v["attributions"])} · partner payout:{" "}
                      {v["payoutPercent"] == null ? "pending" : `${String(v["payoutPercent"])}%`} ·
                      no payments issued
                    </p>
                  ) : null,
                )}
              </article>
            )}
          </CursorList>
        </>
      )}
      {role === "ops" && tab === "pricing" && (
        <>
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              action.mutate({
                action: "profit_policy",
                payload: {
                  clientServicePercent: numeric(f, "clientServicePercent"),
                  artistFeePercent: numeric(f, "artistFeePercent"),
                  proArtistFeePercent: numeric(f, "proArtistFeePercent"),
                  instantPayoutPercent: numeric(f, "instantPayoutPercent"),
                  minimumFee: numeric(f, "minimumFee"),
                  processingPercent: numeric(f, "processingPercent"),
                  processingFlat: numeric(f, "processingFlat"),
                  enabled: f.get("enabled") === "on",
                  attorneyBilling: String(f.get("attorneyBilling")) as "deduct" | "collect_remit",
                  counselConfirmed: f.get("counselConfirmed") === "on",
                },
              });
            }}
          >
            <h2 className="font-serif text-2xl">Separate fee policy</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                [
                  "Client service fee %",
                  "clientServicePercent",
                  p?.client_service_percent,
                  "Suggested range 10–12%; not a saved value",
                ],
                [
                  "Artist fee %",
                  "artistFeePercent",
                  p?.artist_fee_percent,
                  "Suggested range 5–8%; not a saved value",
                ],
                [
                  "Artist Pro fee %",
                  "proArtistFeePercent",
                  p?.pro_artist_fee_percent,
                  "Optional; never changes client price",
                ],
                [
                  "Instant payout fee %",
                  "instantPayoutPercent",
                  p?.instant_payout_percent,
                  "Stripe activation pending",
                ],
                [
                  "Minimum client fee ($)",
                  "minimumFee",
                  p?.minimum_fee,
                  "Pending until configured",
                ],
                [
                  "Estimated processing %",
                  "processingPercent",
                  p?.processing_percent,
                  "Estimate only; not a processor quote",
                ],
                [
                  "Estimated processing flat ($)",
                  "processingFlat",
                  p?.processing_flat,
                  "Estimate only",
                ],
              ].map(([label, key, value, help]) => (
                <label key={String(key)} className="text-sm">
                  {label}
                  <Input
                    name={String(key)}
                    type="number"
                    min={0}
                    max={String(key).includes("Fee") || key === "processingFlat" ? 1000000 : 100}
                    step="0.01"
                    defaultValue={typeof value === "number" ? value : ""}
                    placeholder="Pending"
                  />
                  <span className="mt-1 block text-xs text-muted-foreground">{help}</span>
                </label>
              ))}
            </div>
            <label className="flex gap-3 text-sm">
              <input type="checkbox" name="enabled" defaultChecked={p?.profit_enabled} />
              Enable new policy for future requests and refreshed quotes only
            </label>
            <label className="block text-sm">
              Attorney billing · confirm structure with counsel
              <select
                name="attorneyBilling"
                defaultValue={p?.attorney_billing || "deduct"}
                className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3"
              >
                <option value="deduct">Deduct legal fee from artist payout</option>
                <option value="collect_remit">
                  Attorney bills artist; Encore collects and remits only
                </option>
              </select>
            </label>
            <label className="flex gap-3 text-sm">
              <input
                type="checkbox"
                name="counselConfirmed"
                defaultChecked={p?.counsel_confirmed}
              />
              Structure confirmed with counsel
            </label>
            <p className="text-sm text-muted-foreground">
              Encore retains no share of legal fees. Collection/remittance remains inactive until
              Stripe is connected. The existing tax, deposit and travel policy still applies.
            </p>
            <Button disabled={action.isPending}>Save fee policy</Button>
          </form>
          <section className="mt-10">
            <h2 className="font-serif text-2xl">Unit economics</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Recorded booking fees are not collected revenue. Processing costs are estimates; legal
              fees are excluded from Encore revenue.
            </p>
            <div
              className="mt-4 overflow-x-auto"
              tabIndex={0}
              role="region"
              aria-label="Unit economics table"
            >
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="py-3">Booking</th>
                    <th>Revenue / booking</th>
                    <th>Take rate</th>
                    <th>Processing estimate</th>
                    <th>Artist net</th>
                  </tr>
                </thead>
                <tbody>
                  {market.bookings.map((b) => {
                    const ec = profitEconomics({
                      rate: b.artist_rate,
                      clientPercent: p?.client_service_percent ?? null,
                      artistPercent: p?.artist_fee_percent ?? null,
                      minimum: p?.minimum_fee ?? null,
                      attorney: b.attorney_fee,
                      total: b.pricing_ready ? b.total : null,
                      processingPercent: p?.processing_percent ?? null,
                      processingFlat: p?.processing_flat ?? null,
                    });
                    const price = bookingEstimate(b, browse.policy);
                    const revenue = b.encore_fee + b.artist_service_fee;
                    return (
                      <tr key={b.id} className="border-b border-border">
                        <td className="py-3">
                          {b.event_type}
                          <span className="block text-xs text-muted-foreground">{b.status}</span>
                        </td>
                        <td>{revenue == null ? "Pending" : moneyLabel(revenue)}</td>
                        <td>
                          {revenue == null || !price.subtotal
                            ? "Pending"
                            : `${((revenue / price.subtotal) * 100).toFixed(2)}% provisional`}
                        </td>
                        <td>{ec.processing == null ? "Pending" : moneyLabel(ec.processing)}</td>
                        <td>
                          {b.artist_net_payout != null
                            ? moneyLabel(b.artist_net_payout)
                            : "Pending"}{" "}
                          {!b.pricing_ready && "· provisional; attorney pending"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {!market.bookings.length && (
              <p className="mt-4 text-sm text-muted-foreground">
                No bookings yet; economics remain pending.
              </p>
            )}
          </section>
        </>
      )}
      {role === "ops" && tab === "leakage" && (
        <section>
          <h2 className="font-serif text-2xl">Off-platform signals</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            Masked contact/payment attempts and no reply for 48 hours. Quiet conversations are not
            proof of an off-platform booking. Raw contact details are not retained in this report.
          </p>
          {flags.map((v, i) =>
            v && typeof v === "object" && !Array.isArray(v) ? (
              <article key={i} className="border-b border-border py-5">
                <p className="text-sm">
                  {Array.isArray(v["kinds"]) ? v["kinds"].join(", ") : "Contact attempt"} ·{" "}
                  {v["quiet"]
                    ? "Quiet after contact"
                    : "Conversation active or observation pending"}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {typeof v["at"] === "string" ? new Date(v["at"]).toLocaleString() : ""}
                </p>
              </article>
            ) : null,
          )}
          {!flags.length && (
            <p className="mt-5 text-sm text-muted-foreground">No detected attempts.</p>
          )}
        </section>
      )}
      <EncoreProtection />
      {(action.error || error) && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {action.error?.message || error}
        </p>
      )}
      {action.isSuccess && (
        <p role="status" className="mt-4 text-sm">
          Changes saved.
        </p>
      )}
    </>
  );
}
