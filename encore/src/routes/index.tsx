import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Feather, ClipboardList, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EncoreAiPanel, type AiDraft } from "@/components/encore-ai-panel";
import {
  aiInputSchema,
  roleForDesign,
  type AiInput,
  type AiResult,
  type AiRole,
} from "@/lib/encore-ai";
import { generateEncoreDraft } from "@/lib/encore-ai.functions";
import { EventPlanningPanel } from "@/components/event-planning-panel";
import { NvidiaStatusPanel } from "@/components/nvidia-status-panel";
import type { NvidiaState } from "@/lib/encore-ai";
import { supabase } from "@/integrations/supabase/client";

const FILES = [
  "Encore Mobile",
  "Encore Mobile - Modernist",
  "Encore Web",
  "Encore Landing",
  "Encore Ops Console",
  "Encore Partner Console",
  "Encore Artist Portal",
  "Encore Artist Onboarding",
  "Encore iPad Planner",
  "Encore Guest Page",
  "Encore Live Activity",
  "Encore Messages Kit",
  "Encore App Store Kit",
  "Encore UI Elements",
  "Encore Investor Deck",
  "Encore Walkthrough Video",
];

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Encore — Book live entertainment for your night" },
      {
        name: "description",
        content:
          "Encore mobile marketplace: discover, book and run live acts, artists and event services.",
      },
      { property: "og:title", content: "Encore — Live entertainment marketplace" },
      {
        property: "og:description",
        content: "Discover, book and run live acts, artists and event services with Encore.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const canvasRef = useRef<HTMLIFrameElement>(null);
  const [file, setFile] = useState(FILES[0] ?? "Encore Mobile");
  // Tracks the design shown after in-frame links, without reloading the frame.
  const [current, setCurrent] = useState(FILES[0] ?? "Encore Mobile");
  const [nonce, setNonce] = useState(0);
  const [aiOpen, setAiOpen] = useState(false);
  const [planningOpen, setPlanningOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [nvidiaState, setNvidiaState] = useState<NvidiaState | null>(null);
  const [role, setRole] = useState<AiRole>("client");
  const [drafts, setDrafts] = useState<AiDraft[]>([]);
  const [busyCount, setBusyCount] = useState(0);
  const call = useServerFn(generateEncoreDraft);
  const generate = useCallback(
    async (input: AiInput): Promise<AiResult> => {
      const parsed = aiInputSchema.safeParse(input);
      if (!parsed.success)
        return { ok: false, error: "Please enter a brief within the allowed length." };
      setBusyCount((n) => n + 1);
      try {
        const session = await supabase.auth.getSession();
        if (!session.data.session)
          return { ok: false, error: "Sign in to Encore to create an AI draft." };
        const result = await call({ data: parsed.data });
        setNvidiaState(result.ok ? "ready" : result.status || "error");
        if (result.ok)
          setDrafts((old) => [
            ...old,
            { task: input.task, prompt: input.prompt, text: result.text },
          ]);
        return result;
      } catch {
        setNvidiaState("error");
        return { ok: false, error: "Encore AI could not respond. Please try again later." };
      } finally {
        setBusyCount((n) => n - 1);
      }
    },
    [call],
  );
  // An archived frame can finish loading before React hydrates its onLoad listener.
  // Also attach after hydration and refresh the bridge whenever its callback changes.
  useEffect(() => {
    const frame = canvasRef.current?.contentWindow;
    if (!frame) return;
    try {
      (frame as Window & { EncoreAI?: { generate: typeof generate } }).EncoreAI = { generate };
    } catch {
      /* Same-origin archived canvases only. */
    }
  }, [generate, file, nonce]);
  const pick = (f: string) => {
    setFile(f);
    setNonce((n) => n + 1);
    setCurrent(f);
    setRole(roleForDesign(f));
  };
  return (
    <div className="encore-theme flex h-dvh flex-col bg-foreground">
      <div className="flex shrink-0 items-center justify-between gap-3 bg-background px-3 py-2 text-foreground">
        <span className="font-serif text-lg">Encore</span>
        <div className="flex flex-wrap justify-end gap-2">
          <Button asChild size="sm" variant="outline">
            <Link to="/app">Open the live app</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/founding-artists">Founding Artists</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/app/events">Events & bundles</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/app/profit">Plans & partners</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/app/connections">Connections</Link>
          </Button>
          <Button size="sm" variant="outline" onClick={() => setPlanningOpen(true)}>
            <ClipboardList /> Event checklist
          </Button>
          <Button
            size="sm"
            variant="ghost"
            title="NVIDIA connection status"
            aria-label="NVIDIA connection status"
            onClick={() => setStatusOpen(true)}
          >
            <ShieldCheck />
          </Button>
          <Button size="sm" onClick={() => setAiOpen(true)}>
            <Feather /> AI assistant
          </Button>
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto border-b border-border/20 px-2 py-1.5">
        {FILES.map((f) => (
          <Button
            variant="ghost"
            size="sm"
            key={f}
            onClick={() => pick(f)}
            aria-pressed={f === current}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
              f === current
                ? "bg-background text-foreground"
                : "text-background/70 hover:text-background"
            }`}
          >
            {f.replace("Encore ", "")}
          </Button>
        ))}
      </nav>
      <iframe
        ref={canvasRef}
        key={`${file}-${nonce}`}
        title={file}
        src={`/encore/${encodeURIComponent(file)}.dc.html`}
        className="min-h-0 w-full flex-1 border-0"
        allow="autoplay; fullscreen; geolocation"
        onLoad={(e) => {
          try {
            const frame = e.currentTarget.contentWindow;
            if (frame)
              (frame as Window & { EncoreAI?: { generate: typeof generate } }).EncoreAI = {
                generate,
              };
            const path = decodeURIComponent(e.currentTarget.contentWindow?.location.pathname ?? "");
            const name = path.split("/").pop()?.replace(".dc.html", "");
            if (name && FILES.includes(name)) {
              setCurrent(name);
              setRole(roleForDesign(name));
            }
          } catch {
            /* cross-origin: ignore */
          }
        }}
      />
      <EncoreAiPanel
        open={aiOpen}
        onOpenChange={setAiOpen}
        role={role}
        onRoleChange={setRole}
        drafts={drafts}
        generate={generate}
        busy={busyCount > 0}
      />
      <EventPlanningPanel open={planningOpen} onOpenChange={setPlanningOpen} />
      <NvidiaStatusPanel open={statusOpen} onOpenChange={setStatusOpen} latest={nvidiaState} />
    </div>
  );
}
