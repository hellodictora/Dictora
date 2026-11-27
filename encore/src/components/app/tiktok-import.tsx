import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  listTikTokVideos,
  importTikTokVideos,
  disconnectSocialConnection,
} from "@/lib/app/social-connections.functions";
export function TikTokImport() {
  const list = useServerFn(listTikTokVideos);
  const save = useServerFn(importTikTokVideos);
  const disconnect = useServerFn(disconnectSocialConnection);
  const [videos, setVideos] = useState<
    { id: string; title?: string | undefined; share_url: string }[]
  >([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [cursor, setCursor] = useState(0);
  const [next, setNext] = useState(0);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  async function load(page: number) {
    setBusy(true);
    try {
      const r = await list({ data: { cursor: page } });
      setVideos(r.videos);
      setCursor(page);
      setNext(r.cursor);
      setMore(r.hasMore);
      setSelected([]);
      setStatus(
        r.status === "setup_needed"
          ? "Connect TikTok in settings before importing."
          : r.videos.length
            ? ""
            : "No videos available.",
      );
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Videos unavailable.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="mt-8 border-t border-border pt-6">
      <h2 className="font-serif text-2xl">TikTok portfolio</h2>
      <div className="my-4 flex flex-wrap gap-2">
        <Button variant="outline" disabled={busy} onClick={() => void load(0)}>
          Choose videos
        </Button>
        <Button
          variant="outline"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await disconnect({ data: { connectorId: "tiktok" } });
              setVideos([]);
              setStatus("TikTok disconnected. Encore imports removed.");
            } catch (e) {
              setStatus(e instanceof Error ? e.message : "Disconnect unavailable.");
            } finally {
              setBusy(false);
            }
          }}
        >
          Disconnect & remove imports
        </Button>
      </div>
      <ul className="divide-y divide-border">
        {videos.map((v) => (
          <li key={v.id} className="flex items-center gap-3 py-3">
            <Checkbox
              id={`video-${v.id}`}
              checked={selected.includes(v.id)}
              onCheckedChange={(value) =>
                setSelected((old) =>
                  value === true ? [...old, v.id] : old.filter((id) => id !== v.id),
                )
              }
            />
            <label htmlFor={`video-${v.id}`}>{v.title || "TikTok performance"}</label>
          </li>
        ))}
      </ul>
      {more && (
        <Button disabled={busy} variant="outline" onClick={() => void load(next)}>
          Next videos
        </Button>
      )}
      {videos.length > 0 && (
        <Button
          disabled={busy || !selected.length}
          className="mt-3"
          onClick={async () => {
            setBusy(true);
            try {
              const r = await save({ data: { ids: selected, cursor } });
              setStatus(`${r.count} imports awaiting moderation.`);
              setSelected([]);
            } catch (e) {
              setStatus(e instanceof Error ? e.message : "Import unavailable.");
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
