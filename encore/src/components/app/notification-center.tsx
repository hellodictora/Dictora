import { useState, useEffect } from "react";
import { useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bell, Check, CheckCheck, Settings, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { accountQuery } from "@/lib/app/queries";
import { notificationsQuery } from "@/lib/app/phase-four.queries";
import { notificationKinds, safeNotificationHref } from "@/lib/app/phase-four";
import {
  markNotificationRead,
  saveNotificationPreferences,
  getNotificationEmailPreview,
} from "@/lib/app/phase-four.functions";
export function NotificationCenter() {
  const { data: a } = useSuspenseQuery(accountQuery());
  const [cursors, setCursors] = useState<({ time: string; id: string } | undefined)[]>([undefined]);
  const { data } = useSuspenseQuery(notificationsQuery(a.userId, 0, cursors.at(-1)));
  const [tab, setTab] = useState("activity");
  const [prefs, setPrefs] = useState(data.preferences);
  useEffect(() => setPrefs(data.preferences), [data.preferences]);
  const cache = useQueryClient();
  const read = useServerFn(markNotificationRead);
  const save = useServerFn(saveNotificationPreferences);
  const preview = useServerFn(getNotificationEmailPreview);
  const [html, setHtml] = useState("");
  const [previewError, setPreviewError] = useState("");
  const mark = useMutation({
    mutationFn: (id?: string) => read({ data: { id } }),
    onSuccess: () => cache.invalidateQueries({ queryKey: ["encore", a.userId] }),
  });
  const setting = useMutation({
    mutationFn: () => save({ data: prefs }),
    onSuccess: () => cache.invalidateQueries({ queryKey: ["encore", a.userId] }),
  });
  return (
    <>
      <p className="text-xs uppercase text-muted-foreground">Your Encore</p>
      <h1 className="mt-3 font-serif text-4xl">
        Notifications <span className="text-xl text-muted-foreground">{data.unread} unread</span>
      </h1>
      <nav aria-label="Notification views" className="my-6 flex gap-2 border-b border-border pb-4">
        <Button
          variant={tab === "activity" ? "default" : "ghost"}
          onClick={() => setTab("activity")}
        >
          <Bell />
          Activity
        </Button>
        <Button
          variant={tab === "preferences" ? "default" : "ghost"}
          onClick={() => setTab("preferences")}
        >
          <Settings />
          Preferences
        </Button>
      </nav>
      {tab === "activity" ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">Bookings, contracts and conversations</p>
            <Button
              variant="outline"
              disabled={!data.unread || mark.isPending}
              onClick={() => mark.mutate(undefined)}
            >
              <CheckCheck />
              Mark all read
            </Button>
          </div>
          {!data.items.length ? (
            <p className="py-12 text-muted-foreground">You’re all caught up.</p>
          ) : (
            <div className="mt-5 divide-y divide-border">
              {data.items.map((n) => (
                <article key={n.id} className="flex flex-wrap items-start gap-4 py-5">
                  <div
                    className={`mt-2 size-2 shrink-0 rounded-full ${n.read_at ? "bg-border" : "bg-primary"}`}
                    role="img"
                    aria-label={n.read_at ? "Read" : "Unread"}
                  />
                  <div className="min-w-0 flex-1">
                    <a
                      href={safeNotificationHref(n.href)}
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {n.title}
                    </a>
                    <p className="mt-2 text-sm text-muted-foreground">{n.body}</p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {new Date(n.created_at).toLocaleString()} · {n.kind}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    {!n.read_at && (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Mark ${n.title} read`}
                        title="Mark read"
                        disabled={mark.isPending}
                        onClick={() => mark.mutate(n.id)}
                      >
                        <Check />
                      </Button>
                    )}
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Preview email for ${n.title}`}
                      title="Preview unsent email"
                      onClick={async () => {
                        try {
                          setPreviewError("");
                          setHtml((await preview({ data: { id: n.id } })).html);
                        } catch {
                          setPreviewError("Email preview unavailable.");
                        }
                      }}
                    >
                      <Mail />
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
          <div className="mt-6 flex gap-3">
            <Button
              variant="outline"
              disabled={cursors.length === 1}
              onClick={() => setCursors((old) => old.slice(0, -1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              disabled={!data.next}
              onClick={() => {
                const next = data.next;
                if (next) setCursors((old) => [...old, next]);
              }}
            >
              Next
            </Button>
          </div>
          {html && (
            <section className="mt-8 border-t border-border pt-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl">Unsent email preview</h2>
                <Button variant="ghost" onClick={() => setHtml("")}>
                  Close
                </Button>
              </div>
              <p className="my-3 text-sm text-muted-foreground">
                Email sending is deferred until Encore’s sender domain is verified.
              </p>
              <iframe
                title="Encore email preview"
                sandbox=""
                srcDoc={html}
                className="h-[580px] w-full border border-border"
              />
            </section>
          )}
        </>
      ) : (
        <form
          className="max-w-3xl"
          onSubmit={(e) => {
            e.preventDefault();
            setting.mutate();
          }}
        >
          <p className="mb-6 text-sm text-muted-foreground">
            Email preferences are saved now. Sending starts only after the sender domain is
            verified; past updates won’t be replayed.
          </p>
          <div className="grid grid-cols-[1fr_70px_70px] gap-3 border-b border-border pb-3 text-sm">
            <span>Event</span>
            <span>In-app</span>
            <span>Email</span>
          </div>
          {notificationKinds.map((kind) => (
            <div
              key={kind}
              className="grid grid-cols-[1fr_70px_70px] items-center gap-3 border-b border-border py-5"
            >
              <span className="capitalize">
                {kind === "messages" ? "New-message digest" : kind}
              </span>
              {(["inApp", "email"] as const).map((channel) => (
                <Switch
                  key={channel}
                  aria-label={`${kind} ${channel === "inApp" ? "in-app" : "email"} notifications`}
                  checked={prefs[kind][channel]}
                  onCheckedChange={(value) =>
                    setPrefs((p) => ({ ...p, [kind]: { ...p[kind], [channel]: value } }))
                  }
                />
              ))}
            </div>
          ))}
          <Button className="mt-6" disabled={setting.isPending}>
            Save preferences
          </Button>
          {setting.isSuccess && (
            <p role="status" className="mt-3 text-sm">
              Preferences saved.
            </p>
          )}
        </form>
      )}
      {(mark.error || setting.error || previewError) && (
        <p role="alert" className="mt-4 text-destructive">
          {mark.error?.message || setting.error?.message || previewError}
        </p>
      )}
    </>
  );
}
