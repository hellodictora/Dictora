import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CatalogArtist } from "./artist-grid";
import { moneyLabel } from "@/lib/app/marketplace";
import { useAppRole } from "./shell";
import { usePublicBrowse } from "./browse-context";
import { useLocale } from "@/lib/app/locale";
import { rememberedRoster } from "@/lib/app/artist-directory";
import { supabasePublicConfigured } from "@/lib/app/supabase-configured";
import { submitAvailabilityInquiry } from "@/lib/app/availability-inquiry.functions";
import {
  createInquiryInbox,
  editInquiry,
  inquiryReturnPath,
  markInquiryResume,
  readInquiryDraft,
  readInquiryOutcome,
  rosterEvent,
  bookingStatusLabel,
  sampleGuestName,
  saveInquiryRequest,
  seedInquiry,
  startingPackage,
  takeInquiryResume,
  validateInquiry,
  writeInquiryDraft,
  writeInquiryOutcome,
  type InquiryDraft,
  type InquiryOutcome,
} from "@/lib/app/availability-inquiry";

const inbox = createInquiryInbox();

export function BookingCard({ artist, ask = true }: { artist: CatalogArtist; ask?: boolean }) {
  const { t } = useLocale();
  const preview = usePublicBrowse() && !supabasePublicConfigured();
  const signedOut = usePublicBrowse();
  const { role } = useAppRole();
  const navigate = useNavigate();
  const submit = useServerFn(submitAvailabilityInquiry);
  const packages = artist.packages as { id: string; name: string; price: number }[];
  const offer = packages.length ? startingPackage(packages) : null;
  const [draft, setDraft] = useState<InquiryDraft | null>(null);
  const [outcome, setOutcome] = useState<InquiryOutcome | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const seeded = useRef(false);

  useEffect(() => {
    if (seeded.current || !offer) return;
    seeded.current = true;
    const roster = rosterEvent(rememberedRoster());
    const next = seedInquiry(
      {
        id: artist.id,
        slug: artist.slug,
        stage_name: artist.stage_name,
        packageId: offer.id,
      },
      roster,
      { resume: takeInquiryResume(artist.slug), existing: readInquiryDraft(artist.slug) },
    );
    setDraft(next);
    const saved = readInquiryOutcome(next.inquiryKey);
    if (saved) setOutcome(saved);
  }, [artist.id, artist.slug, artist.stage_name, offer]);

  function update(patch: Partial<Pick<InquiryDraft, "date" | "location" | "guests" | "message" | "packageId">>) {
    setDraft((current) => {
      if (!current) return current;
      const next = editInquiry(current, patch);
      writeInquiryDraft(next);
      return next;
    });
    setError("");
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || pending || outcome) return;
    const parsed = validateInquiry(draft);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    if (signedOut && !preview) {
      writeInquiryDraft(draft);
      markInquiryResume(artist.slug);
      await navigate({
        to: "/auth",
        search: { returnTo: inquiryReturnPath(artist.slug), demo: undefined },
      });
      return;
    }
    setPending(true);
    try {
      const result = await inbox.submit(parsed.record, preview ? "sample" : "connected", async (record) => {
        try {
          const saved = await submit({
            data: {
              packageId: record.packageId,
              artistId: record.artistId,
              inquiryKey: record.inquiryKey,
              eventType: "Availability",
              date: record.date,
              time: "18:00",
              guests: record.guests,
              venue: record.location,
              notes: record.message,
              addOns: [],
            },
          });
          return saved;
        } catch (err) {
          return { error: err instanceof Error ? err.message : "The request was not accepted." };
        }
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      if (result.preview || result.accepted) {
        writeInquiryOutcome(result);
        saveInquiryRequest({
          inquiryKey: result.inquiryKey,
          artistId: parsed.record.artistId,
          artistName: result.artistName,
          artistSlug: parsed.record.artistSlug,
          guestName: sampleGuestName,
          date: result.date,
          time: null,
          location: parsed.record.location,
          guests: result.guests,
          status: "requested",
          preview: result.preview,
          directoryPrice: offer?.price ?? null,
          messages: parsed.record.message
            ? [
                {
                  id: `${result.inquiryKey}:request`,
                  at: new Date().toISOString(),
                  from: "guest",
                  kind: "request",
                  body: parsed.record.message,
                },
              ]
            : [],
        });
        setOutcome(result);
      }
    } finally {
      setPending(false);
    }
  }

  const label = preview ? "Preview request" : ask ? "Ask about availability" : "Request to book";
  return (
    <aside
      id="book"
      className="flex scroll-mt-28 flex-col self-start rounded-md border border-border p-5"
    >
      <p className="font-serif text-xl">{artist.stage_name}</p>
      <h2 className="mt-1 font-serif text-2xl">{t(ask ? "Ask about availability" : "Make it an Encore.")}</h2>
      {preview ? (
        <p className="mt-2 text-sm text-muted-foreground">
          {t("Sample roster preview. No artist is contacted.")}
        </p>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          {t(
            ask
              ? "The date still needs confirmation. A request is not a reservation."
              : "Request first. Review the artist’s quote before accepting.",
          )}
        </p>
      )}
      {outcome ? (
        <InquiryResult outcome={outcome} location={draft?.location || ""} />
      ) : (
        <form method="post" className="mt-5 space-y-4" onSubmit={(event) => void send(event)}>
          {packages.length > 1 ? (
            <label className="block text-sm">
              {t("Package")}
              <select
                aria-label={t("Package")}
                value={draft?.packageId || offer?.id || ""}
                onChange={(event) => update({ packageId: event.target.value })}
                className="mt-2 h-11 w-full rounded-md border border-input bg-background px-2"
              >
                {packages.map((item) => (
                  <option value={item.id} key={item.id}>
                    {item.name} · {moneyLabel(item.price)}
                  </option>
                ))}
              </select>
            </label>
          ) : offer ? (
            <p className="text-sm text-muted-foreground">
              {offer.name} · {moneyLabel(offer.price)}
            </p>
          ) : null}
          <label className="block text-sm">
            {t("Date")}
            <Input
              aria-label={t("Event date")}
              type="date"
              required
              value={draft?.date || ""}
              onChange={(event) => update({ date: event.target.value })}
            />
          </label>
          <label className="block text-sm">
            {t("Location")}
            <Input
              aria-label={t("Location")}
              required
              maxLength={500}
              value={draft?.location || ""}
              onChange={(event) => update({ location: event.target.value })}
            />
          </label>
          <label className="block text-sm">
            {t("Guests")}
            <Input
              aria-label={t("Guests")}
              type="number"
              inputMode="numeric"
              min={1}
              max={10000}
              required
              value={draft?.guests ?? ""}
              onChange={(event) => {
                const text = event.target.value;
                const parsed = Number(text);
                update({
                  guests: text === "" || !Number.isInteger(parsed) ? null : parsed,
                });
              }}
            />
            {draft && draft.guests == null ? (
              <span className="mt-1 block text-xs text-muted-foreground">
                {t("Confirm how many guests are coming.")}
              </span>
            ) : null}
          </label>
          <label className="block text-sm">
            {t("Message")} <span className="text-muted-foreground">({t("Optional")})</span>
            <textarea
              aria-label={t("Message")}
              maxLength={4000}
              value={draft?.message || ""}
              onChange={(event) => update({ message: event.target.value })}
              className="mt-2 min-h-20 w-full rounded-md border border-input bg-background p-3"
            />
          </label>
          {signedOut && !preview ? (
            <p className="text-xs text-muted-foreground">
              {t("Sign in to send this request. Your details stay on this device.")}
            </p>
          ) : null}
          {!signedOut && role !== "client" ? (
            <p className="text-xs text-muted-foreground">
              {t("Booking requests are available in the client view.")}
            </p>
          ) : null}
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {t(error)}
            </p>
          ) : null}
          <Button
            className="h-auto min-h-12 w-full whitespace-normal px-4 py-3 text-center"
            type="submit"
            data-inquiry-action=""
            disabled={!draft || pending || (!signedOut && role !== "client")}
          >
            {t(pending ? "Sending request…" : label)}
          </Button>
        </form>
      )}
    </aside>
  );
}

function InquiryResult({ outcome, location }: { outcome: InquiryOutcome; location: string }) {
  const { t } = useLocale();
  const result = useRef<HTMLDivElement>(null);
  useEffect(() => {
    result.current?.scrollIntoView({ block: "center" });
  }, []);
  return (
    <div ref={result} className="mt-5 scroll-mb-28 space-y-3 text-sm">
      <p>
        {t("Event date")} {outcome.date}
        {location ? ` · ${location}` : ""} · {outcome.guests} {t("Guests")}
      </p>
      <p>{t(bookingStatusLabel("requested"))}</p>
      {outcome.preview ? (
        <p>
          {t("Preview")}. {outcome.artistName} {t("was not contacted.")}{" "}
          {t("This preview was not sent.")}
        </p>
      ) : (
        <p>
          {t("Request saved for")} {outcome.artistName}.
        </p>
      )}
      <Button asChild className="h-12 w-full">
        <Link to="/app/bookings">{t("Find this request in Bookings.")}</Link>
      </Button>
      {outcome.notified ? <p>{t("The artist was notified.")}</p> : null}
    </div>
  );
}
