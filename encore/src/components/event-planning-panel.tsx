import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ClipboardList, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { generateEventChecklist } from "@/lib/event-planning.functions";
import type { PlanningChecklist, PlanningInput } from "@/lib/event-planning";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "@tanstack/react-router";

export function EventPlanningPanel({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [input, setInput] = useState<PlanningInput>({
    eventType: "",
    date: "",
    venue: "",
    preferences: "",
  });
  const [checklist, setChecklist] = useState<PlanningChecklist | null>(null);
  const [completed, setCompleted] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const call = useServerFn(generateEventChecklist);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const session = await supabase.auth.getSession();
      if (!session.data.session) {
        setError("Sign in to Encore to create a checklist.");
        return;
      }
      const result = await call({ data: input });
      if (result.ok) {
        setChecklist(result.checklist);
        setCompleted([]);
      } else setError(result.error);
    } catch {
      setError("Your checklist could not be completed. Please try again later.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="encore-theme w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2 font-serif text-2xl">
            <ClipboardList className="size-5" /> Event checklist
          </SheetTitle>
          <SheetDescription>Personalized planning · Lovable AI</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="event-type" className="mb-2 block text-sm font-medium">
              Event type
            </label>
            <Input
              id="event-type"
              required
              maxLength={120}
              placeholder="Wedding, birthday, company gathering…"
              value={input.eventType}
              onChange={(e) => setInput((old) => ({ ...old, eventType: e.target.value }))}
            />
          </div>
          <div>
            <label htmlFor="event-date" className="mb-2 block text-sm font-medium">
              Date
            </label>
            <Input
              id="event-date"
              required
              type="date"
              value={input.date}
              onChange={(e) => setInput((old) => ({ ...old, date: e.target.value }))}
            />
          </div>
          <div>
            <label htmlFor="event-venue" className="mb-2 block text-sm font-medium">
              Venue
            </label>
            <Input
              id="event-venue"
              required
              maxLength={300}
              placeholder="Venue name or location"
              value={input.venue}
              onChange={(e) => setInput((old) => ({ ...old, venue: e.target.value }))}
            />
          </div>
          <div>
            <label htmlFor="event-preferences" className="mb-2 block text-sm font-medium">
              Preferences
            </label>
            <Textarea
              id="event-preferences"
              required
              maxLength={4000}
              className="min-h-28"
              placeholder="Guest count, budget, artists, atmosphere, accessibility…"
              value={input.preferences}
              onChange={(e) => setInput((old) => ({ ...old, preferences: e.target.value }))}
            />
          </div>
          <Button disabled={busy} type="submit" className="w-full">
            {busy ? <LoaderCircle className="animate-spin" /> : <ClipboardList />}
            {busy ? "Preparing checklist…" : "Create checklist"}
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
        {checklist && (
          <section aria-label="Planning checklist" className="mt-6 border-t border-border pt-5">
            <h2 className="font-serif text-xl">{checklist.title}</h2>
            <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
              {completed.length} of {checklist.items.length} complete · draft only
            </p>
            <ul className="mt-3 divide-y divide-border">
              {checklist.items.map((item, index) => (
                <li key={index} className="flex gap-3 py-4">
                  <Checkbox
                    id={`checklist-${index}`}
                    className="mt-1"
                    checked={completed.includes(index)}
                    onCheckedChange={(checked) =>
                      setCompleted((old) =>
                        checked
                          ? [...old.filter((n) => n !== index), index]
                          : old.filter((n) => n !== index),
                      )
                    }
                  />
                  <div className="min-w-0">
                    <label
                      htmlFor={`checklist-${index}`}
                      className={`cursor-pointer text-sm font-medium ${completed.includes(index) ? "text-muted-foreground line-through" : ""}`}
                    >
                      {item.task}
                    </label>
                    <p className="mt-1 text-xs font-medium text-muted-foreground">{item.timing}</p>
                    <p className="mt-2 break-words text-sm leading-relaxed">{item.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
            {checklist.questions.length > 0 && (
              <div className="border-t border-border pt-4">
                <h3 className="font-serif text-lg">Open questions</h3>
                <ul className="mt-2 list-disc space-y-2 pl-5 text-sm">
                  {checklist.questions.map((question, i) => (
                    <li key={i}>{question}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}
      </SheetContent>
    </Sheet>
  );
}
