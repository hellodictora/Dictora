import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getPrivateFile } from "@/lib/app/phase-three.functions";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { accountQuery, catalogQuery } from "@/lib/app/queries";
import { applicationSchema, completeness } from "@/lib/app/phase-three";
import { categories, moneyLabel } from "@/lib/app/marketplace";
import { usePhaseThree, usePhaseAction } from "./phase-three-hooks";
import { useMarket, useMarketAction } from "./market-hooks";
import { uploadArtistImage } from "@/lib/app/image-upload";
import { MobileFileInput } from "./mobile-file-input";
import { supabase } from "@/integrations/supabase/client";
import { BookingWorkspace } from "./booking-workspace";
import { GigWorkspace } from "./gig-workspace";
import { Empty } from "./states";
import { PayoutSetupCard } from "./payment-placeholder";
import { NeedsReply } from "./needs-reply";
import { sampleBrowse } from "@/lib/app/sample-catalog";
import {
  artistQueue,
  readInquiryRequests,
  quoteNotes,
  replyToInquiry,
  type SavedInquiry,
} from "@/lib/app/availability-inquiry";
import type { MarketData } from "@/lib/app/marketplace.queries";
import { useLocale } from "@/lib/app/locale";
import { supabasePublicConfigured } from "@/lib/app/supabase-configured";
import { ConfirmationFixtures, useConfirmationFixtures } from "./confirmation-fixtures";
import { PaymentFixtures, usePaymentFixtures } from "./payment-fixtures";
import { ArtistCalendar } from "./booking-summary";
import { mediaSource } from "./artist-grid";
import { PersonFace } from "./person-face";
import { sendMessage } from "@/lib/app/marketplace.functions";
const fresh = {
  stageName: "",
  category: "music",
  bio: "",
  neighborhood: "",
  travelRadius: 0,
  bufferMinutes: 0,
  media: [] as { path: string; src: string }[],
  packages: [
    {
      name: "",
      price: 0,
      duration: 1,
      priceUnit: "event" as "event" | "guest",
      inclusions: [] as string[],
      addOns: [] as { name: string; price: number }[],
    },
  ],
  submit: false,
};
const sampleArtistKey = "encore-sample-artist";

export function ArtistWorkspace() {
  if (!supabasePublicConfigured()) return <SampleArtistNeedsReply />;
  return <ConnectedArtistWorkspace />;
}

function SampleArtistNeedsReply() {
  const { t } = useLocale();
  const accounts = sampleBrowse().artists.filter(
    (artist) => artist.slug === "quartet" || artist.slug === "celeste",
  );
  const [slug, setSlug] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return window.sessionStorage.getItem(sampleArtistKey);
  });
  const [selected, setSelected] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const scroll = useRef(0);
  const artist = accounts.find((item) => item.slug === slug) || null;
  const inquiries = artist ? artistQueue(readInquiryRequests(), artist.id) : [];
  const fixtures = useConfirmationFixtures();
  const payments = usePaymentFixtures();
  void tick;
  return (
    <>
      <p className="text-xs uppercase text-muted-foreground">{t("Sample roster.")}</p>
      <h1 className="mt-2 font-serif text-4xl">
        {t(fixtures ? "Calendar" : payments ? "Payments" : "Needs reply")}
      </h1>
      {fixtures ? <ConfirmationFixtures view="calendar" /> : null}
      {payments ? <PaymentFixtures view="artist" /> : null}
      <p className={`mt-3 max-w-2xl text-sm text-muted-foreground ${selected ? "max-lg:hidden" : ""}`}>
        {t("Sample roster preview. No artist is contacted.")}
      </p>
      <div
        className={`mt-5 flex flex-col gap-2 sm:flex-row ${selected ? "max-lg:hidden" : ""}`}
        role="group"
        aria-label={t("Choose an artist account")}
      >
        {accounts.map((item) => (
          <Button
            key={item.id}
            type="button"
            variant={item.slug === slug ? "default" : "outline"}
            className="h-11 gap-2"
            aria-pressed={item.slug === slug}
            onClick={() => {
              window.sessionStorage.setItem(sampleArtistKey, item.slug);
              setSlug(item.slug);
              setSelected(null);
            }}
          >
            <PersonFace src={mediaSource(item.media)} name={item.stage_name} className="size-8" />
            {item.stage_name}
          </Button>
        ))}
      </div>
      {artist ? (
        <div className={selected ? "max-lg:hidden" : ""}>
          <ArtistCalendar inquiries={inquiries} />
        </div>
      ) : null}
      {artist ? (
        inquiries.length ? (
          <div className="mt-8">
            <NeedsReply
              inquiries={inquiries}
              selectedId={selected}
              onSelect={(id) => {
                scroll.current = window.scrollY;
                setSelected(id);
              }}
              onBack={() => {
                setSelected(null);
                requestAnimationFrame(() => window.scrollTo(0, scroll.current));
              }}
              onSend={(inquiryKey, kind, body, messageId) => {
                replyToInquiry(
                  inquiryKey,
                  {
                    id: messageId,
                    at: new Date().toISOString(),
                    from: "artist",
                    kind,
                    body,
                  },
                  kind === "unavailable" ? "unavailable" : undefined,
                );
                setTick((value) => value + 1);
              }}
              onQuote={(inquiryKey, quote, messageId) => {
                replyToInquiry(
                  inquiryKey,
                  {
                    id: messageId,
                    at: new Date().toISOString(),
                    from: "artist",
                    kind: "quote",
                    body: quoteNotes(quote),
                    quote,
                  },
                  "quoted",
                );
                setTick((value) => value + 1);
              }}
              onUpdated={() => setTick((value) => value + 1)}
            />
          </div>
        ) : (
          <p className="mt-8 text-sm text-muted-foreground">{t("No requests yet")}</p>
        )
      ) : (
        <p className="mt-8 text-sm">{t("Choose an artist account")}</p>
      )}
    </>
  );
}

function ConnectedArtistWorkspace() {
  const { data: account } = useSuspenseQuery(accountQuery());
  const { data: phase } = usePhaseThree();
  const { data: market } = useMarket();
  const { data: catalog } = useSuspenseQuery(catalogQuery());
  const action = usePhaseAction();
  const saved = applicationSchema.safeParse(
    phase.applications.find((a) => a.user_id === account.userId)?.payload,
  );
  const [form, setForm] = useState(saved.success ? saved.data : fresh);
  const { t } = useLocale();
  const [tab, setTab] = useState("inbox");
  const [step, setStep] = useState(saved.success ? saved.data.step || 0 : 0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const ownBookings = market.bookings.filter((b) => b.artists?.user_id === account.userId);
  const score = completeness(form);
  const ownId = account.artist?.id;
  const views = phase.analytics?.views || 0;
  const saves = phase.analytics?.saves || 0;
  const openFile = useServerFn(getPrivateFile);
  async function saveDraft(next: number) {
    try {
      await action.mutateAsync({
        action: "application",
        payload: { ...form, step: next, submit: false },
      });
      setStep(next);
      setNotice("Draft saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Draft could not save");
    }
  }
  return (
    <>
      <p className="text-xs uppercase text-muted-foreground">Artist workspace</p>
      <h1 className="mt-3 font-serif text-4xl">Your next curtain call.</h1>
      <nav
        aria-label="Artist workspace views"
        className="my-6 flex gap-2 overflow-x-auto border-b border-border pb-4"
      >
        {["inbox", "profile", "claim", "calendar", "earnings", "analytics"].map((item) => (
          <Button
            key={item}
            variant={tab === item ? "default" : "ghost"}
            onClick={() => setTab(item)}
            aria-pressed={tab === item}
            className="capitalize"
          >
            {t(item === "inbox" ? "Needs reply" : item)}
          </Button>
        ))}
      </nav>
      {tab === "profile" && (
        <>
          <div className="mb-6 flex items-center justify-between gap-5">
            <div className="flex-1">
              <p className="text-sm">Profile completeness · {score}%</p>
              <progress
                aria-label="Profile completeness"
                value={score}
                max={100}
                className="mt-2 h-2 w-full accent-primary"
              />
            </div>
            <p className="text-sm capitalize">
              {phase.applications.find((a) => a.user_id === account.userId)?.status || "Draft"}
            </p>
          </div>
          <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Onboarding steps">
            {["Your identity", "Photos & documents", "Packages", "Review"].map((label, i) => (
              <Button
                key={label}
                variant={step === i ? "secondary" : "ghost"}
                onClick={() => void saveDraft(i)}
              >
                {i + 1}. {label}
              </Button>
            ))}
          </div>
          <form
            className="max-w-3xl space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              setError("");
              setNotice("");
              try {
                await action.mutateAsync({
                  action: "application",
                  payload: { ...form, step: step === 3 ? 3 : step + 1, submit: step === 3 },
                });
                setNotice(step === 3 ? "Submitted to ops for verification." : "Draft saved.");
                if (step < 3) setStep((v) => v + 1);
              } catch (err) {
                setError(err instanceof Error ? err.message : "Profile could not save");
              }
            }}
          >
            {step === 0 && (
              <>
                <label className="block text-sm">
                  Stage name
                  <Input
                    aria-label="Artist stage name"
                    value={form.stageName}
                    maxLength={100}
                    onChange={(e) => setForm((f) => ({ ...f, stageName: e.target.value }))}
                  />
                </label>
                <label className="block text-sm">
                  Category
                  <select
                    aria-label="Artist category"
                    className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3"
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  >
                    {Object.entries(categories).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm">
                  Bio
                  <textarea
                    aria-label="Artist bio"
                    value={form.bio}
                    maxLength={10000}
                    onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
                    className="mt-2 min-h-32 w-full rounded-md border border-input bg-background p-3"
                  />
                </label>
                <label className="block text-sm">
                  Neighborhood
                  <Input
                    aria-label="Artist neighborhood"
                    value={form.neighborhood}
                    maxLength={100}
                    onChange={(e) => setForm((f) => ({ ...f, neighborhood: e.target.value }))}
                  />
                </label>
                <label className="block text-sm">
                  Travel radius (miles)
                  <Input
                    aria-label="Travel radius"
                    type="number"
                    min={0}
                    max={1000}
                    value={form.travelRadius}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, travelRadius: Number(e.target.value) }))
                    }
                  />
                </label>
              </>
            )}
            {step === 1 && (
              <>
                <label className="block text-sm">
                  Listing photos
                  <MobileFileInput
                    aria-label="Upload artist photos"
                    type="file"
                    accept="image/*"
                    multiple
                    className="mt-2 block w-full"
                    disabled={busy}
                    onChange={async (e) => {
                      const files = Array.from(e.target.files || []);
                      setBusy(true);
                      setError("");
                      try {
                        const uploads: { path: string; src: string }[] = [];
                        for (const file of files.slice(0, 20 - form.media.length))
                          uploads.push(await uploadArtistImage(file, account.userId));
                        const updated = {
                          ...form,
                          media: [...form.media, ...uploads].slice(0, 20),
                        };
                        try {
                          await action.mutateAsync({
                            action: "application",
                            payload: { ...updated, step, submit: false },
                          });
                          setForm(updated);
                        } catch (e) {
                          await supabase.storage
                            .from("encore-artist-media")
                            .remove(uploads.map((v) => v.path));
                          throw e;
                        }
                      } catch (err) {
                        setError(err instanceof Error ? err.message : "Upload failed");
                      } finally {
                        setBusy(false);
                      }
                    }}
                  />
                </label>
                <p className="text-sm text-muted-foreground">
                  {form.media.length} photos uploaded · held privately until approved.
                </p>
                {form.media.map((m) => (
                  <div key={m.path} className="flex items-center gap-3">
                    <span className="min-w-0 flex-1 truncate text-sm">
                      {m.path.split("/").pop()}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={async () => {
                        try {
                          const updated = {
                            ...form,
                            media: form.media.filter((v) => v.path !== m.path),
                          };
                          await action.mutateAsync({
                            action: "application",
                            payload: { ...updated, step, submit: false },
                          });
                          setForm(updated);
                          await supabase.storage.from("encore-artist-media").remove([m.path]);
                        } catch (e) {
                          setError(e instanceof Error ? e.message : "Photo could not remove");
                        }
                      }}
                    >
                      Remove photo
                    </Button>
                  </div>
                ))}
                {phase.documents
                  .filter((d) => d.user_id === account.userId)
                  .map((d) => (
                    <div key={d.id} className="flex flex-wrap gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={async () => {
                          try {
                            window.open(
                              await openFile({ data: { path: d.path } }),
                              "_blank",
                              "noopener,noreferrer",
                            );
                          } catch (e) {
                            setError(e instanceof Error ? e.message : "Document unavailable");
                          }
                        }}
                      >
                        Open {d.kind} document
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={async () => {
                          try {
                            await action.mutateAsync({
                              action: "remove_document",
                              payload: { id: d.id },
                            });
                            await supabase.storage
                              .from("encore-private-documents")
                              .remove([d.path]);
                          } catch (e) {
                            setError(e instanceof Error ? e.message : "Document could not remove");
                          }
                        }}
                      >
                        Remove {d.kind} document
                      </Button>
                    </div>
                  ))}
                {(["id", "insurance"] as const).map((kind) => (
                  <label key={kind} className="block text-sm">
                    {kind === "id" ? "Identity document" : "Insurance document"}
                    <MobileFileInput
                      aria-label={`Upload ${kind} document`}
                      type="file"
                      accept="image/*,application/pdf"
                      className="mt-2 block w-full"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setError("");
                        setBusy(true);
                        try {
                          if (file.size > 10 * 1024 * 1024)
                            throw new Error("Choose a document smaller than 10 MB.");
                          const path = `${account.userId}/${kind}-${crypto.randomUUID()}.${file.name.split(".").pop()}`;
                          const r = await supabase.storage
                            .from("encore-private-documents")
                            .upload(path, file);
                          if (r.error) throw new Error("Document upload failed.");
                          try {
                            await action.mutateAsync({
                              action: "document",
                              payload: { path, kind },
                            });
                          } catch (e) {
                            await supabase.storage.from("encore-private-documents").remove([path]);
                            throw e;
                          }
                          setNotice("Private document saved.");
                        } catch (err) {
                          setError(err instanceof Error ? err.message : "Upload failed");
                        } finally {
                          setBusy(false);
                        }
                      }}
                    />
                  </label>
                ))}
                <p className="text-xs text-muted-foreground">
                  Documents are visible only to you and Encore ops.
                </p>
              </>
            )}
            {step === 2 && (
              <>
                {form.packages.map((p, i) => (
                  <fieldset key={i} className="space-y-3 border-b border-border pb-5">
                    <legend className="font-serif text-xl">Package {i + 1}</legend>
                    <Input
                      aria-label={`Package ${i + 1} name`}
                      placeholder="Package name"
                      value={p.name}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          packages: f.packages.map((v, j) =>
                            j === i ? { ...v, name: e.target.value } : v,
                          ),
                        }))
                      }
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <label className="text-sm">
                        Artist rate
                        <Input
                          aria-label={`Package ${i + 1} price`}
                          type="number"
                          min={0}
                          max={1000000}
                          value={p.price}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              packages: f.packages.map((v, j) =>
                                j === i ? { ...v, price: Number(e.target.value) } : v,
                              ),
                            }))
                          }
                        />
                      </label>
                      <label className="text-sm">
                        Hours
                        <Input
                          aria-label={`Package ${i + 1} duration`}
                          type="number"
                          min={0.25}
                          max={72}
                          step={0.25}
                          value={p.duration}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              packages: f.packages.map((v, j) =>
                                j === i ? { ...v, duration: Number(e.target.value) } : v,
                              ),
                            }))
                          }
                        />
                      </label>
                    </div>
                    <select
                      aria-label={`Package ${i + 1} unit`}
                      className="h-11 rounded-md border border-input bg-background px-3"
                      value={p.priceUnit}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          packages: f.packages.map((v, j) =>
                            j === i
                              ? { ...v, priceUnit: e.target.value === "guest" ? "guest" : "event" }
                              : v,
                          ),
                        }))
                      }
                    >
                      <option value="event">Per event</option>
                      <option value="guest">Per guest</option>
                    </select>
                    <Input
                      aria-label={`Package ${i + 1} inclusions`}
                      placeholder="Inclusions, separated by commas"
                      value={p.inclusions.join(", ")}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          packages: f.packages.map((v, j) =>
                            j === i
                              ? { ...v, inclusions: e.target.value.split(",").map((s) => s.trim()) }
                              : v,
                          ),
                        }))
                      }
                    />
                    {p.addOns.map((extra, k) => (
                      <div key={k} className="grid grid-cols-2 gap-2">
                        <Input
                          aria-label={`Add-on ${k + 1} name`}
                          value={extra.name}
                          placeholder="Add-on name"
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              packages: f.packages.map((v, j) =>
                                j === i
                                  ? {
                                      ...v,
                                      addOns: v.addOns.map((x, l) =>
                                        l === k ? { ...x, name: e.target.value } : x,
                                      ),
                                    }
                                  : v,
                              ),
                            }))
                          }
                        />
                        <Input
                          aria-label={`Add-on ${k + 1} price`}
                          type="number"
                          min={0}
                          value={extra.price}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              packages: f.packages.map((v, j) =>
                                j === i
                                  ? {
                                      ...v,
                                      addOns: v.addOns.map((x, l) =>
                                        l === k ? { ...x, price: Number(e.target.value) } : x,
                                      ),
                                    }
                                  : v,
                              ),
                            }))
                          }
                        />
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          packages: f.packages.map((v, j) =>
                            j === i ? { ...v, addOns: [...v.addOns, { name: "", price: 0 }] } : v,
                          ),
                        }))
                      }
                    >
                      Add add-on
                    </Button>
                  </fieldset>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      packages: [
                        ...f.packages,
                        {
                          name: "",
                          price: 0,
                          duration: 1,
                          priceUnit: "event" as const,
                          inclusions: [],
                          addOns: [],
                        },
                      ],
                    }))
                  }
                >
                  Add package
                </Button>
              </>
            )}
            {step === 3 && (
              <>
                <h2 className="font-serif text-2xl">{form.stageName}</h2>
                <p>{form.bio}</p>
                <p className="text-sm">
                  {form.neighborhood} · {form.packages.length} packages · {form.media.length} photos
                </p>
                <p className="text-sm text-muted-foreground">
                  Ops reviews your identity, insurance and listing before publication.
                </p>
              </>
            )}
            <Button
              type="button"
              variant="outline"
              disabled={busy || action.isPending}
              onClick={() => void saveDraft(step)}
            >
              Save draft
            </Button>
            <Button disabled={busy || action.isPending}>
              {step === 3 ? "Submit for verification" : "Save and continue"}
            </Button>
          </form>
        </>
      )}
      {tab === "claim" && (
        <>
          <h2 className="font-serif text-2xl">Claim your existing Encore listing</h2>
          <form
            className="mt-6 max-w-xl space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              action.mutate({
                action: "claim",
                payload: { artistId: f.get("artist"), evidence: String(f.get("evidence")) },
              });
            }}
          >
            <select
              name="artist"
              aria-label="Existing Encore listing"
              required
              className="h-11 w-full rounded-md border border-input bg-background px-3"
            >
              <option value="">Choose your listing</option>
              {catalog.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.stage_name}
                </option>
              ))}
            </select>
            <textarea
              name="evidence"
              aria-label="Listing ownership evidence"
              required
              minLength={10}
              maxLength={4000}
              placeholder="How can ops verify that this listing is yours?"
              className="min-h-28 w-full rounded-md border border-input bg-background p-3"
            />
            <Button disabled={action.isPending}>Submit listing claim</Button>
          </form>
          {phase.claims
            .filter((c) => c.user_id === account.userId)
            .map((c) => (
              <p key={c.id} className="mt-4 text-sm">
                {c.artists?.stage_name} · {c.status} · {c.notes}
              </p>
            ))}
        </>
      )}
      {tab === "calendar" && (
        <>
          <h2 className="font-serif text-2xl">Availability & buffer time</h2>
          {!account.artist ? (
            <Empty
              title="Claim or verify your listing first"
              detail="Calendar updates require an approved listing."
            />
          ) : (
            <>
              <form
                className="mt-6 max-w-xl space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  action.mutate({
                    action: "availability",
                    payload: {
                      startsOn: String(f.get("start")),
                      endsOn: String(f.get("end")),
                      weekday: f.get("weekday") === "" ? null : Number(f.get("weekday")),
                      state: f.get("state"),
                      bufferMinutes: Number(f.get("buffer")),
                    },
                  });
                }}
              >
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-sm">
                    Start date
                    <Input name="start" aria-label="Calendar start date" type="date" required />
                  </label>
                  <label className="text-sm">
                    End date
                    <Input name="end" aria-label="Calendar end date" type="date" required />
                  </label>
                </div>
                <select
                  name="state"
                  aria-label="Availability state"
                  className="h-11 rounded-md border border-input bg-background px-3"
                >
                  <option value="available">Available</option>
                  <option value="blocked">Blocked</option>
                </select>
                <select
                  name="weekday"
                  aria-label="Recurring weekday"
                  className="mt-3 h-11 max-w-full rounded-md border border-input bg-background px-3"
                >
                  <option value="">Every date in range</option>
                  {[
                    "Sunday",
                    "Monday",
                    "Tuesday",
                    "Wednesday",
                    "Thursday",
                    "Friday",
                    "Saturday",
                  ].map((d, i) => (
                    <option key={d} value={i}>
                      {d}, recurring
                    </option>
                  ))}
                </select>
                <label className="block text-sm">
                  Buffer minutes
                  <Input
                    name="buffer"
                    aria-label="Booking buffer minutes"
                    type="number"
                    min={0}
                    max={1440}
                    defaultValue={form.bufferMinutes}
                  />
                </label>
                <Button disabled={action.isPending}>Save availability</Button>
              </form>
              <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {market.availability
                  .filter((v) => v.artist_id === ownId)
                  .slice(0, 60)
                  .map((v) => (
                    <div key={v.id} className="border-b border-border py-3 text-sm">
                      {new Date(v.starts_at).toLocaleDateString("en-US", {
                        timeZone: "America/Chicago",
                      })}
                      <p className="capitalize text-muted-foreground">{v.state}</p>
                    </div>
                  ))}
              </div>
            </>
          )}
        </>
      )}
      {tab === "inbox" && (
        <>
          <h2 className="font-serif text-3xl">{t("Needs reply")}</h2>
          <div className="mt-6">
            <ConnectedNeedsReply />
          </div>
          <Button asChild variant="outline" className="my-5">
            <Link to="/app/messages">{t("Open conversation")}</Link>
          </Button>
          <BookingWorkspace />
          <section className="mt-10">
            <GigWorkspace />
          </section>
        </>
      )}
      {tab === "earnings" && (
        <>
          <h2 className="font-serif text-3xl">Earnings</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            Quoted payouts are provisional until attorney, travel and tax amounts are configured.
          </p>
          {ownBookings
            .filter((b) => b.status !== "cancelled")
            .map((b) => (
              <div key={b.id} className="border-b border-border py-4 text-sm">
                <p>
                  {b.event_type} · artist total {moneyLabel(b.artist_rate)}
                </p>
                <p>
                  Artist fee {moneyLabel(b.artist_service_fee)} · provisional payout{" "}
                  {moneyLabel(b.artist_net_payout ?? b.artist_rate - b.artist_service_fee)}
                </p>
                <p className="text-muted-foreground">
                  Attorney {b.pricing_ready ? moneyLabel(b.attorney_fee) : "pending"} · tax/travel{" "}
                  {b.pricing_ready ? "configured" : "pending"}
                </p>
              </div>
            ))}
          <div className="my-7 grid gap-6 border-y border-border py-6 sm:grid-cols-3">
            {[
              [
                "Contracted artist rates",
                ownBookings
                  .filter((b) => !["requested", "quoted", "cancelled"].includes(b.status))
                  .reduce((n, b) => n + b.artist_rate, 0),
              ],
              [
                "Attorney deductions",
                ownBookings.some((b) => !b.pricing_ready)
                  ? null
                  : ownBookings.reduce((n, b) => n + b.attorney_fee, 0),
              ],
              [
                "Expected artist payout",
                ownBookings
                  .filter((b) => !["requested", "quoted", "cancelled"].includes(b.status))
                  .reduce((n, b) => n + (b.artist_net_payout ?? b.artist_payout ?? 0), 0),
              ],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="mt-2 font-serif text-3xl">
                  {value == null ? "Pending" : moneyLabel(Number(value))}
                </p>
              </div>
            ))}
          </div>
          <PayoutSetupCard />
          <Button asChild variant="outline" className="mt-5">
            <Link to="/app/profit">Artist Pro & instant payout readiness</Link>
          </Button>
        </>
      )}
      {tab === "analytics" && (
        <>
          <h2 className="font-serif text-3xl">Profile analytics</h2>
          <div className="mt-7 grid grid-cols-2 gap-6 sm:grid-cols-4">
            {[
              ["Views", views],
              ["Saves", saves],
              ["Requests", phase.analytics?.requests || 0],
              [
                "Conversion",
                `${ownBookings.length ? Math.round((ownBookings.filter((b) => !["requested", "quoted", "cancelled"].includes(b.status)).length / ownBookings.length) * 100) : 0}%`,
              ],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="mt-2 font-serif text-3xl">{value}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-xs text-muted-foreground">
            Recorded views only. Conversion compares accepted-or-later requests with all requests.
          </p>
          <section className="mt-8 border-t border-border pt-6">
            <h3 className="font-serif text-2xl">Artist Pro · monthly performance</h3>
            {Array.isArray(phase.advancedAnalytics) ? (
              <>
                {!phase.advancedAnalytics.length && (
                  <p className="mt-3 text-sm">No recorded monthly activity yet.</p>
                )}
                {phase.advancedAnalytics.map((row, i) =>
                  row && typeof row === "object" && !Array.isArray(row) ? (
                    <p key={i} className="mt-3 text-sm">
                      {String(row["month"])} · {String(row["requests"])} requests ·{" "}
                      {String(row["accepted"])} accepted · {moneyLabel(Number(row["contracted"]))}{" "}
                      contracted artist rates
                    </p>
                  ) : null,
                )}
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Advanced monthly analytics require an active Artist Pro plan. Activates when Stripe
                is connected.
              </p>
            )}
          </section>
        </>
      )}
      {notice && (
        <p role="status" className="mt-5 text-sm">
          {notice}
        </p>
      )}
      {(error || action.error) && (
        <p role="alert" className="mt-5 text-sm text-destructive">
          {error || action.error?.message}
        </p>
      )}
    </>
  );
}

function artistBookings(market: MarketData, userId: string): SavedInquiry[] {
  return artistQueue(
    market.bookings.flatMap((booking) => {
      if (booking.artists?.user_id !== userId) return [];
      if (!["requested", "quoted", "cancelled"].includes(booking.status)) return [];
      const thread = market.threads.find((item) => item.booking_id === booking.id);
      const messages = market.messages
        .filter((item) => item.thread_id === thread?.id)
        .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
      const status =
        booking.status === "quoted"
          ? "quoted"
          : booking.status === "cancelled"
            ? "unavailable"
            : "requested";
      return [
        {
          inquiryKey: booking.id,
          artistId: booking.artist_id,
          artistName: booking.artists?.stage_name || "",
          artistSlug: booking.artists?.slug || "",
          guestName: "Guest",
          date: (booking.event_date || "").slice(0, 10),
          time: booking.event_type === "Availability" ? null : booking.event_time || null,
          location: booking.venue,
          guests: booking.guests,
          status,
          preview: false,
          messages: [
            ...(booking.notes
              ? [
                  {
                    id: `${booking.id}:request`,
                    at: booking.created_at,
                    from: "guest" as const,
                    kind: "request" as const,
                    body: booking.notes,
                  },
                ]
              : []),
            ...messages.map((message) => ({
              id: message.id,
              at: message.created_at,
              from: (message.sender_id === userId ? "artist" : "guest") as "artist" | "guest",
              kind: "question" as const,
              body: message.body,
            })),
          ],
        },
      ];
    }),
    market.bookings.find((booking) => booking.artists?.user_id === userId)?.artist_id || "",
  );
}

function ConnectedNeedsReply() {
  const { data: account } = useSuspenseQuery(accountQuery());
  const { data: market } = useMarket();
  const action = useMarketAction();
  const send = useServerFn(sendMessage);
  const [selected, setSelected] = useState<string | null>(null);
  const scroll = useRef(0);
  const inquiries = artistBookings(market, account.userId);
  if (!inquiries.length) return null;
  return (
    <NeedsReply
      inquiries={inquiries}
      selectedId={selected}
      onSelect={(id) => {
        scroll.current = window.scrollY;
        setSelected(id);
      }}
      onBack={() => {
        setSelected(null);
        requestAnimationFrame(() => window.scrollTo(0, scroll.current));
      }}
      onSend={(inquiryKey, kind, body, messageId) => {
        const thread = market.threads.find((item) => item.booking_id === inquiryKey);
        if (thread) {
          void send({ data: { threadId: thread.id, body, token: messageId } });
        }
        if (kind === "unavailable") {
          action.mutate({
            action: "change",
            payload: { bookingId: inquiryKey, kind: "cancel", reason: body },
          });
        }
      }}
      onQuote={(inquiryKey, quote, messageId) => {
        const booking = market.bookings.find((item) => item.id === inquiryKey);
        const thread = market.threads.find((item) => item.booking_id === inquiryKey);
        const body = quoteNotes(quote);
        if (booking) {
          action.mutate({
            action: "quote",
            payload: {
              bookingId: inquiryKey,
              artistRate: quote.price,
              encoreFee: booking.encore_fee,
              tax: booking.tax,
              travel: quote.travel?.amount ?? booking.travel,
              notes: body,
            },
          });
        }
        if (thread) {
          void send({ data: { threadId: thread.id, body, token: messageId } });
        }
      }}
      onUpdated={() => undefined}
    />
  );
}
