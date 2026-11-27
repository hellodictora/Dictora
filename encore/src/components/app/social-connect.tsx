import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import {
  startSocialConnection,
  completeSocialConnection,
} from "@/lib/app/social-connections.functions";
export function SocialConnect({ connectorId }: { connectorId: "tiktok" | "google_calendar" }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const start = useServerFn(startSocialConnection);
  const complete = useServerFn(completeSocialConnection);
  async function connect() {
    const popup = window.open("", "encore-connect", "width=600,height=720");
    if (!popup) {
      setStatus("Allow popups to connect.");
      return;
    }
    setBusy(true);
    try {
      const result = await start({ data: { connectorId } });
      if (result.status === "setup_needed") {
        popup.close();
        setStatus("Connect in settings. An owner must configure this service first.");
        return;
      }
      const code = await new Promise<string>((resolve, reject) => {
        const clean = () => {
          window.removeEventListener("message", onMessage);
          window.clearInterval(timer);
        };
        const onMessage = (e: MessageEvent) => {
          if (
            e.origin !== window.location.origin ||
            e.source !== popup ||
            e.data?.connectorId !== connectorId
          )
            return;
          if (e.data?.type === "encoreConnectorComplete" && typeof e.data.code === "string") {
            clean();
            resolve(e.data.code);
          } else if (e.data?.type === "encoreConnectorFailed") {
            clean();
            reject(new Error("Connection failed."));
          }
        };
        window.addEventListener("message", onMessage);
        const timer = window.setInterval(() => {
          if (popup.closed) {
            clean();
            reject(new Error("Connection closed before completion."));
          }
        }, 500);
        popup.location.href = result.authorizationUrl;
      });
      await complete({ data: { connectorId, code } });
      setStatus("Connection saved.");
    } catch (e) {
      popup.close();
      setStatus(e instanceof Error ? e.message : "Connection unavailable.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <Button disabled={busy} variant="outline" onClick={() => void connect()}>
        Connect {connectorId === "tiktok" ? "TikTok" : "Google Calendar"}
      </Button>
      {status && (
        <p role="status" className="mt-2 text-sm">
          {status}
        </p>
      )}
    </div>
  );
}
