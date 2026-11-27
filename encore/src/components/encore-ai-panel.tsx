import { useState } from "react";
import { Feather, Copy, Check, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  aiTasks,
  defaultTask,
  type AiInput,
  type AiResult,
  type AiRole,
  type AiTask,
} from "@/lib/encore-ai";
import { Link } from "@tanstack/react-router";

export type AiDraft = {
  task: AiTask;
  prompt: string;
  text: string;
  matches?: { slug: string; name: string }[];
};
export function EncoreAiPanel({
  open,
  onOpenChange,
  role,
  onRoleChange,
  drafts,
  generate,
  busy,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  role: AiRole;
  onRoleChange: (role: AiRole) => void;
  drafts: AiDraft[];
  generate: (input: AiInput) => Promise<AiResult>;
  busy: boolean;
}) {
  const [taskOverride, setTask] = useState<AiTask | null>(null);
  const [inputs, setInputs] = useState<Partial<Record<AiTask, string>>>({});
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const task =
    taskOverride && aiTasks[taskOverride].role === role ? taskOverride : defaultTask(role);
  const prompt = inputs[task] || "";
  const latest = drafts.at(-1);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const result = await generate({ task, prompt });
    if (!result.ok) setError(result.error);
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="encore-theme flex w-full flex-col overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2 font-serif text-2xl">
            <Feather className="size-5" /> Encore Concierge
          </SheetTitle>
          <SheetDescription>NVIDIA · New Orleans</SheetDescription>
        </SheetHeader>
        <div
          className="mt-5 flex gap-1 border-b border-border pb-3"
          role="group"
          aria-label="Assistant view"
        >
          {(["client", "artist", "ops"] as const).map((value) => (
            <Button
              key={value}
              variant={role === value ? "default" : "ghost"}
              onClick={() => {
                onRoleChange(value);
                setError("");
              }}
              aria-pressed={role === value}
              className="flex-1 capitalize"
            >
              {value}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="AI task">
          {(Object.keys(aiTasks) as AiTask[])
            .filter((key) => aiTasks[key].role === role)
            .map((key) => (
              <Button
                key={key}
                size="sm"
                variant={task === key ? "secondary" : "outline"}
                aria-pressed={task === key}
                onClick={() => {
                  setTask(key);
                  setError("");
                }}
              >
                {aiTasks[key].label}
              </Button>
            ))}
        </div>
        <form onSubmit={submit} className="space-y-3">
          <label htmlFor="encore-ai-brief" className="block text-sm font-medium">
            {aiTasks[task].label}
          </label>
          <textarea
            id="encore-ai-brief"
            required
            maxLength={16000}
            value={prompt}
            onChange={(event) => setInputs((old) => ({ ...old, [task]: event.target.value }))}
            placeholder={aiTasks[task].placeholder}
            className="min-h-40 w-full resize-y rounded-md border border-input bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <Button type="submit" disabled={busy || !prompt.trim()} className="w-full">
            {busy ? <LoaderCircle className="animate-spin" /> : <Feather />}{" "}
            {busy ? "Preparing draft…" : "Generate draft"}
          </Button>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {error.startsWith("Sign in") && (
            <Button asChild variant="outline">
              <Link to="/auth" search={{ returnTo: undefined }}>
                Sign in
              </Link>
            </Button>
          )}
        </form>
        {latest && (
          <section aria-label="Latest AI draft" className="mt-3 border-t border-border pt-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-serif text-lg">{aiTasks[latest.task].label}</h2>
              <Button
                variant="ghost"
                size="icon"
                title="Copy draft"
                aria-label="Copy draft"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(latest.text);
                    setCopied(true);
                  } catch {
                    setError("Copy is unavailable. Select the draft text to copy it.");
                  }
                }}
              >
                {copied ? <Check /> : <Copy />}
              </Button>
            </div>
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{latest.text}</p>
            {latest.matches && latest.matches.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {latest.matches.map((a) => (
                  <Button key={a.slug} asChild variant="outline">
                    <Link to="/app/artists/$slug" params={{ slug: a.slug }}>
                      {a.name}
                    </Link>
                  </Button>
                ))}
              </div>
            )}
            <p className="mt-4 text-xs text-muted-foreground">
              Draft only · review before use
              {latest.task === "attorney" || latest.task === "contract"
                ? " · attorney review required"
                : ""}
            </p>
          </section>
        )}
        {drafts.length > 1 && (
          <details className="border-t border-border pt-4">
            <summary className="cursor-pointer text-sm">
              Earlier drafts ({drafts.length - 1})
            </summary>
            {drafts.slice(0, -1).map((draft, index) => (
              <article key={index} className="border-b border-border py-4">
                <h3 className="mb-2 text-sm font-medium">{aiTasks[draft.task].label}</h3>
                <p className="whitespace-pre-wrap break-words text-sm">{draft.text}</p>
              </article>
            ))}
          </details>
        )}
      </SheetContent>
    </Sheet>
  );
}
