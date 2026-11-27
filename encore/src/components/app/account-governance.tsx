import { useState } from "react";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { operationsQuery } from "@/lib/app/operations.queries";
import { governanceAction } from "@/lib/app/operations.functions";
const field = "w-full rounded-md border border-input bg-background p-3 text-sm";
export function AccountGovernance({ userId }: { userId: string }) {
  const { data } = useSuspenseQuery(operationsQuery(userId));
  const call = useServerFn(governanceAction),
    cache = useQueryClient();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function run(input: Parameters<typeof call>[0]["data"]) {
    setBusy(true);
    setError("");
    try {
      await call({ data: input });
      await cache.invalidateQueries({ queryKey: ["encore", userId, "operations-cases"] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Review unavailable.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="my-6 border-t border-border pt-6">
      <h2 className="font-serif text-2xl">Account reviews & appeals</h2>
      <p className="my-3 text-sm text-muted-foreground">
        Only reviewed evidence contributes to scores. Pending owner weights, sample limits and
        sanctions remain inactive.
      </p>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {data.scores.map((s) => (
          <div key={s.user_id} className="border-b border-border py-3">
            <p>{s.user_id === userId ? "Your account" : s.user_id.slice(0, 8)}</p>
            <p>
              Risk: {s.risk ?? "pending"} · Reliability: {s.reliability ?? "pending"} · Reviewed
              samples: {s.sample_count}
            </p>
          </div>
        ))}
      </div>
      {data.reviews
        .filter((r) => r.user_id === userId)
        .map((r) => (
          <form
            key={r.id}
            className="my-4 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void run({
                action: "appeal",
                data: {
                  reviewId: r.id,
                  reason: String(new FormData(e.currentTarget).get("reason")),
                },
              });
            }}
          >
            <p>
              {r.category} · {r.reason}
            </p>
            <textarea
              name="reason"
              aria-label="Appeal reason"
              required
              minLength={5}
              maxLength={2000}
              className={field}
            />
            <Button disabled={busy}>Submit appeal</Button>
          </form>
        ))}
      {data.appeals.map((a) => (
        <div key={a.id} className="my-4 border-b border-border pb-4">
          <p>
            Appeal · {a.state} · {a.reason}
          </p>
          <p>{a.decision_note}</p>
          {data.isOps && a.state === "open" && (
            <form
              className="mt-3 grid gap-3 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void run({
                  action: "decide_appeal",
                  data: {
                    appealId: a.id,
                    decision: f.get("decision") === "corrected" ? "corrected" : "upheld",
                    reason: String(f.get("reason")),
                    ...(f.get("adjustment") ? { adjustment: Number(f.get("adjustment")) } : {}),
                  },
                });
              }}
            >
              <select name="decision" aria-label="Appeal decision" className={field}>
                <option value="upheld">Uphold reviewed evidence</option>
                <option value="corrected">Correct reviewed adjustment</option>
              </select>
              <input
                name="adjustment"
                aria-label="Corrected adjustment"
                type="number"
                min={-100}
                max={100}
                className={field}
              />
              <textarea
                name="reason"
                aria-label="Appeal decision rationale"
                required
                minLength={5}
                maxLength={2000}
                className={field}
              />
              <Button disabled={busy}>Save audited appeal decision</Button>
            </form>
          )}
        </div>
      ))}
      {data.sanctions.map((s) => (
        <p key={s.id} className="my-2 text-sm">
          {s.action.replaceAll("_", " ")} · {s.reason}
        </p>
      ))}
      {data.isOps && (
        <form
          className="my-5 grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const decision = f.get("decision");
            void run({
              action: "sanction",
              data: {
                userId: String(f.get("userId")),
                caseId: String(f.get("caseId")),
                reason: String(f.get("reason")),
                decision:
                  decision === "restrict_new_messages"
                    ? "restrict_new_messages"
                    : decision === "release"
                      ? "release"
                      : "restrict_new_requests",
              },
            });
          }}
        >
          <label>
            Reviewed account
            <select name="userId" className={field}>
              {data.scores.map((s) => (
                <option key={s.user_id} value={s.user_id}>
                  {s.user_id}
                </option>
              ))}
            </select>
          </label>
          <label>
            Evidence case
            <select name="caseId" className={field}>
              {data.cases
                .filter((c) => c.booking_id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.subject}
                  </option>
                ))}
            </select>
          </label>
          <select name="decision" aria-label="Sanction decision" className={field}>
            <option value="restrict_new_requests">Restrict new requests</option>
            <option value="restrict_new_messages">Restrict new messages</option>
            <option value="release">Release restriction</option>
          </select>
          <textarea
            name="reason"
            aria-label="Sanction rationale"
            required
            minLength={5}
            maxLength={2000}
            className={field}
          />
          <Button disabled={busy}>Save reviewed sanction</Button>
        </form>
      )}
    </section>
  );
}
