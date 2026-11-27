import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ShieldCheck, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { getNvidiaConfiguration } from "@/lib/encore-ai.functions";
import type { NvidiaState } from "@/lib/encore-ai";

export function NvidiaStatusPanel({
  open,
  onOpenChange,
  latest,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  latest: NvidiaState | null;
}) {
  const call = useServerFn(getNvidiaConfiguration);
  const [config, setConfig] = useState<{ configured: boolean; model: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function refresh() {
    setBusy(true);
    setError("");
    try {
      setConfig(await call());
    } catch {
      setError("Connection status could not be checked. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (open) void refresh();
  }, [open]);
  const labels: Record<NvidiaState, string> = {
    ready: "Last request succeeded",
    missing_key: "Key missing",
    authentication: "Authentication failed",
    model_unavailable: "Model unavailable",
    rate_limited: "Rate limited",
    timeout: "Request timed out",
    unreachable: "NVIDIA could not be reached",
    error: "Last request failed",
  };
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="encore-theme w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2 font-serif text-2xl">
            <ShieldCheck className="size-5" /> NVIDIA connection
          </SheetTitle>
          <SheetDescription>Secure server-side generation</SheetDescription>
        </SheetHeader>
        <dl className="mt-6 space-y-5 text-sm" aria-live="polite">
          <div>
            <dt className="text-muted-foreground">Configuration</dt>
            <dd className="mt-1 font-medium">
              {config
                ? config.configured
                  ? "NVIDIA key is saved"
                  : "NVIDIA key is not saved"
                : busy
                  ? "Checking…"
                  : "Not checked"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Latest generation in this session</dt>
            <dd className="mt-1 font-medium">
              {latest ? labels[latest] : "Not tested in this session"}
            </dd>
          </div>
          {config && (
            <div>
              <dt className="text-muted-foreground">Model</dt>
              <dd className="mt-1 break-words">{config.model}</dd>
            </div>
          )}
        </dl>
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          A saved key does not confirm model access. Status refresh checks configuration only; it
          does not generate a reply.
        </p>
        <Button variant="outline" onClick={refresh} disabled={busy} className="mt-4">
          <RefreshCw className={busy ? "animate-spin" : ""} /> Refresh status
        </Button>
        {error && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {error}
          </p>
        )}
        <section className="mt-6 border-t border-border pt-5">
          <h2 className="font-serif text-xl">Resolve a connection issue</h2>
          <ul className="mt-4 space-y-4 text-sm leading-relaxed">
            <li>
              <strong>Missing key:</strong> The Encore owner can save NVIDIA_API_KEY in Project
              Settings → Secrets.
            </li>
            <li>
              <strong>Authentication failed (401/403):</strong> Generate a valid API key at
              build.nvidia.com and replace NVIDIA_API_KEY using the secure Secrets form. Check the
              NVIDIA account’s model access. Never paste the key into chat.
            </li>
            <li>
              <strong>Model unavailable (404/410):</strong> Ask the Encore owner to check whether
              the configured model is available to the NVIDIA account.
            </li>
            <li>
              <strong>Rate limits or timeouts:</strong> Wait before submitting a new request, or
              shorten the brief.
            </li>
            <li>
              <strong>After updating a key:</strong> Test a new draft in the preview. Publish the
              app to apply the updated connection to the live site.
            </li>
          </ul>
        </section>
        <p className="mt-6 border-t border-border pt-4 text-xs text-muted-foreground">
          Secrets stay on the server. This panel never displays key values or key fragments.
        </p>
      </SheetContent>
    </Sheet>
  );
}
