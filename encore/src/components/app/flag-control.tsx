import { useState } from "react";
import { Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePhaseAction } from "./phase-three-hooks";
import { usePublicBrowse } from "./browse-context";
import { SignInAction } from "./sign-in-action";
export function FlagControl({
  kind,
  targetId,
  compact = false,
}: {
  kind: "review" | "media" | "message";
  targetId: string;
  compact?: boolean;
}) {
  const publicView = usePublicBrowse();
  return publicView ? (
    <SignInAction label="Sign in to report content" icon={compact ? <Flag /> : undefined} />
  ) : (
    <PrivateFlag kind={kind} targetId={targetId} />
  );
}
function PrivateFlag({
  kind,
  targetId,
}: {
  kind: "review" | "media" | "message";
  targetId: string;
}) {
  const [open, setOpen] = useState(false);
  const action = usePhaseAction();
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Report content"
        title="Report content"
        onClick={() => setOpen((v) => !v)}
      >
        <Flag />
      </Button>
      {open && (
        <form
          className="my-3 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            action.mutate(
              { action: "flag", payload: { kind, targetId, reason: String(f.get("reason")) } },
              { onSuccess: () => setOpen(false) },
            );
          }}
        >
          <Input
            name="reason"
            aria-label="Content report reason"
            required
            minLength={5}
            maxLength={4000}
            placeholder="Report reason"
          />
          <Button disabled={action.isPending}>Send report</Button>
          {action.error && (
            <p role="alert" className="text-sm text-destructive">
              {action.error.message}
            </p>
          )}
        </form>
      )}
    </>
  );
}
