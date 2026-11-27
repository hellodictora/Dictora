import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  startInstagram,
  completeInstagram,
  listInstagram,
  importInstagram,
  disconnectInstagram,
} from "@/lib/app/instagram.functions";
export function InstagramConnect({ artist }: { artist: boolean }) {
  const start = useServerFn(startInstagram),
    complete = useServerFn(completeInstagram),
    list = useServerFn(listInstagram),
    save = useServerFn(importInstagram),
    disconnect = useServerFn(disconnectInstagram);
  const [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false),
    [media, setMedia] = useState<{ id: string; title: string; url: string }[]>([]),
    [ids, setIds] = useState<string[]>([]),
    [cursor, setCursor] = useState<string | undefined>(),
    [next, setNext] = useState<string | null>(null);
  async function connect() {
    const popup = window.open("", "encore-instagram", "width=600,height=720");
    if (!popup) {
      setStatus("Allow popups to connect.");
      return;
    }
    setBusy(true);
    try {
      const r = await start();
      if (r.status !== "authorize") {
        popup.close();
        setStatus("Owner credentials pending.");
        return;
      }
      const result = await new Promise<{ code: string; state: string }>((resolve, reject) => {
        const clean = () => {
          window.removeEventListener("message", onMessage);
          window.clearInterval(timer);
        };
        const onMessage = (e: MessageEvent) => {
          if (e.origin !== window.location.origin || e.source !== popup) return;
          if (
            e.data?.type === "encoreInstagramComplete" &&
            typeof e.data.code === "string" &&
            typeof e.data.state === "string"
          ) {
            clean();
            resolve({ code: e.data.code, state: e.data.state });
          } else if (e.data?.type === "encoreInstagramFailed") {
            clean();
            reject(new Error("Connection failed."));
          }
        };
        window.addEventListener("message", onMessage);
        const timer = window.setInterval(() => {
          if (popup.closed) {
            clean();
            reject(new Error("Connection closed."));
          }
        }, 500);
        popup.location.href = r.authorizationUrl;
      });
      await complete({ data: result });
      setStatus("Instagram connection saved.");
    } catch {
      popup.close();
      setStatus("Instagram could not connect. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function load(after?: string) {
    setBusy(true);
    try {
      const r = await list({ data: { cursor: after } });
      setMedia(r.media);
      setCursor(after);
      setNext(r.cursor);
      setIds([]);
      setStatus(r.status === "setup_needed" ? "Connect Instagram first." : "");
    } catch {
      setStatus("Instagram media unavailable. Reconnect to renew access.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="mt-8 border-t border-border pt-6">
      <h2 className="font-serif text-2xl">Instagram portfolio</h2>
      <div className="my-4 flex flex-wrap gap-3">
        <Button disabled={busy} variant="outline" onClick={() => void connect()}>
          Connect Instagram
        </Button>
        {artist && (
          <Button disabled={busy} variant="outline" onClick={() => void load()}>
            Choose media
          </Button>
        )}
        <Button
          disabled={busy}
          variant="outline"
          onClick={async () => {
            setBusy(true);
            try {
              await disconnect();
              setMedia([]);
              setStatus("Instagram disconnected. Encore imports removed.");
            } catch {
              setStatus("Disconnect unavailable.");
            } finally {
              setBusy(false);
            }
          }}
        >
          Disconnect & remove imports
        </Button>
      </div>
      <ul>
        {media.map((m) => (
          <li className="flex items-center gap-3 py-3" key={m.id}>
            <Checkbox
              id={`instagram-${m.id}`}
              checked={ids.includes(m.id)}
              onCheckedChange={(v) =>
                setIds((old) => (v === true ? [...old, m.id] : old.filter((id) => id !== m.id)))
              }
            />
            <label htmlFor={`instagram-${m.id}`} className="break-words">
              {m.title}
            </label>
          </li>
        ))}
      </ul>
      {next && (
        <Button disabled={busy} variant="outline" onClick={() => void load(next)}>
          Next media
        </Button>
      )}
      {ids.length > 0 && (
        <Button
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              const r = await save({ data: { ids, cursor } });
              setStatus(`${r.count} imports awaiting moderation.`);
              setIds([]);
            } catch {
              setStatus("Import unavailable. Choose media from the current page.");
            } finally {
              setBusy(false);
            }
          }}
        >
          Import selected
        </Button>
      )}
      {status && (
        <p role="status" className="mt-3 text-sm">
          {status}
        </p>
      )}
    </section>
  );
}
