import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/app/locale";
import {
  artistNextStep,
  eventTimeLabel,
  needsArtistReply,
  type InquiryMessage,
  type SavedInquiry,
} from "@/lib/app/availability-inquiry";

export function NeedsReply({
  inquiries,
  selectedId,
  onSelect,
  onBack,
  onSend,
}: {
  inquiries: SavedInquiry[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onBack: () => void;
  onSend: (
    inquiryKey: string,
    kind: "quote" | "question" | "unavailable",
    body: string,
    messageId: string,
  ) => void;
}) {
  const { t } = useLocale();
  const selected = inquiries.find((item) => item.inquiryKey === selectedId) || null;
  const waiting = inquiries.filter(needsArtistReply).length;
  return (
    <div className="lg:grid lg:grid-cols-[minmax(16rem,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-8">
      <div className={selected ? "hidden lg:block" : ""}>
        <p className="text-sm text-muted-foreground">
          {waiting} {t(waiting === 1 ? "request needs a reply" : "requests need a reply")}
        </p>
        <div className="mt-3 divide-y divide-border border-y border-border">
          {inquiries.map((inquiry) => (
            <button
              key={inquiry.inquiryKey}
              type="button"
              onClick={() => onSelect(inquiry.inquiryKey)}
              aria-current={inquiry.inquiryKey === selectedId ? "true" : undefined}
              className={`block w-full py-4 text-left ${inquiry.inquiryKey === selectedId ? "lg:bg-accent/40" : ""}`}
            >
              <span className="block font-serif text-2xl">{inquiry.guestName}</span>
              <span className="mt-1 block text-sm">
                {inquiry.date} · {t(eventTimeLabel(inquiry.time))}
              </span>
              <span className="mt-1 block break-words text-sm">{inquiry.location}</span>
              {inquiry.guests != null ? (
                <span className="mt-1 block text-sm">
                  {inquiry.guests} {t("guests")}
                </span>
              ) : null}
              <span className="mt-2 block text-sm font-medium">{t(artistNextStep(inquiry))}</span>
              <span className="mt-1 block break-all text-xs text-muted-foreground">
                {inquiry.inquiryKey}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className={selected ? "" : "hidden lg:block"}>
        {selected ? (
          <RequestDetail inquiry={selected} onBack={onBack} onSend={onSend} />
        ) : (
          <p className="text-sm text-muted-foreground">{t("Choose a request.")}</p>
        )}
      </div>
    </div>
  );
}

function RequestDetail({
  inquiry,
  onBack,
  onSend,
}: {
  inquiry: SavedInquiry;
  onBack: () => void;
  onSend: (
    inquiryKey: string,
    kind: "quote" | "question" | "unavailable",
    body: string,
    messageId: string,
  ) => void;
}) {
  const { t } = useLocale();
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const lock = useRef(false);
  const actions = useRef<HTMLDivElement>(null);
  useEffect(() => {
    actions.current?.scrollIntoView({ block: "end" });
  }, []);
  function send(kind: "quote" | "question" | "unavailable") {
    if (lock.current) return;
    const body = note.trim();
    if (!body) {
      setError("Add a short note.");
      return;
    }
    lock.current = true;
    const messageId = crypto.randomUUID();
    onSend(inquiry.inquiryKey, kind, body, messageId);
    setNote("");
    setError("");
    lock.current = false;
  }
  return (
    <article>
      <Button type="button" variant="ghost" className="mb-3 h-11 px-0 lg:hidden" onClick={onBack}>
        {t("Back")}
      </Button>
      <h2 className="font-serif text-3xl">{inquiry.guestName}</h2>
      <p className="mt-3 text-sm">
        {inquiry.date} · {t(eventTimeLabel(inquiry.time))}
      </p>
      <p className="mt-1 break-words text-sm">{inquiry.location}</p>
      {inquiry.guests != null ? (
        <p className="mt-1 text-sm">
          {inquiry.guests} {t("guests")}
        </p>
      ) : null}
      <p className="mt-1 text-sm font-medium">{t(artistNextStep(inquiry))}</p>
      <p className="mt-1 break-all text-xs text-muted-foreground">{inquiry.inquiryKey}</p>
      <div aria-label={t("Conversation")} className="mt-6 space-y-4 border-t border-border pt-4">
        {inquiry.messages.length ? (
          inquiry.messages.map((message) => <ThreadLine key={message.id} inquiry={inquiry} message={message} />)
        ) : (
          <p className="text-sm text-muted-foreground">{t("No message with the request.")}</p>
        )}
      </div>
      <label className="mt-6 block text-sm">
        {t("Note")}
        <textarea
          aria-label={t("Note")}
          value={note}
          maxLength={4000}
          onChange={(event) => setNote(event.target.value)}
          className="mt-2 min-h-24 w-full rounded-md border border-input bg-background p-3"
        />
      </label>
      {error ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {t(error)}
        </p>
      ) : null}
      <div ref={actions} className="mt-4 grid scroll-mb-28 gap-2 sm:grid-cols-3">
        <Button type="button" className="h-11" onClick={() => send("quote")}>
          {t("Send quote")}
        </Button>
        <Button type="button" variant="outline" className="h-11" onClick={() => send("question")}>
          {t("Ask a question")}
        </Button>
        <Button type="button" variant="outline" className="h-11" onClick={() => send("unavailable")}>
          {t("Unavailable")}
        </Button>
      </div>
    </article>
  );
}

function ThreadLine({ inquiry, message }: { inquiry: SavedInquiry; message: InquiryMessage }) {
  const { t } = useLocale();
  const who = message.from === "artist" ? t("You") : inquiry.guestName;
  return (
    <p className="text-sm">
      <span className="font-medium">{who}</span>
      <span className="mt-1 block break-words">{message.body}</span>
    </p>
  );
}
