import { CursorList } from "./cursor-list";
import { policyEstimate } from "@/lib/app/pricing";
import { browseQuery } from "@/lib/app/public-queries";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { accountQuery, catalogQuery } from "@/lib/app/queries";
import { categories, moneyLabel } from "@/lib/app/marketplace";
import { useMarket, useMarketAction } from "./market-hooks";
import { useAppRole } from "./shell";
import { Empty } from "./states";
export function GigWorkspace() {
  const { data } = useMarket();
  const { data: account } = useSuspenseQuery(accountQuery());
  const { data: catalog } = useSuspenseQuery(catalogQuery());
  const { role } = useAppRole();
  const { data: browse } = useSuspenseQuery(browseQuery());
  const [posting, setPosting] = useState(false);
  const action = useMarketAction();
  const ownArtist = catalog.find((a) => a.id === account.artist?.id);
  const gigs = data.gigs.filter(
    (g) =>
      role === "ops" ||
      (role === "client"
        ? g.client_id === data.userId
        : g.status === "open" || data.bids.some((b) => b.gig_id === g.id)),
  );
  return (
    <>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase text-muted-foreground">
            {role === "ops" ? "Read-only oversight" : "The Encore gig board"}
          </p>
          <h1 className="mt-2 font-serif text-4xl">Set the occasion.</h1>
        </div>
        {role === "client" && (
          <Button onClick={() => setPosting((v) => !v)}>{posting ? "Close" : "Post a gig"}</Button>
        )}
      </div>
      {posting && (
        <form
          className="mt-6 space-y-4 border-y border-border py-6"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            action.mutate(
              {
                action: "gig",
                payload: {
                  title: String(f.get("title")),
                  eventType: String(f.get("eventType")),
                  date: String(f.get("date")),
                  guests: Number(f.get("guests")),
                  venue: String(f.get("venue")),
                  budget: Number(f.get("budget")),
                  categories: f.getAll("categories").map(String),
                  description: String(f.get("description")),
                },
              },
              { onSuccess: () => setPosting(false) },
            );
          }}
        >
          <h2 className="font-serif text-2xl">Your event brief</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              ["Gig title", "title", "text"],
              ["Event type", "eventType", "text"],
              ["Date", "date", "date"],
              ["Budget ($)", "budget", "number"],
              ["Guests", "guests", "number"],
              ["Venue", "venue", "text"],
            ].map(([label, key, type]) => (
              <label className="text-sm" key={key}>
                {label}
                <Input
                  aria-label={label}
                  name={key}
                  type={type}
                  min={type === "number" ? (key === "guests" ? 1 : 0) : undefined}
                  required
                  maxLength={150}
                />
              </label>
            ))}
          </div>
          <fieldset>
            <legend className="text-sm">Artist categories</legend>
            <div className="mt-2 flex flex-wrap gap-4">
              {Object.entries(categories).map(([k, v]) => (
                <label key={k} className="flex gap-2 text-sm">
                  <input type="checkbox" name="categories" value={k} />
                  {v}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block text-sm">
            Description
            <textarea
              aria-label="Gig description"
              name="description"
              required
              maxLength={4000}
              className="mt-2 min-h-28 w-full rounded-md border border-input bg-background p-3"
            />
          </label>
          <Button type="submit" disabled={action.isPending}>
            Publish gig
          </Button>
        </form>
      )}
      {action.error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {action.error.message}
        </p>
      )}
      <div className="mt-7 divide-y divide-border">
        <CursorList rows={gigs} rowKey={(g) => g.id}>
          {(g) => {
            const bids = data.bids.filter((b) => b.gig_id === g.id);
            return (
              <article className="py-7" key={g.id}>
                <div className="flex flex-wrap justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase text-muted-foreground">
                      {g.status} · {g.categories.map((c) => categories[c] || c).join(" / ")}
                    </p>
                    <h2 className="mt-2 font-serif text-2xl">{g.title}</h2>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {g.event_date
                        ? new Date(g.event_date).toLocaleDateString("en-US", {
                            timeZone: "America/Chicago",
                          })
                        : "Date pending"}{" "}
                      · {g.guests} guests · {g.venue}
                    </p>
                  </div>
                  <p className="font-serif text-2xl">
                    {moneyLabel(g.budget || 0)}
                    <span className="block text-right font-sans text-xs text-muted-foreground">
                      Event budget
                    </span>
                  </p>
                </div>
                <p className="mt-4 max-w-3xl leading-relaxed text-muted-foreground">
                  {g.preferences}
                </p>
                {role === "artist" &&
                  g.status === "open" &&
                  !bids.some((b) => b.artist_id === account.artist?.id) &&
                  (ownArtist ? (
                    <form
                      className="mt-5 grid gap-3 rounded-md border border-border p-5 sm:grid-cols-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        action.mutate({
                          action: "bid",
                          payload: {
                            gigId: g.id,
                            packageId: String(f.get("packageId")),
                            amount: Number(f.get("amount")),
                            message: String(f.get("message")),
                          },
                        });
                      }}
                    >
                      <h3 className="font-serif text-xl sm:col-span-2">Send a bid</h3>
                      <label className="text-sm">
                        Your package
                        <select
                          aria-label="Bid package"
                          name="packageId"
                          className="mt-1 h-10 w-full rounded-md border border-input bg-background px-2"
                        >
                          {ownArtist.packages.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-sm">
                        Bid price ($)
                        <Input
                          aria-label="Bid price"
                          name="amount"
                          type="number"
                          step="0.01"
                          min={0}
                          max={1000000}
                          required
                        />
                      </label>
                      <p className="text-xs text-muted-foreground sm:col-span-2">
                        Your bid is the complete artist offer. State included travel and applicable
                        charges clearly. No payment is taken on acceptance.
                      </p>
                      <textarea
                        aria-label="Bid message"
                        name="message"
                        required
                        maxLength={4000}
                        className="min-h-24 rounded-md border border-input bg-background p-3 sm:col-span-2"
                        placeholder="Your approach, inclusions and terms"
                      />
                      <Button disabled={action.isPending} className="sm:col-span-2">
                        Submit bid
                      </Button>
                    </form>
                  ) : (
                    <p className="mt-4 text-sm text-muted-foreground">
                      Your artist listing must be linked by Encore ops before you can submit bids.
                    </p>
                  ))}
                {bids.length > 0 && (
                  <section className="mt-6">
                    <h3 className="mb-4 font-serif text-xl">
                      {role === "client" ? "Compare offers" : "Bids"}
                    </h3>
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                      {bids.map((b) => {
                        const thread = data.threads.find((t) => t.bid_id === b.id);
                        return (
                          <article
                            key={b.id}
                            className="flex flex-col rounded-md border border-border p-5"
                          >
                            <h4 className="font-serif text-xl">
                              <Link
                                to="/app/artists/$slug"
                                params={{ slug: b.artists?.slug || "" }}
                              >
                                {b.artists?.stage_name}
                              </Link>
                            </h4>
                            <p className="mt-2 text-xs text-muted-foreground">
                              {b.artists?.rating} ★ {b.artists?.verified ? "· Verified" : ""} ·{" "}
                              {b.status}
                            </p>
                            <p className="mt-4 text-2xl">{moneyLabel(b.amount)} artist rate</p>
                            <p className="mt-2 text-sm">
                              Client estimate:{" "}
                              {policyEstimate(b.amount, browse.policy).total == null
                                ? "Pending"
                                : moneyLabel(policyEstimate(b.amount, browse.policy).total || 0)}
                            </p>
                            <p className="mt-2 text-sm">{b.packages?.name || "Custom offer"}</p>
                            <p className="my-4 whitespace-pre-wrap text-sm text-muted-foreground">
                              {b.proposal}
                            </p>
                            <div className="mt-auto flex flex-wrap gap-2">
                              {role === "client" &&
                                g.client_id === data.userId &&
                                g.status === "open" &&
                                b.status === "submitted" && (
                                  <Button
                                    disabled={
                                      action.isPending ||
                                      policyEstimate(b.amount, browse.policy).total == null
                                    }
                                    onClick={() =>
                                      action.mutate({
                                        action: "accept_bid",
                                        payload: { bidId: b.id },
                                      })
                                    }
                                  >
                                    Accept bid
                                  </Button>
                                )}
                              {thread && (
                                <Button asChild variant="outline">
                                  <Link to="/app/messages" search={{ thread: thread.id }}>
                                    Message
                                  </Link>
                                </Button>
                              )}
                              {b.booking_id && (
                                <Button asChild variant="link">
                                  <Link to="/app/bookings">View booking</Link>
                                </Button>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                )}
              </article>
            );
          }}
        </CursorList>
      </div>
      {!gigs.length && (
        <Empty
          title="The next great event starts here"
          detail="Clients post event briefs here; artists submit their own packages and offers."
        />
      )}
    </>
  );
}
