import { CursorList } from "./cursor-list";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePhaseThree, usePhaseOps, usePhaseAction } from "./phase-three-hooks";
import { useMarket } from "./market-hooks";
import { moneyLabel } from "@/lib/app/marketplace";
import { getPrivateFile, refreshContract, reassignBooking } from "@/lib/app/phase-three.functions";
import { useQueryClient } from "@tanstack/react-query";
import { OpsConsole } from "./ops-console";
import { DisputeWorkspace } from "./dispute-workspace";
import { ContractWorkspace } from "./contract-workspace";
import { PaymentsLedger } from "./payment-placeholder";
export function OpsWorkspace() {
  const { data } = usePhaseThree();
  const { data: ops } = usePhaseOps();
  const { data: market } = useMarket();
  const action = usePhaseAction();
  const openFile = useServerFn(getPrivateFile);
  const refresh = useServerFn(refreshContract);
  const reassign = useServerFn(reassignBooking);
  const qc = useQueryClient();
  const [tab, setTab] = useState("metrics");
  const [error, setError] = useState("");
  const policy = data.policy;
  const notesInput = (
    <Input name="notes" aria-label="Ops decision notes" required placeholder="Decision notes" />
  );
  function decision(
    id: string,
    kind: "claim_decide" | "application_decide",
    decision: string,
    notes: string,
  ) {
    action.mutate({ action: kind, payload: { id, decision, notes } });
  }
  return (
    <>
      <p className="text-xs uppercase text-muted-foreground">Encore operations</p>
      <h1 className="mt-3 font-serif text-4xl">Behind the curtain.</h1>
      <nav
        aria-label="Ops console views"
        className="my-6 flex gap-2 overflow-x-auto border-b border-border pb-4"
      >
        {[
          "metrics",
          "payments",
          "verification",
          "claims",
          "oversight",
          "contracts",
          "disputes",
          "moderation",
          "VIP",
          "pricing policy",
          "roles",
          "audit log",
        ].map((t) => (
          <Button
            key={t}
            className="shrink-0 capitalize"
            variant={tab === t ? "default" : "ghost"}
            onClick={() => setTab(t)}
            aria-pressed={tab === t}
          >
            {t}
          </Button>
        ))}
      </nav>
      {tab === "payments" && <PaymentsLedger />}
      {tab === "metrics" && (
        <>
          <div className="grid grid-cols-2 gap-6 border-b border-border pb-7 sm:grid-cols-4">
            {[
              [
                "Contracted GMV",
                moneyLabel(
                  market.bookings
                    .filter((b) => !["requested", "quoted", "cancelled"].includes(b.status))
                    .reduce((n, b) => n + (b.total || 0), 0),
                ),
              ],
              ["Bookings", market.bookings.length],
              [
                "Conversion",
                `${market.bookings.length ? Math.round((market.bookings.filter((b) => !["requested", "quoted", "cancelled"].includes(b.status)).length / market.bookings.length) * 100) : 0}%`,
              ],
              [
                "Recorded response time",
                (() => {
                  const a = ops.artists.filter((a) => a.response_minutes !== null);
                  return a.length
                    ? `${Math.round(a.reduce((n, a) => n + (a.response_minutes || 0), 0) / a.length)} min`
                    : "Not recorded";
                })(),
              ],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="mt-2 font-serif text-3xl">{value}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            GMV represents contracted booking value, not collected payments.
          </p>
          <div className="mt-8 grid gap-8 sm:grid-cols-3">
            <section>
              <h2 className="font-serif text-2xl">Bookings by status</h2>
              {Object.entries(
                market.bookings.reduce<Record<string, number>>(
                  (a, b) => ({ ...a, [b.status]: (a[b.status] || 0) + 1 }),
                  {},
                ),
              ).map(([s, n]) => (
                <p key={s} className="mt-3 text-sm">
                  {s.replaceAll("_", " ")} · {n}
                </p>
              ))}
            </section>
            <section>
              <h2 className="font-serif text-2xl">Top artists</h2>
              {ops.artists
                .map((a) => ({
                  ...a,
                  gmv: market.bookings
                    .filter((b) => b.artist_id === a.id && b.status !== "cancelled")
                    .reduce((n, b) => n + (b.total || 0), 0),
                }))
                .sort((a, b) => b.gmv - a.gmv)
                .filter((a) => a.gmv > 0)
                .slice(0, 10)
                .map((a) => (
                  <p key={a.id} className="mt-3 text-sm">
                    {a.stage_name} · {moneyLabel(a.gmv)}
                  </p>
                ))}
            </section>
            <section>
              <h2 className="font-serif text-2xl">Categories</h2>
              {Object.entries(
                ops.artists.reduce<Record<string, number>>(
                  (a, b) => ({
                    ...a,
                    [b.category]:
                      (a[b.category] || 0) +
                      market.bookings.filter((v) => v.artist_id === b.id).length,
                  }),
                  {},
                ),
              )
                .filter(([, n]) => n > 0)
                .map(([s, n]) => (
                  <p key={s} className="mt-3 text-sm">
                    {s} · {n} bookings
                  </p>
                ))}
            </section>
          </div>
        </>
      )}
      {(tab === "verification" || tab === "claims") && (
        <>
          <h2 className="font-serif text-3xl">
            {tab === "claims" ? "Listing claims" : "Artist verification"}
          </h2>
          {tab === "claims"
            ? data.claims.map((c) => (
                <form
                  key={c.id}
                  className="mt-6 space-y-3 border-b border-border pb-6"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    decision(
                      c.id,
                      "claim_decide",
                      String(f.get("decision")),
                      String(f.get("notes")),
                    );
                  }}
                >
                  <h3 className="font-serif text-xl">
                    {c.artists?.stage_name} · {c.status}
                  </h3>
                  <p className="text-sm">{c.evidence}</p>
                  <p className="text-xs text-muted-foreground">
                    Account{" "}
                    {ops.profiles.find((p) => p.id === c.user_id)?.display_name || c.user_id}
                  </p>
                  {c.status === "pending" && (
                    <>
                      <select
                        name="decision"
                        aria-label="Claim decision"
                        className="h-11 rounded-md border border-input bg-background px-3"
                      >
                        <option value="approved">Approve claim</option>
                        <option value="rejected">Reject claim</option>
                      </select>
                      {notesInput}
                      <Button disabled={action.isPending}>Save claim decision</Button>
                    </>
                  )}
                  <p className="text-sm">{c.notes}</p>
                </form>
              ))
            : data.applications
                .filter((a) => a.status !== "draft")
                .map((a) => (
                  <form
                    key={a.id}
                    className="mt-6 space-y-3 border-b border-border pb-6"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      decision(
                        a.id,
                        "application_decide",
                        String(f.get("decision")),
                        String(f.get("notes")),
                      );
                    }}
                  >
                    <h3 className="font-serif text-xl">
                      {a.payload && typeof a.payload === "object" && !Array.isArray(a.payload)
                        ? String(a.payload["stageName"] || "Artist")
                        : "Artist"}{" "}
                      · {a.status}
                    </h3>
                    <details>
                      <summary className="cursor-pointer text-sm">Application details</summary>
                      <pre className="mt-3 whitespace-pre-wrap break-words font-sans text-xs">
                        {JSON.stringify(a.payload, null, 2)}
                      </pre>
                    </details>
                    {data.documents
                      .filter((d) => d.user_id === a.user_id)
                      .map((d) => (
                        <Button
                          key={d.id}
                          type="button"
                          variant="outline"
                          onClick={async () => {
                            try {
                              const url = await openFile({ data: { path: d.path } });
                              window.open(url, "_blank", "noopener,noreferrer");
                            } catch (e) {
                              setError(e instanceof Error ? e.message : "Document unavailable");
                            }
                          }}
                        >
                          Review {d.kind} document
                        </Button>
                      ))}
                    {a.status === "pending" && (
                      <>
                        <select
                          name="decision"
                          aria-label="Verification decision"
                          className="h-11 rounded-md border border-input bg-background px-3"
                        >
                          <option value="approved">Approve artist</option>
                          <option value="rejected">Reject application</option>
                        </select>
                        {notesInput}
                        <Button disabled={action.isPending}>Save verification decision</Button>
                      </>
                    )}
                    <p className="text-sm">{a.notes}</p>
                  </form>
                ))}
        </>
      )}
      {tab === "oversight" && (
        <>
          <h2 className="font-serif text-3xl">Marketplace oversight</h2>
          <CursorList rows={market.bookings} rowKey={(row) => String(row.id)}>
            {(b) => (
              <form
                key={b.id}
                className="mt-6 space-y-3 border-b border-border pb-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  if (f.get("kind") === "reassign") {
                    void reassign({
                      data: {
                        bookingId: b.id,
                        artistId: String(f.get("artist")),
                        notes: String(f.get("notes")),
                      },
                    })
                      .then(() => qc.invalidateQueries({ queryKey: ["encore"] }))
                      .catch((e) => setError(e.message));
                  } else
                    action.mutate({
                      action: "intervene",
                      payload: {
                        bookingId: b.id,
                        kind: f.get("kind"),
                        notes: String(f.get("notes")),
                      },
                    });
                }}
              >
                <h3 className="font-serif text-xl">
                  {b.event_type} · {b.artists?.stage_name}
                </h3>
                <p className="text-sm">
                  {b.status} · {moneyLabel(b.total || 0)}
                </p>
                <div className="flex flex-wrap gap-3">
                  <select
                    name="kind"
                    aria-label="Booking ops action"
                    className="h-11 rounded-md border border-input bg-background px-3"
                  >
                    <option value="message">Message both parties</option>
                    <option value="cancel">Cancel booking</option>
                    <option value="reassign">Request replacement artist</option>
                  </select>
                  <select
                    name="artist"
                    aria-label="Replacement artist"
                    className="h-11 max-w-full rounded-md border border-input bg-background px-3"
                  >
                    <option value="">Replacement artist</option>
                    {ops.artists
                      .filter((a) => a.user_id)
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.stage_name}
                        </option>
                      ))}
                  </select>
                </div>
                {notesInput}
                <Button disabled={action.isPending}>Apply ops action</Button>
              </form>
            )}
          </CursorList>
          <h3 className="mt-8 font-serif text-2xl">Gigs & bids</h3>
          <CursorList rows={market.gigs} rowKey={(row) => String(row.id)}>
            {(g) => (
              <article key={g.id} className="mt-4 border-b border-border pb-4">
                <p>
                  {g.title} · {g.status}
                </p>
                <OpsMarketAction entity="gig" id={g.id} artists={ops.artists} />
                {market.bids
                  .filter((b) => b.gig_id === g.id)
                  .map((b) => (
                    <div key={b.id}>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {b.artists?.stage_name} · {moneyLabel(b.amount)} · {b.status}
                      </p>
                      <OpsMarketAction entity="bid" id={b.id} artists={ops.artists} />
                    </div>
                  ))}
              </article>
            )}
          </CursorList>
        </>
      )}
      {tab === "contracts" && (
        <>
          <form
            className="max-w-xl space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              action.mutate({
                action: "assign",
                payload: { id: f.get("contract"), attorneyId: f.get("attorney") },
              });
            }}
          >
            <h2 className="font-serif text-3xl">Assign counsel</h2>
            <select
              name="contract"
              aria-label="Contract to assign"
              required
              className="h-11 w-full rounded-md border border-input bg-background px-3"
            >
              <option value="">Choose contract</option>
              {data.contracts
                .filter((c) => c.review_status !== "approved")
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {market.bookings.find((b) => b.id === c.booking_id)?.event_type || c.booking_id}{" "}
                    · v{c.current_version}
                  </option>
                ))}
            </select>
            <select
              name="attorney"
              aria-label="Assigned attorney"
              required
              className="h-11 w-full rounded-md border border-input bg-background px-3"
            >
              <option value="">Choose attorney</option>
              {ops.roles
                .filter((r) => r.role === "attorney")
                .map((r) => (
                  <option key={r.id} value={r.user_id}>
                    {ops.profiles.find((p) => p.id === r.user_id)?.display_name || r.user_id}
                  </option>
                ))}
            </select>
            <Button disabled={action.isPending}>Assign attorney</Button>
          </form>
          {data.contracts
            .filter(
              (c) =>
                !market.bookings.some(
                  (b) =>
                    b.id === c.booking_id &&
                    ["signed", "paid_deposit", "confirmed", "completed", "cancelled"].includes(
                      b.status,
                    ),
                ),
            )
            .map((c) => (
              <Button
                key={c.id}
                variant="outline"
                className="mt-4 mr-3"
                onClick={() => {
                  void refresh({ data: { id: c.id } })
                    .then(() => qc.invalidateQueries({ queryKey: ["encore"] }))
                    .catch((e) => setError(e.message));
                }}
              >
                Refresh terms; renew signatures · v{c.current_version}
              </Button>
            ))}
          <ContractWorkspace />
        </>
      )}
      {tab === "disputes" && <DisputeWorkspace />}
      {tab === "moderation" && (
        <>
          <h2 className="font-serif text-3xl">Flagged content</h2>
          <CursorList rows={data.flags} rowKey={(row) => String(row.id)}>
            {(f) => (
              <form
                key={f.id}
                className="mt-6 space-y-3 border-b border-border pb-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  action.mutate({
                    action: "moderate",
                    payload: {
                      id: f.id,
                      decision: fd.get("decision"),
                      notes: String(fd.get("notes")),
                    },
                  });
                }}
              >
                <p>
                  {f.kind} · {f.status}
                </p>
                <p className="text-sm">{f.reason}</p>
                <p className="text-sm text-muted-foreground">
                  {f.kind === "message"
                    ? market.messages.find((m) => m.id === f.target_id)?.body
                    : f.kind === "review"
                      ? market.reviews.find((r) => r.id === f.target_id)?.body
                      : ops.artists.find((a) => a.id === f.target_id)?.stage_name}
                </p>
                {f.status === "pending" && (
                  <>
                    <select
                      name="decision"
                      aria-label="Moderation decision"
                      className="h-11 rounded-md border border-input bg-background px-3"
                    >
                      <option value="dismissed">Dismiss flag</option>
                      <option value="removed">Remove content</option>
                    </select>
                    {notesInput}
                    <Button disabled={action.isPending}>Save moderation decision</Button>
                  </>
                )}
              </form>
            )}
          </CursorList>
        </>
      )}
      {tab === "VIP" && (
        <form
          className="max-w-xl space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            action.mutate({
              action: "vip",
              payload: {
                userId: f.get("user"),
                tier: f.get("tier"),
                perks: String(f.get("perks")).split("\n").filter(Boolean),
              },
            });
          }}
        >
          <h2 className="font-serif text-3xl">VIP access & perks</h2>
          <select
            name="user"
            aria-label="VIP account"
            required
            className="h-11 w-full rounded-md border border-input bg-background px-3"
          >
            <option value="">Choose account</option>
            {ops.profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.display_name || p.id}
              </option>
            ))}
          </select>
          <select
            name="tier"
            aria-label="VIP tier"
            className="h-11 rounded-md border border-input bg-background px-3"
          >
            {["Essential", "Signature", "Premier"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <textarea
            name="perks"
            aria-label="VIP perks"
            placeholder="One perk per line"
            className="min-h-28 w-full rounded-md border border-input bg-background p-3"
          />
          <p className="text-sm text-muted-foreground">Perks only. Client pricing never changes.</p>
          <Button disabled={action.isPending}>Save VIP membership</Button>
        </form>
      )}
      {tab === "pricing policy" && (
        <>
          <h2 className="font-serif text-3xl">Pricing policy</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            Blank fields remain pending. No default rates have been invented.
          </p>
          <form
            className="mt-6 max-w-3xl space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const value = (key: string) => (f.get(key) === "" ? null : Number(f.get(key)));
              action.mutate({
                action: "policy",
                payload: {
                  feePercent: value("feePercent"),
                  flatFee: value("flatFee"),
                  taxPercent: value("taxPercent"),
                  attorneyFee: value("attorneyFee"),
                  depositPercent: value("depositPercent"),
                  travelRule: String(f.get("travelRule")),
                  cancellation: String(f.get("cancellation")),
                  rider: String(f.get("rider")),
                  liability: String(f.get("liability")),
                  confirmed: f.get("confirmed") === "on",
                },
              });
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                ["Encore fee %", "feePercent", policy?.fee_percent],
                ["Flat Encore fee", "flatFee", policy?.flat_fee],
                ["Tax %", "taxPercent", policy?.tax_percent],
                ["Attorney payout deduction", "attorneyFee", policy?.attorney_fee],
                ["Deposit %", "depositPercent", policy?.deposit_percent],
              ].map(([label, key, value]) => (
                <label key={String(key)} className="text-sm">
                  {label}
                  <Input
                    name={String(key)}
                    aria-label={String(label)}
                    type="number"
                    min={0}
                    max={String(key).includes("Percent") ? 100 : 1000000}
                    step="0.01"
                    placeholder="Pending"
                    defaultValue={value ?? ""}
                  />
                </label>
              ))}
            </div>
            {[
              ["Travel rule", "travelRule", policy?.travel_rule],
              ["Cancellation terms", "cancellation", policy?.cancellation],
              ["Rider", "rider", policy?.rider],
              ["Liability terms", "liability", policy?.liability],
            ].map(([label, key, value]) => (
              <label key={key} className="block text-sm">
                {label}
                <textarea
                  name={String(key)}
                  aria-label={String(label)}
                  defaultValue={value || ""}
                  placeholder={
                    key === "travelRule"
                      ? "included or flat:25.00 (owner-set amount)"
                      : "Pending ops confirmation"
                  }
                  className="mt-2 min-h-24 w-full rounded-md border border-input bg-background p-3"
                />
              </label>
            ))}
            <label className="flex gap-2 text-sm">
              <input name="confirmed" type="checkbox" defaultChecked={policy?.confirmed} />I confirm
              these policy and legal terms.
            </label>
            <p className="text-xs text-muted-foreground">
              Attorney fees are deducted from the artist payout, never added to the client total.
            </p>
            <Button disabled={action.isPending}>Save pricing policy</Button>
          </form>
          <form
            className="mt-10 max-w-3xl space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              action.mutate({ action: "template", payload: { body: String(f.get("body")) } });
            }}
          >
            <h3 className="font-serif text-2xl">Versioned contract template</h3>
            <textarea
              name="body"
              aria-label="Contract template"
              required
              minLength={10}
              maxLength={20000}
              defaultValue={ops.templates[0]?.body || ""}
              placeholder="Counsel-reviewed template wording"
              className="min-h-40 w-full rounded-md border border-input bg-background p-3"
            />
            <Button disabled={action.isPending}>Save new template version</Button>
          </form>
        </>
      )}
      {tab === "roles" && <OpsConsole />}
      {tab === "audit log" && (
        <>
          <h2 className="font-serif text-3xl">Audit log</h2>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="py-3">Time</th>
                  <th>Action</th>
                  <th>Actor</th>
                  <th>Entity</th>
                </tr>
              </thead>
              <tbody>
                <CursorList rows={ops.audit} rowKey={(row) => String(row.id)}>
                  {(a) => (
                    <tr key={a.id} className="border-b border-border">
                      <td className="whitespace-nowrap py-3 pr-4">
                        {new Date(a.created_at).toLocaleString()}
                      </td>
                      <td className="pr-4">{a.action}</td>
                      <td className="pr-4">
                        {ops.profiles.find((p) => p.id === a.actor_id)?.display_name || "System"}
                      </td>
                      <td>{a.entity_type}</td>
                    </tr>
                  )}
                </CursorList>
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Latest 500 recorded actions</p>
        </>
      )}
      {(action.error || error) && (
        <p role="alert" className="mt-5 text-sm text-destructive">
          {action.error?.message || error}
        </p>
      )}
    </>
  );
}
function OpsMarketAction({
  entity,
  id,
  artists,
}: {
  entity: "gig" | "bid";
  id: string;
  artists: { id: string; stage_name: string; user_id: string | null }[];
}) {
  const action = usePhaseAction();
  return (
    <form
      className="mt-3 flex flex-wrap gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        action.mutate({
          action: "market_intervene",
          payload: {
            entity,
            id,
            kind: f.get("kind"),
            artistId: f.get("artist") || undefined,
            notes: String(f.get("notes")),
          },
        });
      }}
    >
      <select
        name="kind"
        aria-label={`${entity} ops action`}
        className="h-11 max-w-full rounded-md border border-input bg-background px-3"
      >
        <option value="message">Message both parties</option>
        <option value="cancel">Cancel {entity}</option>
        <option value="reassign">Invite replacement artist</option>
      </select>
      <select
        name="artist"
        aria-label={`${entity} replacement artist`}
        className="h-11 max-w-full rounded-md border border-input bg-background px-3"
      >
        <option value="">Replacement artist</option>
        {artists
          .filter((a) => a.user_id)
          .map((a) => (
            <option key={a.id} value={a.id}>
              {a.stage_name}
            </option>
          ))}
      </select>
      <Input
        name="notes"
        aria-label={`${entity} ops notes`}
        required
        minLength={5}
        placeholder="Ops notes"
      />
      <Button disabled={action.isPending}>Apply {entity} action</Button>
      {action.error && (
        <p role="alert" className="text-sm text-destructive">
          {action.error.message}
        </p>
      )}
    </form>
  );
}
