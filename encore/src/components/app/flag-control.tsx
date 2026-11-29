import { useState } from "react";
import { Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLocale } from "@/lib/app/locale";
import { usePhaseAction } from "./phase-three-hooks";
import { usePublicBrowse } from "./browse-context";
import { SignInAction } from "./sign-in-action";
export function FlagControl({
  kind,
  targetId,
  label = "Report content",
}: {
  kind: "review" | "media" | "message";
  targetId: string;
  compact?: boolean;
  label?: string;
}) {
  const publicView = usePublicBrowse();
  const { t } = useLocale();
  const named = label !== "Report content";
  return publicView ? (
    <SignInAction label="Sign in to report content" icon={named ? undefined : <Flag />} block={named} />
  ) : (
    <PrivateFlag kind={kind} targetId={targetId} label={t(label)} iconOnly={!named} />
  );
}
function PrivateFlag({
  kind,
  targetId,
  label,
  iconOnly,
}: {
  kind: "review" | "media" | "message";
  targetId: string;
  label: string;
  iconOnly: boolean;
}) {
  const [open, setOpen] = useState(false);
  const action = usePhaseAction();
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size={iconOnly ? "icon" : "default"}
        className={iconOnly ? undefined : "h-auto w-full justify-start whitespace-normal"}
        aria-label={label}
        title={label}
        onClick={() => setOpen((v) => !v)}
      >
        {iconOnly ? <Flag /> : label}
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
