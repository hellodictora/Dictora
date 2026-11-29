import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePhaseThree, usePhaseAction } from "./phase-three-hooks";
import { useAppRole } from "./shell";
import { draftAttorneyBrief } from "@/lib/app/phase-three.functions";
import { factsFromContractTerms, openedAgreementId } from "@/lib/app/agreement-review";
import { Empty } from "./states";
export function ContractWorkspace({ bookingId }: { bookingId?: string }) {
  const { data } = usePhaseThree();
  const { role } = useAppRole();
  const action = usePhaseAction();
  const draft = useServerFn(draftAttorneyBrief);
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [openedId, setOpenedId] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setOpenedId(openedAgreementId());
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const contracts = data.contracts
    .filter((c) => !bookingId || c.booking_id === bookingId)
    .filter((c) => role !== "attorney" || c.attorney_id === data.userId);
  return (
    <section className="mt-6 border-t border-border pt-6" aria-label="Contracts">
      {!bookingId && <h1 className="font-serif text-4xl">Assigned contract reviews</h1>}
      {contracts.length ? (
        contracts.map((c) => {
          const version = data.versions.find(
            (v) => v.contract_id === c.id && v.version === c.current_version,
          );
          const signatures = data.signatures.filter(
            (s) => s.contract_id === c.id && s.version === c.current_version,
          );
          const own = signatures.some((s) => s.user_id === data.userId);
          const older = data.versions.find(
            (v) => v.contract_id === c.id && v.id === openedId && v.version !== c.current_version,
          );
          const facts = factsFromContractTerms(version?.terms);
          return (
            <article key={c.id} className="py-5">
              <h2 className="font-serif text-2xl">Contract · version {c.current_version}</h2>
              {older && signatures.length < 2 ? (
                <p role="status" className="mt-3 break-words text-sm font-medium">
                  You opened an earlier agreement. This is the version awaiting approval.
                </p>
              ) : null}
              <dl className="mt-4 grid gap-3">
                {facts.map((fact) => (
                  <div key={fact.label} className="min-w-0">
                    <dt className="text-sm text-muted-foreground">{fact.label}</dt>
                    <dd className="break-words text-sm">{fact.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-2 text-sm">
                {c.review_status === "approved"
                  ? signatures.length === 2
                    ? "Signed"
                    : "Ready to sign"
                  : c.review_status.replaceAll("_", " ")}{" "}
                · {signatures.length}/2 signatures
              </p>
              {!c.terms_ready && (
                <p className="mt-3 text-sm text-muted-foreground">
                  Pricing and legal terms pending ops confirmation. Signing is unavailable.
                </p>
              )}
              <details className="mt-4">
                <summary className="cursor-pointer text-sm">Read contract terms</summary>
                <pre className="mt-4 max-h-96 overflow-auto whitespace-pre-wrap break-words border-l-2 border-secondary pl-4 font-sans text-sm">
                  {version?.body || "Contract version unavailable"}
                </pre>
              </details>
              <details className="mt-3">
                <summary className="cursor-pointer text-sm">Version history</summary>
                {data.versions
                  .filter((v) => v.contract_id === c.id)
                  .map((v) => (
                    <details key={v.id} className="mt-3">
                      <summary className="cursor-pointer text-xs">
                        Version {v.version} · {new Date(v.created_at).toLocaleDateString()}
                      </summary>
                      <a className="mt-1 inline-block text-xs underline" href={`#agreement=${v.id}`}>
                        Open this version
                      </a>
                      <pre className="whitespace-pre-wrap break-words font-sans text-xs">
                        {v.body}
                      </pre>
                    </details>
                  ))}
              </details>
              {c.review_notes && <p className="mt-3 text-sm">Counsel notes: {c.review_notes}</p>}
              {(role === "attorney" || role === "ops") && (
                <>
                  <Button
                    className="mt-4"
                    variant="outline"
                    disabled={busy === c.id}
                    onClick={async () => {
                      setBusy(c.id);
                      setError("");
                      try {
                        await draft({ data: { id: c.id } });
                        await qc.invalidateQueries({ queryKey: ["encore"] });
                      } catch (e) {
                        setError(e instanceof Error ? e.message : "Brief unavailable");
                      } finally {
                        setBusy(null);
                      }
                    }}
                  >
                    {busy === c.id ? "Preparing draft…" : "Prepare NVIDIA attorney brief"}
                  </Button>
                  {c.attorney_brief && (
                    <details className="mt-4" open>
                      <summary className="cursor-pointer text-sm">
                        AI draft · attorney review required
                      </summary>
                      <p className="mt-3 whitespace-pre-wrap text-sm">{c.attorney_brief}</p>
                    </details>
                  )}
                  {c.brief_error && (
                    <p role="alert" className="mt-3 text-sm text-destructive">
                      {c.brief_error}
                    </p>
                  )}
                </>
              )}
              {role === "attorney" && c.attorney_id === data.userId && (
                <form
                  className="mt-5 space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    action.mutate({
                      action: "review_contract",
                      payload: {
                        id: c.id,
                        version: c.current_version,
                        decision: f.get("decision"),
                        notes: String(f.get("notes")),
                        body: String(f.get("body")),
                      },
                    });
                  }}
                >
                  <p className="text-sm">Attorney review for version {c.current_version}.</p>
                  <label className="block text-sm">
                    Review decision
                    <select
                      aria-label="Contract review decision"
                      name="decision"
                      className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3"
                    >
                      <option value="approved">Approve</option>
                      <option value="changes_requested">Request changes</option>
                      <option value="redline">Submit redline version</option>
                    </select>
                  </label>
                  <Input
                    name="notes"
                    aria-label="Attorney review notes"
                    placeholder="Review notes"
                  />
                  <textarea
                    aria-label="Redline contract text"
                    name="body"
                    defaultValue={version?.body}
                    className="min-h-32 w-full rounded-md border border-input bg-background p-3"
                  />
                  <Button disabled={action.isPending}>Save review</Button>
                </form>
              )}
              {(role === "client" || role === "artist") &&
                c.review_status === "approved" &&
                c.terms_ready &&
                !own && (
                  <form
                    className="mt-5 space-y-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      action.mutate({
                        action: "sign",
                        payload: {
                          id: c.id,
                          version: c.current_version,
                          typedName: String(f.get("typedName")),
                          consent: f.get("consent") === "on",
                        },
                      });
                    }}
                  >
                    <label className="block text-sm">
                      Full legal name
                      <Input
                        name="typedName"
                        aria-label="Signature full legal name"
                        required
                        minLength={2}
                        maxLength={100}
                      />
                    </label>
                    <label className="flex items-start gap-2 text-sm">
                      <input name="consent" type="checkbox" required className="mt-1" />I have read
                      this contract and consent to signing this version electronically.
                    </label>
                    <Button disabled={action.isPending}>Sign contract</Button>
                  </form>
                )}
              {own && (
                <p className="mt-4 text-sm">
                  Your signature is recorded for version {c.current_version}.
                </p>
              )}
              {signatures.map((s) => (
                <p key={s.id} className="mt-2 text-xs text-muted-foreground">
                  {s.typed_name} · {new Date(s.signed_at).toLocaleString()}
                </p>
              ))}
            </article>
          );
        })
      ) : !bookingId ? (
        <Empty
          title="No assigned contracts"
          detail="Ops-assigned contract reviews will appear here."
        />
      ) : (
        <p className="text-sm text-muted-foreground">Contract begins when the quote is accepted.</p>
      )}
      {(action.error || error) && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {action.error?.message || error}
        </p>
      )}
    </section>
  );
}
