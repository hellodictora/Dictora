import { useServerFn } from "@tanstack/react-start";
import { getPrivateFile } from "@/lib/app/phase-three.functions";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePhaseThree, usePhaseAction } from "./phase-three-hooks";
import { useMarket } from "./market-hooks";
import { useAppRole } from "./shell";
import { supabase } from "@/integrations/supabase/client";
import { Empty } from "./states";
export function DisputeWorkspace() {
  const { data } = usePhaseThree();
  const { data: market } = useMarket();
  const { role } = useAppRole();
  const action = usePhaseAction();
  const openFile = useServerFn(getPrivateFile);
  const [error, setError] = useState("");
  return (
    <>
      <h1 className="font-serif text-4xl">Disputes & resolutions</h1>
      {role !== "ops" && (
        <form
          className="mt-7 max-w-xl space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            action.mutate({
              action: "dispute",
              payload: {
                bookingId: f.get("booking"),
                reason: String(f.get("reason")),
                refundRequested: f.get("refund") ? Number(f.get("refund")) : null,
              },
            });
          }}
        >
          <label className="block text-sm">
            Booking
            <select
              name="booking"
              aria-label="Dispute booking"
              required
              className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3"
            >
              <option value="">Choose a booking</option>
              {market.bookings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.event_type} · {b.artists?.stage_name}
                </option>
              ))}
            </select>
          </label>
          <textarea
            name="reason"
            aria-label="Dispute reason"
            required
            minLength={10}
            maxLength={4000}
            placeholder="Describe what happened"
            className="min-h-24 w-full rounded-md border border-input bg-background p-3"
          />
          <Input
            name="refund"
            aria-label="Requested refund amount"
            type="number"
            min={0}
            max={1000000}
            placeholder="Requested refund, optional"
          />
          <Button disabled={action.isPending}>Open dispute</Button>
          <p className="text-xs text-muted-foreground">
            Refunds are recorded for review. Money movement comes in Phase 4.
          </p>
        </form>
      )}
      {data.disputes.length ? (
        data.disputes.map((d) => (
          <article key={d.id} className="mt-7 border-t border-border pt-5">
            <h2 className="font-serif text-2xl">{d.status}</h2>
            <p className="mt-3">{d.reason}</p>
            <p className="mt-3 text-sm">{d.resolution}</p>
            <p className="mt-2 text-xs text-muted-foreground">Refund: Phase 4 pending</p>
            <label className="mt-4 block text-sm">
              Add evidence
              <input
                aria-label="Upload dispute evidence"
                type="file"
                accept="image/*,application/pdf"
                className="mt-2 block w-full text-sm"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setError("");
                  try {
                    if (file.size > 10 * 1024 * 1024)
                      throw new Error("Choose a file smaller than 10 MB.");
                    const path = `${data.userId}/evidence-${crypto.randomUUID()}.${file.name.split(".").pop()}`;
                    const r = await supabase.storage
                      .from("encore-private-documents")
                      .upload(path, file);
                    if (r.error) throw new Error("Evidence could not upload.");
                    try {
                      await action.mutateAsync({
                        action: "evidence",
                        payload: { id: d.id, path, notes: file.name },
                      });
                    } catch (e) {
                      await supabase.storage.from("encore-private-documents").remove([path]);
                      throw e;
                    }
                  } catch (err) {
                    setError(err instanceof Error ? err.message : "Evidence unavailable");
                  }
                }}
              />
            </label>
            {data.evidence
              .filter((v) => v.dispute_id === d.id)
              .map((v) => (
                <Button
                  key={v.id}
                  variant="outline"
                  className="mt-2"
                  onClick={async () => {
                    try {
                      const url = await openFile({ data: { path: v.path } });
                      window.open(url, "_blank", "noopener,noreferrer");
                    } catch (e) {
                      setError(e instanceof Error ? e.message : "Evidence unavailable");
                    }
                  }}
                >
                  Inspect evidence: {v.notes}
                </Button>
              ))}
            {role === "ops" && (
              <form
                className="mt-5 flex flex-wrap gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  action.mutate({
                    action: "dispute_resolve",
                    payload: {
                      id: d.id,
                      status: f.get("status"),
                      resolution: String(f.get("resolution")),
                    },
                  });
                }}
              >
                <select
                  name="status"
                  aria-label="Dispute status"
                  className="h-11 rounded-md border border-input bg-background px-3"
                >
                  <option value="investigating">Investigating</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
                <Input
                  name="resolution"
                  aria-label="Dispute resolution"
                  required
                  minLength={10}
                  placeholder="Resolution notes"
                  className="min-w-40 flex-1"
                />
                <Button disabled={action.isPending}>Save resolution</Button>
              </form>
            )}
          </article>
        ))
      ) : (
        <Empty
          title="No open disputes"
          detail="Booking disputes and their resolutions will appear here."
        />
      )}
      {(action.error || error) && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {action.error?.message || error}
        </p>
      )}
    </>
  );
}
