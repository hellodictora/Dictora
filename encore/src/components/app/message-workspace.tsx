import { useLocale } from "@/lib/app/locale";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { sendMessage, markThreadRead } from "@/lib/app/marketplace.functions";
import { useMarket } from "./market-hooks";
import { useAppRole } from "./shell";
import { Empty } from "./states";
import { FlagControl } from "./flag-control";
import { maskContact, paidOnEncore } from "@/lib/app/profit";
import { EncoreProtection } from "./encore-protection";
import { getMessagePage } from "@/lib/app/message-page.functions";
import { CursorList } from "./cursor-list";
export function MessageWorkspace({ selected }: { selected: string }) {
  const { t: tr, locale } = useLocale();
  const { data } = useMarket();
  const { role } = useAppRole();
  const navigate = useNavigate();
  const cache = useQueryClient();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<{ thread: string; body: string; token: string } | null>(
    null,
  );
  const [error, setError] = useState("");
  const lock = useRef(false);
  const send = useServerFn(sendMessage);
  const mark = useServerFn(markThreadRead);
  const thread = data.threads.find((t) => t.id === selected) || data.threads[0];
  const pageCall = useServerFn(getMessagePage);
  const history = useInfiniteQuery({
    queryKey: ["encore", data.userId, "marketplace", "message-history", thread?.id],
    enabled: Boolean(thread),
    initialPageParam: undefined as { time: string; id: string } | undefined,
    queryFn: ({ pageParam }) => {
      if (!thread) throw new Error("Choose a conversation.");
      return pageCall({ data: { threadId: thread.id, before: pageParam } });
    },
    getNextPageParam: (last) => last.next ?? undefined,
  });
  const messages = (
    history.data?.pages.flatMap((p) => p.items) ??
    data.messages.filter((m) => m.thread_id === thread?.id)
  ).sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  const canSend = data.members.some((m) => m.thread_id === thread?.id && m.user_id === data.userId);
  const last = messages.at(-1)?.id;
  const paid = paidOnEncore(data.bookings.find((b) => b.id === thread?.booking_id)?.status || "");
  useEffect(() => {
    if (thread && canSend) {
      void mark({ data: { threadId: thread.id } })
        .then(() => cache.invalidateQueries({ queryKey: ["encore", data.userId, "marketplace"] }))
        .catch(() => {});
    }
  }, [thread?.id, last, canSend, mark, cache, data.userId]);
  async function submit() {
    if (!thread || lock.current) return;
    const body = (drafts[thread.id] || "").trim();
    if (!body) return;
    lock.current = true;
    setError("");
    const token = crypto.randomUUID();
    const input = { thread: thread.id, body, token };
    setPending(input);
    setDrafts((old) => ({ ...old, [thread.id]: "" }));
    try {
      await send({ data: { threadId: thread.id, body, token } });
      await cache.invalidateQueries({ queryKey: ["encore", data.userId, "marketplace"] });
    } catch (err) {
      setDrafts((old) => ({
        ...old,
        [input.thread]: old[input.thread] ? `${body}\n${old[input.thread]}` : body,
      }));
      setError(
        err instanceof Error && err.message.includes("Slow down")
          ? "Slow down. Please wait before sending another message. Your draft is saved."
          : "Your message was not sent. It is back in your draft.",
      );
    } finally {
      setPending(null);
      lock.current = false;
    }
  }
  return (
    <>
      <h1 className="mb-7 font-serif text-4xl">{tr("Messages")}</h1>
      {data.threads.length ? (
        <div className="grid min-h-[600px] gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          <nav
            aria-label={tr("Conversations")}
            className="space-y-2 lg:border-r lg:border-border lg:pr-5"
          >
            <CursorList rows={data.threads} rowKey={(row) => row.id}>
              {(t) => {
                const member = data.members.find(
                  (m) => m.thread_id === t.id && m.user_id === data.userId,
                );
                const unread = data.messages.filter(
                  (m) =>
                    m.thread_id === t.id &&
                    m.sender_id !== data.userId &&
                    m.created_at > (member?.last_read_at || ""),
                ).length;
                return (
                  <Button
                    key={t.id}
                    variant={thread?.id === t.id ? "secondary" : "ghost"}
                    className="h-auto min-h-16 w-full justify-between whitespace-normal text-left"
                    onClick={() => {
                      void navigate({ to: "/app/messages", search: { thread: t.id } });
                    }}
                  >
                    <span className="min-w-0">{t.subject}</span>
                    {unread > 0 && (
                      <span className="ml-2 shrink-0 text-xs">
                        {unread} {tr("unread")}
                      </span>
                    )}
                  </Button>
                );
              }}
            </CursorList>
          </nav>
          <section className="flex min-w-0 flex-col">
            <h2 className="border-b border-border pb-4 font-serif text-2xl">{thread?.subject}</h2>
            {!paid && (
              <p className="mt-3 text-sm text-muted-foreground">
                {tr(
                  "Contact details and payment handles stay hidden until the booking is paid through Encore.",
                )}
              </p>
            )}
            <div
              aria-label={tr("Conversation messages")}
              aria-live="polite"
              className="my-5 max-h-[600px] min-h-64 flex-1 space-y-4 overflow-y-auto pr-2"
            >
              {history.hasNextPage && (
                <Button
                  variant="outline"
                  disabled={history.isFetchingNextPage}
                  onClick={() => void history.fetchNextPage()}
                >
                  {tr("Load earlier messages")}
                </Button>
              )}
              {history.error && (
                <p role="alert" className="text-destructive">
                  {tr("Messages unavailable.")}
                </p>
              )}
              {messages.map((m) => (
                <article
                  key={m.id}
                  className={`max-w-[85%] rounded-md p-4 ${m.sender_id === data.userId ? "ml-auto bg-primary text-primary-foreground" : "bg-accent"}`}
                >
                  <p className="whitespace-pre-wrap break-words text-sm">
                    {paid ? m.body : maskContact(m.body)}
                  </p>
                  <FlagControl kind="message" targetId={m.id} />
                  <p className="mt-2 text-xs opacity-80">
                    {tr(m.sender_id === data.userId ? "You" : "Event participant")} ·{" "}
                    {new Date(m.created_at).toLocaleTimeString(
                      locale === "es" ? "es-US" : "en-US",
                      {
                        hour: "numeric",
                        minute: "2-digit",
                      },
                    )}
                  </p>
                </article>
              ))}
              {pending && pending.thread === thread?.id && (
                <article className="ml-auto max-w-[85%] rounded-md bg-primary p-4 text-primary-foreground opacity-70">
                  <p className="whitespace-pre-wrap break-words text-sm">
                    {paid ? pending.body : maskContact(pending.body)}
                  </p>
                  <p className="mt-2 text-xs">{tr("Sending…")}</p>
                </article>
              )}
              {!messages.length && !pending && (
                <p className="text-sm text-muted-foreground">
                  {tr("Start your event conversation.")}
                </p>
              )}
            </div>
            {canSend && thread ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void submit();
                }}
                className="flex items-end gap-3 border-t border-border pt-4"
              >
                <textarea
                  aria-label={tr("Message")}
                  maxLength={16000}
                  value={drafts[thread.id] || ""}
                  onChange={(e) => setDrafts((old) => ({ ...old, [thread.id]: e.target.value }))}
                  placeholder={tr("Your event, in conversation…")}
                  className="min-h-24 min-w-0 flex-1 rounded-md border border-input bg-background p-3"
                />
                <Button
                  type="submit"
                  aria-label={tr("Send message")}
                  title={tr("Send message")}
                  size="icon"
                  disabled={Boolean(pending) || !(drafts[thread.id] || "").trim()}
                >
                  <Send />
                </Button>
              </form>
            ) : (
              <p className="text-sm text-muted-foreground">{tr("Read-only oversight")}</p>
            )}
            {error && (
              <p role="alert" className="mt-3 text-sm text-destructive">
                {tr(error)}
              </p>
            )}
          </section>
        </div>
      ) : (
        <Empty
          title={tr("A little quiet for now")}
          detail="Booking requests and gig bids connect you with your event participants here."
        />
      )}
      <EncoreProtection />
    </>
  );
}
