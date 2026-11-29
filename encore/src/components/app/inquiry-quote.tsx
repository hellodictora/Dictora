import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/app/locale";
import {
  composeQuote,
  currentQuote,
  draftFromQuote,
  formatQuoteTime,
  openedQuoteNotice,
  pricedTerms,
  quoteActionCopy,
  quoteAcceptedCopy,
  quoteCurrencies,
  quoteLink,
  quoteMoney,
  quoteState,
  quoteSummary,
  quoteTimeZones,
  quoteTotal,
  unknownTerms,
  type QuoteDraft,
  type QuoteVersion,
  type SavedInquiry,
} from "@/lib/app/availability-inquiry";

export function QuoteForm({
  inquiry,
  onSubmit,
  onCancel,
}: {
  inquiry: SavedInquiry;
  onSubmit: (quote: QuoteVersion) => void;
  onCancel: () => void;
}) {
  const { t } = useLocale();
  const existing = currentQuote(inquiry);
  const [draft, setDraft] = useState<QuoteDraft>(() => draftFromQuote(existing));
  const [error, setError] = useState("");
  function set<K extends keyof QuoteDraft>(key: K, value: QuoteDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    const composed = composeQuote(
      draft,
      (existing?.version ?? 0) + 1,
      crypto.randomUUID(),
      new Date(),
    );
    if (!composed.ok) {
      setError(composed.error);
      return;
    }
    setError("");
    onSubmit(composed.quote);
  }
  return (
    <form onSubmit={submit} className="mt-6 grid gap-4 border-t border-border pt-4">
      <h3 className="font-serif text-2xl">{t(existing ? "Revise quote" : "Send quote")}</h3>
      <dl className="grid gap-2 text-sm">
        <div>
          <dt className="text-muted-foreground">{t("Artist")}</dt>
          <dd className="break-words">{inquiry.artistName}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{t("Event date")}</dt>
          <dd>{inquiry.date}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{t("Location")}</dt>
          <dd className="break-words">{inquiry.location}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{t("Guests")}</dt>
          <dd>{inquiry.guests != null ? inquiry.guests : t("Confirm how many guests are coming.")}</dd>
        </div>
      </dl>
      <Field label={t("Service")}>
        <input
          aria-label={t("Service")}
          value={draft.service}
          maxLength={200}
          required
          onChange={(event) => set("service", event.target.value)}
          className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("Start time")}>
          <input
            aria-label={t("Start time")}
            type="time"
            value={draft.start}
            required
            onChange={(event) => set("start", event.target.value)}
            className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3"
          />
        </Field>
        <Field label={t("End time")}>
          <input
            aria-label={t("End time")}
            type="time"
            value={draft.end}
            required
            onChange={(event) => set("end", event.target.value)}
            className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3"
          />
        </Field>
      </div>
      <Field label={t("Event time zone")}>
        <select
          aria-label={t("Event time zone")}
          value={draft.timeZone}
          onChange={(event) => set("timeZone", event.target.value)}
          className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3"
        >
          {quoteTimeZones.map((zone) => (
            <option key={zone.id} value={zone.id}>
              {t(zone.label)}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t("What is included")}>
        <textarea
          aria-label={t("What is included")}
          value={draft.included}
          maxLength={4000}
          onChange={(event) => set("included", event.target.value)}
          placeholder={t("One item per line")}
          className="mt-2 min-h-24 w-full rounded-md border border-input bg-background p-3"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("Price")}>
          <input
            aria-label={t("Price")}
            inputMode="decimal"
            value={draft.price}
            required
            onChange={(event) => set("price", event.target.value)}
            className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3"
          />
        </Field>
        <Field label={t("Currency")}>
          <select
            aria-label={t("Currency")}
            value={draft.currency}
            onChange={(event) => set("currency", event.target.value)}
            className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3"
          >
            {quoteCurrencies.map((currency) => (
              <option key={currency} value={currency}>
                {currency}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label={t("Expiration")}>
        <input
          aria-label={t("Expiration")}
          type="datetime-local"
          value={draft.expiresAt}
          onChange={(event) => set("expiresAt", event.target.value)}
          className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3"
        />
      </Field>
      <fieldset className="grid gap-4">
        <legend className="text-sm text-muted-foreground">{t("Optional")}</legend>
        <OptionalTerm
          label={t("Setup")}
          note={draft.setupNote}
          amount={draft.setupAmount}
          onNote={(value) => set("setupNote", value)}
          onAmount={(value) => set("setupAmount", value)}
        />
        <OptionalTerm
          label={t("Travel")}
          note={draft.travelNote}
          amount={draft.travelAmount}
          onNote={(value) => set("travelNote", value)}
          onAmount={(value) => set("travelAmount", value)}
        />
        <OptionalTerm
          label={t("Overtime")}
          note={draft.overtimeNote}
          amount={draft.overtimeAmount}
          onNote={(value) => set("overtimeNote", value)}
          onAmount={(value) => set("overtimeAmount", value)}
        />
      </fieldset>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {t(error)}
        </p>
      ) : null}
      <div className="grid scroll-mb-28 gap-2 sm:grid-cols-2">
        <Button type="submit" className="h-11">
          {t(existing ? "Send revised quote" : "Send quote")}
        </Button>
        <Button type="button" variant="outline" className="h-11" onClick={onCancel}>
          {t("Back")}
        </Button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      {label}
      {children}
    </label>
  );
}

function OptionalTerm({
  label,
  note,
  amount,
  onNote,
  onAmount,
}: {
  label: string;
  note: string;
  amount: string;
  onNote: (value: string) => void;
  onAmount: (value: string) => void;
}) {
  const { t } = useLocale();
  return (
    <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_8rem]">
      <label className="text-sm">
        {label}
        <input
          aria-label={label}
          value={note}
          maxLength={200}
          onChange={(event) => onNote(event.target.value)}
          className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3"
        />
      </label>
      <label className="text-sm">
        {t("Amount")}
        <input
          aria-label={`${label} amount`}
          inputMode="decimal"
          value={amount}
          onChange={(event) => onAmount(event.target.value)}
          className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3"
        />
      </label>
    </div>
  );
}

export function GuestQuote({
  inquiry,
  openedId,
  now,
  onAccept,
}: {
  inquiry: SavedInquiry;
  openedId: string | null;
  now: Date;
  onAccept: (quoteId: string) => string | null;
}) {
  const { t } = useLocale();
  const quote = currentQuote(inquiry);
  const [error, setError] = useState("");
  if (!quote) return null;
  const state = quoteState(inquiry, quote.id, now);
  const notice = openedQuoteNotice(inquiry, openedId, now);
  const accepted = inquiry.acceptedQuoteId === quote.id;
  useEffect(() => {
    if (!notice) return;
    document.querySelector("[data-current-quote]")?.scrollIntoView({ block: "start" });
  }, [notice]);
  const total = quoteMoney(quoteTotal(quote), quote.currency);
  const priced = pricedTerms(quote);
  const unknown = unknownTerms(quote);
  return (
    <section aria-label={t("Current quote")} data-current-quote={quote.id} className="min-w-0">
      {notice ? (
        <p role="status" data-opened-quote={openedId} className="mb-4 text-sm font-medium">
          {t(notice)}
        </p>
      ) : null}
      <p className="text-sm text-muted-foreground">{t("What will I receive and what will it cost?")}</p>
      <p data-quote-total={quoteTotal(quote)} className="mt-2 font-serif text-4xl break-words">
        {total}
      </p>
      <p className="mt-2 break-words text-lg">{quote.service}</p>
      <p className="mt-1 break-words">{formatQuoteTime(quote)}</p>
      <p className="mt-2 text-sm font-medium">{t("Current quote")}</p>
      <p className="mt-3 break-words text-sm text-muted-foreground">
        {inquiry.artistName} · {inquiry.date}
        {inquiry.location ? ` · ${inquiry.location}` : ""}
        {inquiry.guests != null ? ` · ${inquiry.guests} ${t("guests")}` : ""}
      </p>
      <h3 className="mt-5 text-sm font-medium">{t("Included")}</h3>
      {quote.included.length ? (
        <ul className="mt-2 space-y-1 text-sm">
          {quote.included.map((item) => (
            <li key={item} className="break-words">
              {t("Included")} · {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">{t("Nothing is listed as included.")}</p>
      )}
      {priced.length ? (
        <ul className="mt-3 space-y-1 text-sm">
          {priced.map((term) => (
            <li key={term.label} className="break-words">
              {t(term.label)} · {quoteMoney(term.amount ?? 0, quote.currency)}
              {term.note ? ` · ${term.note}` : ""}
            </li>
          ))}
        </ul>
      ) : null}
      {unknown.length ? (
        <>
          <h3 className="mt-5 text-sm font-medium">{t("Unknown cost")}</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {unknown.map((term) => (
              <li key={term.label} className="break-words">
                {t("Unknown cost")} · {t(term.label)}
                {term.note ? ` · ${term.note}` : ""}
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {inquiry.directoryPrice != null ? (
        <p className="mt-5 break-words border-t border-border pt-4 text-sm text-muted-foreground">
          {t("Directory starting price")} {quoteMoney(inquiry.directoryPrice, "USD")}. {t("This is not the quote.")}
        </p>
      ) : null}
      {quote.expiresAt ? (
        <p className="mt-3 text-sm text-muted-foreground">
          {t("Expiration")} {new Date(quote.expiresAt).toLocaleString()}
        </p>
      ) : null}
      {accepted ? (
        <p className="mt-5 text-sm">{t(quoteAcceptedCopy())}</p>
      ) : state === "expired" ? (
        <p className="mt-5 text-sm">{t("This quote expired. It cannot be accepted.")}</p>
      ) : (
        <div className="mt-5">
          <p className="text-sm">{t(quoteActionCopy())}</p>
          <Button
            type="button"
            className="mt-3 h-11 w-full sm:w-auto"
            onClick={() => setError(onAccept(quote.id) ?? "")}
          >
            {t("Accept quote")}
          </Button>
          {error ? (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {t(error)}
            </p>
          ) : null}
        </div>
      )}
    </section>
  );
}

export function QuoteThreadLine({
  inquiry,
  quote,
  now,
}: {
  inquiry: SavedInquiry;
  quote: QuoteVersion;
  now: Date;
}) {
  const { t } = useLocale();
  const state = quoteState(inquiry, quote.id, now);
  const current = state === "current" || state === "expired";
  return (
    <div data-quote-id={quote.id} data-quote-state={state} className="min-w-0 text-sm">
      <p className="font-medium">{t(current ? "Current quote" : "Earlier quote")}</p>
      <p className="mt-1 break-words">{quoteSummary(quote)}</p>
      {state === "superseded" ? (
        <p className="mt-1">{t("This quote was replaced. It cannot be accepted.")}</p>
      ) : null}
      {state === "expired" ? <p className="mt-1">{t("This quote expired. It cannot be accepted.")}</p> : null}
      <a className="mt-1 inline-block underline" href={quoteLink(quote.id)}>
        {t("Open this quote")}
      </a>
    </div>
  );
}
