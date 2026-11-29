import { useLocale } from "@/lib/app/locale";
import { BookingPaymentSteps } from "./payment-placeholder";
import { CalendarExport } from "./calendar-export";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useSuspenseQuery } from "@tanstack/react-query";
import { browseQuery } from "@/lib/app/public-queries";
import { policyEstimate, bookingEstimate } from "@/lib/app/pricing";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppRole } from "./shell";
import { useMarket, useMarketAction } from "./market-hooks";
import { bookingStates } from "@/lib/app/schemas";
import { isPastBooking, moneyLabel } from "@/lib/app/marketplace";
import {
  acceptInquiryQuote,
  bookingStatusLabel,
  bookingSummary,
  bookingTurn,
  currentQuote,
  eventTimeLabel,
  openedQuoteId,
  readInquiryRequests,
  replyToInquiry,
} from "@/lib/app/availability-inquiry";
import { BookingSummary } from "./booking-summary";
import { GuestQuote, QuoteThreadLine } from "./inquiry-quote";
import { mediaSource } from "./artist-grid";
import { PersonFace } from "./person-face";
import { ConfirmationFixtures, useConfirmationFixtures } from "./confirmation-fixtures";
import { confirmBookingTime } from "@/lib/app/booking-confirmation.functions";
import { sampleBrowse } from "@/lib/app/sample-catalog";
import { supabasePublicConfigured } from "@/lib/app/supabase-configured";
import { Empty } from "./states";
import type { MarketData } from "@/lib/app/marketplace.queries";
import { ContractWorkspace } from "./contract-workspace";
import { useProfitAction } from "./profit-hooks";
import { EncoreProtection } from "./encore-protection";
import { useNavigate } from "@tanstack/react-router";
import { CursorList } from "./cursor-list";
import { EventDay } from "./event-day";
type Booking = MarketData["bookings"][number];
function ReviewForm({ bookingId }: { bookingId: string }) {
  const { t, locale } = useLocale();
  const action = useMarketAction();
  return (
    <form
      className="mt-5 space-y-3 border-t border-border pt-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        action.mutate({
          action: "review",
          payload: {
            bookingId,
            rating: Number(f.get("rating")),
            body: String(f.get("body")),
            categoryRatings: {
              quality: Number(f.get("quality")),
              communication: Number(f.get("communication")),
              value: Number(f.get("value")),
            },
          },
        });
      }}
    >
      <h3 className="font-serif text-xl">{t("Review your event")}</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {["rating", "quality", "communication", "value"].map((k) => (
          <label key={k} className="text-xs capitalize">
            {t(k === "rating" ? "Overall" : k)}
            <select
              aria-label={`${k} rating`}
              name={k}
              className="mt-1 h-10 w-full rounded-md border border-input bg-background px-2"
              defaultValue="5"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <textarea
        aria-label={t("Review")}
        name="body"
        required
        maxLength={4000}
        placeholder={t("What made this event memorable?")}
        className="min-h-24 w-full rounded-md border border-input bg-background p-3"
      />
      <Button disabled={action.isPending}>{t("Submit review")}</Button>
      {action.error && (
        <p role="alert" className="text-sm text-destructive">
          {action.error.message}
        </p>
      )}
    </form>
  );
}
function BookingRow({ booking }: { booking: Booking }) {
  const { t, locale } = useLocale();
  const profit = useProfitAction();
  const navigate = useNavigate();
  const { data } = useMarket();
  const { role } = useAppRole();
  const action = useMarketAction();
  const { data: browse } = useSuspenseQuery(browseQuery());
  const [quoteRate, setQuoteRate] = useState(booking.artist_rate);
  const estimate = policyEstimate(quoteRate, browse.policy);
  const savedPrice = bookingEstimate(booking, browse.policy);
  const [change, setChange] = useState(false);
  const [confirmStart, setConfirmStart] = useState(
    /^\d{2}:\d{2}$/.test(booking.event_time) ? booking.event_time : "",
  );
  const [confirmEnd, setConfirmEnd] = useState("");
  const [confirmMessage, setConfirmMessage] = useState("");
  const [confirmOutcome, setConfirmOutcome] = useState("");
  const confirmToken = useRef("");
  const confirmTime = useServerFn(confirmBookingTime);
  const isClient = role === "client" && booking.client_id === data.userId;
  const isArtist = role === "artist" && booking.artists?.user_id === data.userId;
  const turn = bookingTurn(
    booking.status,
    isArtist ? "artist" : "guest",
    booking.status === "confirmed" || booking.status === "completed",
  );
  const onScreenAction =
    turn.action === "Review agreement" ||
    turn.action === "Sign the agreement" ||
    turn.action === "Pay the deposit";
  const thread = data.threads.find((t) => t.booking_id === booking.id);
  const changes = data.changes.filter((c) => c.booking_id === booking.id);
  const artist = booking.artists?.stage_name || t("Artist");
  const when = booking.event_date
    ? new Date(booking.event_date).toLocaleDateString(locale === "es" ? "es-US" : "en-US", {
        timeZone: "America/Chicago",
        dateStyle: "medium",
      })
    : t("Date pending");
  const slug = booking.artists?.slug;
  return (
    <article className="border-b border-border py-7">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1.4fr)_11rem_minmax(0,1fr)_9rem_auto] sm:items-center">
        <h2 className="flex min-w-0 items-center gap-3 break-words font-serif text-2xl">
          <PersonFace
            src={mediaSource(
              browse.artists.find((item) => item.id === booking.artist_id)?.media ?? null,
            )}
            name={artist}
          />
          {artist}
        </h2>
        <p className="text-sm">{when}</p>
        <p className="min-w-0 break-words text-sm">{booking.venue || t("Location pending")}</p>
        <p className="text-sm font-medium">{t(bookingStatusLabel(booking.status))}</p>
        <div>
          {thread ? (
            <Button asChild variant="outline" className="h-11 w-full sm:w-auto">
              <Link to="/app/messages" search={{ thread: thread.id }}>
                {t("Open conversation")}
              </Link>
            </Button>
          ) : slug ? (
            <Button asChild variant="outline" className="h-11 w-full sm:w-auto">
              <Link to="/app/artists/$slug" params={{ slug }}>
                {t("View artist")}
              </Link>
            </Button>
          ) : null}
        </div>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        {booking.event_type}
        {booking.packages?.name ? ` · ${booking.packages.name}` : ""} · {booking.guests} {t("guests")}
        {booking.event_time ? ` · ${booking.event_time}` : ""}
      </p>
      <p data-next-step className="mt-3 text-sm">
        {t(turn.sentence)}
      </p>
      {onScreenAction ? (
        <Button
          type="button"
          className="mt-3 h-11"
          data-primary-action={turn.action}
          onClick={() =>
            document
              .getElementById(
                turn.action === "Pay the deposit" ? `payment-${booking.id}` : `agreement-${booking.id}`,
              )
              ?.scrollIntoView({ block: "start" })
          }
        >
          {t(turn.action ?? "")}
        </Button>
      ) : null}
      {turn.confirmed && <CalendarExport bookingId={booking.id} />}
      <p className="mt-3 font-serif text-2xl">
        {booking.pricing_ready ? moneyLabel(booking.total || 0) : moneyLabel(savedPrice.subtotal)}
      </p>
      <details className="mt-5">
        <summary className="cursor-pointer text-sm">{t("Price breakdown & event details")}</summary>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <dl className="space-y-2 text-sm">
            {[
              ["Artist rate", booking.artist_rate],
              ["Encore fee", booking.encore_fee],
              ["Tax on client fee", savedPrice.tax],
              ["Travel", savedPrice.travel],
              ["Attorney deduction", booking.pricing_ready ? booking.attorney_fee : null],
              ["Provisional deposit at signing", savedPrice.provisionalDeposit],
              ["Artist fee", savedPrice.artistFee],
              ["Provisional artist payout", savedPrice.provisionalPayout],
            ].map(([label, value]) => (
              <div key={t(String(label))} className="flex justify-between">
                <dt>{t(String(label))}</dt>
                <dd>{value == null ? t("Pending") : moneyLabel(Number(value))}</dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-muted-foreground">
            {t(
              "Balance due before the event. Tax, travel and attorney amounts stay pending until configured.",
            )}
          </p>
          <div className="text-sm text-muted-foreground">
            <p>{booking.notes || t("No additional notes")}</p>
            <p className="mt-2">{booking.quote_notes}</p>
            <p className="mt-2">
              {Array.isArray(booking.selected_add_ons) ? booking.selected_add_ons.join(", ") : ""}
            </p>
          </div>
        </div>
      </details>
      <ol aria-label={t("Booking status timeline")} className="mt-6 flex flex-wrap gap-3">
        {(booking.status === "cancelled"
          ? (["cancelled"] as const)
          : bookingStates
              .filter((state) => state !== "cancelled")
              .slice(0, bookingStates.indexOf(booking.status) + 1)
        ).map((state) => (
          <li key={state} className="border-t-2 border-primary pt-2 text-xs">
            {t(bookingStatusLabel(state))}
          </li>
        ))}
      </ol>
      <div id={`agreement-${booking.id}`}>
        {!["requested", "quoted", "cancelled"].includes(booking.status) && (
          <ContractWorkspace bookingId={booking.id} />
        )}
      </div>
      <div id={`payment-${booking.id}`}>
        <BookingPaymentSteps deposit={savedPrice.provisionalDeposit} subtotal={savedPrice.subtotal} />
      </div>
      <EncoreProtection />
      {booking.status === "confirmed" && (
        <EventDay
          bookingId={booking.id}
          userId={data.userId}
          isArtist={isArtist}
          isClient={isClient}
          isOps={role === "ops"}
        />
      )}
      {isArtist && (
        <p className="mt-3 text-sm">
          {t("Artist fee:")} {moneyLabel(booking.artist_service_fee)} {t("· Provisional payout:")}{" "}
          {savedPrice.provisionalPayout != null
            ? moneyLabel(savedPrice.provisionalPayout)
            : t("Pending")}{" "}
          {t("· Legal fee is remitted in full, never Encore revenue.")}
        </p>
      )}
      {isClient && isPastBooking(booking.status) && (
        <div className="mt-4 flex flex-wrap gap-3">
          <Button
            variant="outline"
            disabled={profit.isPending}
            onClick={() =>
              profit.mutate(
                { action: "book_again", payload: { bookingId: booking.id } },
                {
                  onSuccess: () => {
                    void navigate({ to: "/app/events" });
                  },
                },
              )
            }
          >
            {t("Book again")}
          </Button>
          {booking.status === "completed" && (
            <Button
              variant="outline"
              disabled={profit.isPending}
              onClick={() =>
                profit.mutate({
                  action: "reminder",
                  payload: { bookingId: booking.id, enabled: true },
                })
              }
            >
              {t("Remind me next year")}
            </Button>
          )}
        </div>
      )}
      {profit.error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {profit.error.message}
        </p>
      )}
      {isArtist && ["requested", "quoted"].includes(booking.status) && (
        <form
          className="mt-5 border-t border-border pt-5"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            action.mutate({
              action: "quote",
              payload: {
                bookingId: booking.id,
                artistRate: Number(f.get("artistRate")),
                encoreFee: Number(f.get("encoreFee")),
                tax: Number(f.get("tax")),
                travel: Number(f.get("travel")),
                notes: String(f.get("notes") || ""),
              },
            });
          }}
        >
          <h3 className="font-serif text-xl">{t("Send your itemized quote")}</h3>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Artist rate", "artistRate", booking.artist_rate],
              ["Encore fee", "encoreFee", booking.encore_fee],
              ["Taxes", "tax", booking.tax],
              ["Travel", "travel", booking.travel],
            ].map(([label, key, value]) => (
              <label key={key} className="text-sm">
                {t(String(label))}
                <Input
                  aria-label={String(label)}
                  name={String(key)}
                  type="number"
                  min={0}
                  max={1000000}
                  step="0.01"
                  required
                  disabled={key !== "artistRate"}
                  value={
                    key === "artistRate"
                      ? quoteRate
                      : key === "encoreFee"
                        ? (estimate.fee ?? "")
                        : key === "tax"
                          ? (estimate.tax ?? "")
                          : (estimate.travel ?? "")
                  }
                  placeholder={t("Pending")}
                  onChange={(e) => setQuoteRate(Number(e.target.value))}
                />
              </label>
            ))}
          </div>
          <label className="mt-3 block text-sm">
            {t("Quote notes")}
            <Input
              aria-label={t("Quote notes")}
              name="notes"
              placeholder={t("Inclusions, applicable charges and travel details")}
              maxLength={4000}
            />
          </label>
          <Button type="submit" className="mt-4" disabled={action.isPending}>
            {t("Send quote")}
          </Button>
        </form>
      )}
      {isClient && booking.status === "paid_deposit" && (
        <form
          className="mt-4 grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!confirmStart || !confirmEnd) return;
            if (!confirmToken.current) confirmToken.current = crypto.randomUUID();
            void confirmTime({
              data: {
                bookingId: booking.id,
                token: confirmToken.current,
                start: confirmStart,
                end: confirmEnd,
                timeZone: "America/Chicago",
              },
            }).then((saved) => {
              setConfirmOutcome(saved.outcome);
              setConfirmMessage(saved.message);
            });
          }}
        >
          <p className="text-sm">{t("Add the start and end time before confirming this time.")}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">
              {t("Start time")}
              <Input
                aria-label={t("Start time")}
                type="time"
                value={confirmStart}
                required
                onChange={(event) => setConfirmStart(event.target.value)}
              />
            </label>
            <label className="text-sm">
              {t("End time")}
              <Input
                aria-label={t("End time")}
                type="time"
                value={confirmEnd}
                required
                onChange={(event) => setConfirmEnd(event.target.value)}
              />
            </label>
          </div>
          {confirmStart && confirmEnd ? (
            <Button type="submit" className="h-11 w-full sm:w-auto">
              {t("Confirm this time")}
            </Button>
          ) : null}
          {confirmMessage ? <p className="text-sm">{t(confirmMessage)}</p> : null}
          {confirmOutcome === "taken" ? (
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full sm:w-auto"
              onClick={() =>
                action.mutate({
                  action: "change",
                  payload: {
                    bookingId: booking.id,
                    kind: "change",
                    reason: "Request another time.",
                  },
                })
              }
            >
              {t("Request another time")}
            </Button>
          ) : null}
        </form>
      )}
      {isClient && booking.status === "quoted" && (
        <div className="mt-4">
          <p className="mb-3 text-sm">
            {t("Review the full breakdown above. Accepting does not take a payment.")}
          </p>
          <Button
            disabled={action.isPending || !booking.pricing_ready}
            onClick={() => action.mutate({ action: "accept", payload: { bookingId: booking.id } })}
          >
            {t("Accept quote ·")}{" "}
            {booking.pricing_ready ? moneyLabel(booking.total || 0) : "Pricing pending"}
          </Button>
        </div>
      )}
      {isClient && !isPastBooking(booking.status) && (
        <Button variant="link" className="mt-4 px-0" onClick={() => setChange((v) => !v)}>
          {t("Request a change or cancellation")}
        </Button>
      )}
      {change && (
        <form
          className="mt-3 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            action.mutate(
              {
                action: "change",
                payload: {
                  bookingId: booking.id,
                  kind: f.get("kind") === "cancel" ? "cancel" : "change",
                  reason: String(f.get("reason")),
                },
              },
              { onSuccess: () => setChange(false) },
            );
          }}
        >
          <select
            aria-label={t("Request type")}
            name="kind"
            className="h-10 rounded-md border border-input bg-background px-3"
          >
            <option value="change">{t("Change event details")}</option>
            <option value="cancel">{t("Request cancellation")}</option>
          </select>
          <Input
            name="reason"
            aria-label={t("Change request reason")}
            placeholder={t("What would you like to change?")}
            required
            maxLength={4000}
          />
          <Button disabled={action.isPending}>{t("Send request")}</Button>
          <p className="text-xs text-muted-foreground">
            {t("Your booking remains unchanged until the request is reviewed.")}
          </p>
        </form>
      )}
      {changes.map((c) => (
        <p key={c.id} className="mt-3 text-sm text-muted-foreground">
          {c.kind === "cancel" ? "Cancellation" : "Change"} {t("request ·")} {c.status}: {c.reason}
        </p>
      ))}
      {booking.status === "completed" &&
        (isArtist || isClient) &&
        !data.reviews.some((r) => r.booking_id === booking.id && r.reviewer_id === data.userId) && (
          <ReviewForm bookingId={booking.id} />
        )}{" "}
      {action.error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {action.error.message}
        </p>
      )}
    </article>
  );
}
function GuestBookings() {
  const { t } = useLocale();
  const [tick, setTick] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const lock = useRef(false);
  const requests = readInquiryRequests();
  const fixtures = useConfirmationFixtures();
  const [openedId, setOpenedId] = useState<string | null>(null);
  const now = new Date();
  void tick;
  useEffect(() => {
    setOpenedId(openedQuoteId());
  }, [tick]);
  function answer(inquiryKey: string, kind: "answer" | "request" = "answer") {
    if (lock.current) return;
    const body = (drafts[inquiryKey] || "").trim();
    if (!body) return;
    lock.current = true;
    replyToInquiry(inquiryKey, {
      id: crypto.randomUUID(),
      at: new Date().toISOString(),
      from: "guest",
      kind,
      body,
    });
    setDrafts((current) => ({ ...current, [inquiryKey]: "" }));
    setTick((value) => value + 1);
    lock.current = false;
  }
  return (
    <>
      <p className="text-xs uppercase text-muted-foreground">{t("Sample roster.")}</p>
      <h1 className="mt-2 font-serif text-4xl">{t("Bookings")}</h1>
      <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
        {t("Sample roster preview. No artist is contacted.")}
      </p>
      {fixtures ? <ConfirmationFixtures view="guests" /> : null}
      {openedId &&
      !requests.some((request) => request.messages.some((message) => message.quote?.id === openedId)) ? (
        <p role="status" className="mt-6 max-w-2xl text-sm">
          {t("This quote is not on this device. In this preview, the quote stays on the device where the request was saved.")}
        </p>
      ) : null}
      {requests.length ? (
        <div className="mt-8 divide-y divide-border border-y border-border">
          {requests.map((request) => {
            const last = request.messages.at(-1);
            const waiting = last?.from === "artist" && last.kind === "question";
            const quote = currentQuote(request);
            const portrait = mediaSource(
              sampleBrowse().artists.find((item) => item.slug === request.artistSlug)?.media ?? null,
            );
            const summary = bookingSummary(request, "guest");
            const thread = (
              <>
                {request.messages.map((message) =>
                  message.quote ? (
                    <QuoteThreadLine key={message.id} inquiry={request} quote={message.quote} now={now} />
                  ) : (
                    <p key={message.id} className="break-words text-sm">
                      <span className="font-medium">
                        {message.from === "guest" ? t("You") : request.artistName}
                      </span>
                      <span className="mt-1 block">{message.body}</span>
                    </p>
                  ),
                )}
              </>
            );
            if (summary) {
              return (
                <article key={request.inquiryKey} className="grid min-w-0 gap-3 py-5">
                  <BookingSummary inquiry={request} viewer="guest" portrait={portrait}>
                    {thread}
                    {quote ? (
                      <form
                        className="grid gap-2"
                        onSubmit={(event) => {
                          event.preventDefault();
                          answer(request.inquiryKey, "request");
                        }}
                      >
                        <label className="text-sm">
                          {t("Request a change")}
                          <textarea
                            aria-label={t("Request a change")}
                            value={drafts[request.inquiryKey] || ""}
                            maxLength={4000}
                            onChange={(event) =>
                              setDrafts((current) => ({
                                ...current,
                                [request.inquiryKey]: event.target.value,
                              }))
                            }
                            className="mt-2 min-h-20 w-full rounded-md border border-input bg-background p-3"
                          />
                        </label>
                        <Button type="submit" variant="outline" className="h-11 w-full sm:w-auto">
                          {t("Request a change")}
                        </Button>
                      </form>
                    ) : null}
                  </BookingSummary>
                  <p className="break-all text-xs text-muted-foreground">{request.inquiryKey}</p>
                  {request.preview ? <p className="text-xs text-muted-foreground">{t("Preview")}</p> : null}
                </article>
              );
            }
            return (
              <article key={request.inquiryKey} className="grid min-w-0 gap-3 py-5">
                <h2 className="flex min-w-0 items-center gap-3 break-words font-serif text-2xl">
                  <PersonFace src={portrait} name={request.artistName} />
                  <span className="min-w-0">{request.artistName}</span>
                </h2>
                {quote ? (
                  <GuestQuote
                    inquiry={request}
                    openedId={openedId}
                    now={now}
                    onAccept={(quoteId) => {
                      const decision = acceptInquiryQuote(request.inquiryKey, quoteId);
                      setTick((value) => value + 1);
                      return decision.error;
                    }}
                  />
                ) : (
                  <>
                    <p className="text-sm">
                      {request.date} · {t(eventTimeLabel(request.time))}
                    </p>
                    <p className="break-words text-sm">{request.location}</p>
                    {request.guests != null ? (
                      <p className="text-sm">
                        {request.guests} {t("guests")}
                      </p>
                    ) : null}
                  </>
                )}
                <p className="text-sm font-medium">{t(bookingStatusLabel(request.status))}</p>
                <p className="text-sm">{t("This request leaves the date open.")}</p>
                <p className="break-all text-xs text-muted-foreground">{request.inquiryKey}</p>
                {request.preview ? (
                  <p className="text-xs text-muted-foreground">{t("Preview")}</p>
                ) : null}
                <div className="min-w-0 space-y-3">{thread}</div>
                {quote ? (
                  <form
                    className="grid gap-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      answer(request.inquiryKey, "request");
                    }}
                  >
                    <label className="text-sm">
                      {t("Request a change")}
                      <textarea
                        aria-label={t("Request a change")}
                        value={drafts[request.inquiryKey] || ""}
                        maxLength={4000}
                        onChange={(event) =>
                          setDrafts((current) => ({
                            ...current,
                            [request.inquiryKey]: event.target.value,
                          }))
                        }
                        className="mt-2 min-h-20 w-full rounded-md border border-input bg-background p-3"
                      />
                    </label>
                    <Button type="submit" variant="outline" className="h-11 w-full sm:w-auto">
                      {t("Request a change")}
                    </Button>
                  </form>
                ) : null}
                {waiting ? (
                  <form
                    className="grid gap-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      answer(request.inquiryKey);
                    }}
                  >
                    <label className="text-sm">
                      {t("Answer")}
                      <textarea
                        aria-label={t("Answer")}
                        value={drafts[request.inquiryKey] || ""}
                        maxLength={4000}
                        onChange={(event) =>
                          setDrafts((current) => ({
                            ...current,
                            [request.inquiryKey]: event.target.value,
                          }))
                        }
                        className="mt-2 min-h-20 w-full rounded-md border border-input bg-background p-3"
                      />
                    </label>
                    <Button type="submit" className="h-11 w-full sm:w-auto">
                      {t("Answer")}
                    </Button>
                  </form>
                ) : (
                  <Button asChild variant="outline" className="h-11 w-full scroll-mb-28 sm:w-auto">
                    <Link to="/app/artists/$slug" params={{ slug: request.artistSlug }}>
                      {t("View artist")}
                    </Link>
                  </Button>
                )}
              </article>
            );
          })}
        </div>
      ) : fixtures ? null : (
        <Empty title="No requests yet" detail="Ask an artist about a date and the request will show up here.">
          <Button asChild>
            <Link to="/app/artists">{t("Find artists")}</Link>
          </Button>
        </Empty>
      )}
    </>
  );
}

export function BookingWorkspace() {
  if (!supabasePublicConfigured()) return <GuestBookings />;
  return <AccountBookings />;
}

function AccountBookings() {
  const { t: tr, locale } = useLocale();
  const { data } = useMarket();
  const { role } = useAppRole();
  const [tab, setTab] = useState("upcoming");
  const bookings = data.bookings
    .filter(
      (b) =>
        role === "ops" ||
        (role === "client"
          ? b.client_id === data.userId
          : role === "artist"
            ? b.artists?.user_id === data.userId
            : false),
    )
    .filter((b) => (tab === "past" ? isPastBooking(b.status) : !isPastBooking(b.status)));
  return (
    <>
      <p className="text-xs uppercase text-muted-foreground">
        {tr(
          role === "ops"
            ? "Read-only oversight"
            : role === "artist"
              ? "Requests & quotes"
              : "Your occasions",
        )}
      </p>
      <h1 className="mt-2 font-serif text-4xl">
        {tr(role === "artist" ? "Your stage, your schedule." : "Bookings")}
      </h1>
      <div
        className="mt-6 flex gap-2 border-b border-border pb-4"
        role="group"
        aria-label={tr("Booking view")}
      >
        {["upcoming", "past"].map((t) => (
          <Button
            key={t}
            variant={tab === t ? "default" : "ghost"}
            onClick={() => setTab(t)}
            aria-pressed={tab === t}
            className="capitalize"
          >
            {tr(t)}
          </Button>
        ))}
      </div>
      {bookings.length ? (
        <CursorList key={tab} rows={bookings} rowKey={(b) => b.id}>
          {(b) => <BookingRow key={b.id} booking={b} />}
        </CursorList>
      ) : (
        <Empty
          title={tab === "past" ? "No past bookings" : "No requests yet"}
          detail={
            role === "artist"
              ? "Incoming booking requests and quotes will appear here."
              : "Ask an artist about a date and the request will show up here."
          }
        >
          {role === "client" && tab === "upcoming" ? (
            <Button asChild>
              <Link to="/app/artists">{tr("Find artists")}</Link>
            </Button>
          ) : null}
        </Empty>
      )}
    </>
  );
}
