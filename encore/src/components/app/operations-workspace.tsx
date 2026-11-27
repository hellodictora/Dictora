import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { accountQuery } from "@/lib/app/queries";
import { operationsQuery } from "@/lib/app/operations.queries";
import {
  operationsAction,
  draftSupportReply,
  caseEvidencePack,
  executeOperationsCase,
} from "@/lib/app/operations.functions";
import {
  caseKinds,
  caseLabels,
  policyKeys,
  supportClocks,
  activeReviews,
  configuredWeights,
  weightedSignal,
} from "@/lib/app/operations";
import { CursorList } from "./cursor-list";
import { EventDay } from "./event-day";
import { AccountGovernance } from "./account-governance";
import { governanceAction } from "@/lib/app/operations.functions";
import { useLocale } from "@/lib/app/locale";
const field = "w-full min-w-0 rounded-md border border-input bg-background p-3 text-sm";
export function OperationsWorkspace() {
  const { data: account } = useSuspenseQuery(accountQuery());
  const { data } = useSuspenseQuery({ ...operationsQuery(account.userId), refetchInterval: 30000 });
  const cache = useQueryClient();
  const execute = useServerFn(executeOperationsCase);
  const govern = useServerFn(governanceAction);
  const act = useServerFn(operationsAction),
    draft = useServerFn(draftSupportReply),
    pack = useServerFn(caseEvidencePack);
  const { locale } = useLocale();
  const es = locale === "es";
  const [view, setView] = useState("cases"),
    [kind, setKind] = useState<(typeof caseKinds)[number]>("support"),
    [bookingId, setBookingId] = useState(""),
    [subject, setSubject] = useState(""),
    [description, setDescription] = useState(""),
    [date, setDate] = useState(""),
    [venue, setVenue] = useState(""),
    [minutes, setMinutes] = useState(""),
    [amount, setAmount] = useState(""),
    [replacementArtistId, setReplacementArtistId] = useState(""),
    [search, setSearch] = useState(""),
    [note, setNote] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [draftText, setDraftText] = useState(""),
    [policyKey, setPolicyKey] = useState<(typeof policyKeys)[number]>("late_minutes"),
    [policyValue, setPolicyValue] = useState("");
  async function run(input: Parameters<typeof act>[0]["data"]) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await act({ data: input });
      await cache.invalidateQueries({ queryKey: ["encore", account.userId, "operations-cases"] });
      setNotice(es ? "Guardado." : "Saved.");
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  const policy =
    data.policy && typeof data.policy === "object" && !Array.isArray(data.policy)
      ? data.policy
      : {};
  const sla =
    typeof policy["sla_first_response_minutes"] === "number"
      ? policy["sla_first_response_minutes"]
      : null;
  const shown = data.cases.filter((c) =>
    `${c.subject} ${c.description} ${caseLabels[c.kind as (typeof caseKinds)[number]]}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <div className="flex flex-wrap justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">
            Encore / {es ? "Eventos y asistencia" : "Event operations"}
          </p>
          <h1 className="mt-2 font-serif text-4xl">
            {es ? "Asistencia para tu evento" : "Event support"}
          </h1>
        </div>
        <Button asChild variant="outline">
          <Link to="/app/bookings">{es ? "Reservas" : "Bookings"}</Link>
        </Button>
      </div>
      <p className="my-5 text-sm text-muted-foreground">
        {es
          ? "En una emergencia inmediata, llama al 911. Las políticas y los pagos pendientes no garantizan reembolsos ni sustituciones."
          : "For an immediate emergency, call 911. Pending policies and payments do not guarantee refunds or replacements."}
      </p>
      <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Event support views">
        {[
          ["cases", es ? "Solicitudes" : "Cases & tickets"],
          ["board", es ? "Día del evento" : "Live board"],
          ["safety", es ? "Seguridad" : "Safety"],
          ...(data.isOps
            ? [
                ["policy", es ? "Políticas" : "Ops policies"],
                ["risk", es ? "Señales" : "Risk & reliability"],
              ]
            : []),
        ].map(([key, label]) => (
          <Button
            key={key}
            role="tab"
            aria-selected={view === key}
            variant={view === key ? "secondary" : "ghost"}
            onClick={() => {
              if (key) setView(key);
            }}
          >
            {label}
          </Button>
        ))}
      </div>
      {notice && (
        <p role="status" className="mb-4">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="mb-4 text-destructive">
          {error}
        </p>
      )}
      {view === "cases" && (
        <>
          <AccountGovernance userId={account.userId} />
          <form
            className="grid gap-4 border-b border-border pb-8 sm:grid-cols-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const proposal = {
                ...(date ? { date: new Date(date).toISOString() } : {}),
                ...(venue ? { venue } : {}),
                ...(minutes ? { minutes: Number(minutes) } : {}),
                ...(amount ? { amount: Number(amount) } : {}),
                ...(replacementArtistId ? { replacementArtistId } : {}),
              };
              const ok = await run({
                action: "open",
                data: { kind, subject, description, ...(bookingId ? { bookingId } : {}), proposal },
              });
              if (ok) {
                setSubject("");
                setDescription("");
              }
            }}
          >
            <label className="text-sm">
              {es ? "Tipo" : "Situation"}
              <select
                className={field}
                value={kind}
                onChange={(e) => {
                  const v = caseKinds.find((k) => k === e.target.value);
                  if (v) setKind(v);
                }}
              >
                {caseKinds.map((k) => (
                  <option value={k} key={k}>
                    {caseLabels[k]}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              {es ? "Reserva" : "Booking"}
              <select
                className={field}
                value={bookingId}
                onChange={(e) => setBookingId(e.target.value)}
                required={!["support", "safety"].includes(kind)}
              >
                <option value="">{es ? "Sin reserva" : "No booking"}</option>
                {data.bookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.event_type} · {b.artists?.stage_name} · {b.status}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm sm:col-span-2">
              {es ? "Asunto" : "Subject"}
              <input
                className={field}
                maxLength={160}
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </label>
            <label className="text-sm sm:col-span-2">
              {es ? "Detalles" : "Details"}
              <textarea
                className={field}
                maxLength={4000}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            {["reschedule", "venue_time"].includes(kind) && (
              <>
                <label className="text-sm">
                  {es ? "Fecha propuesta" : "Proposed date / time"}
                  <input
                    type="datetime-local"
                    className={field}
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </label>
                <label className="text-sm">
                  {es ? "Lugar propuesto" : "Proposed venue"}
                  <input
                    className={field}
                    maxLength={500}
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                  />
                </label>
              </>
            )}
            {kind === "overtime" && (
              <label className="text-sm">
                {es ? "Minutos adicionales" : "Additional minutes"}
                <input
                  className={field}
                  type="number"
                  min={1}
                  max={1440}
                  required
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                />
              </label>
            )}
            {kind === "no_show" && (
              <label className="text-sm">
                {es ? "Artista de sustitución" : "Replacement artist"}
                <select
                  className={field}
                  value={replacementArtistId}
                  onChange={(e) => setReplacementArtistId(e.target.value)}
                >
                  <option value="">{es ? "Seleccionar artista" : "Select artist"}</option>
                  {data.replacementArtists.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.stage_name} · {a.category}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {kind === "tip" && (
              <>
                <label className="text-sm">
                  {es ? "Propina USD" : "Tip USD"}
                  <input
                    className={field}
                    type="number"
                    min="0.01"
                    max="100000"
                    step="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </label>
                <p className="text-sm">
                  100%{" "}
                  {es ? "para el artista · sin comisión de Encore" : "to artist · zero Encore fee"}.{" "}
                  {es
                    ? "Los pagos se activarán cuando Stripe esté conectado."
                    : "Payments activate when Stripe is connected."}
                </p>
              </>
            )}
            <Button type="submit" disabled={busy}>
              {es ? "Abrir solicitud" : "Open case"}
            </Button>
          </form>
          <label className="mt-8 block text-sm">
            {es ? "Buscar solicitudes" : "Search tickets"}
            <input
              type="search"
              className={field}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          {!shown.length && (
            <p className="py-8 text-muted-foreground">
              {es ? "No hay solicitudes." : "No cases or tickets."}
            </p>
          )}
          <CursorList rows={shown} rowKey={(c) => `${c.created_at}/${c.id}`}>
            {(c) => (
              <article className="border-b border-border py-6">
                <div className="flex flex-wrap justify-between gap-3">
                  <h2 className="font-serif text-2xl">{c.subject}</h2>
                  <span className="text-sm">
                    {caseLabels[c.kind as (typeof caseKinds)[number]]} · {c.status}
                  </span>
                </div>
                <p className="my-3 whitespace-pre-wrap break-words">{c.description}</p>
                <p className="text-sm">
                  Severity: {c.severity} · Business-hour SLA:{" "}
                  {policy["sla_business_hours"] && policy["sla_severity_targets"]
                    ? "configured"
                    : "pending owner settings"}
                </p>
                {data.isOps && (
                  <label className="text-sm">
                    Severity
                    <select
                      className={field}
                      value={c.severity}
                      onChange={async (e) => {
                        const severity = e.target.value;
                        if (!["low", "normal", "high", "urgent"].includes(severity)) return;
                        try {
                          await govern({
                            data: {
                              action: "severity",
                              data: {
                                caseId: c.id,
                                severity: severity as "low" | "normal" | "high" | "urgent",
                              },
                            },
                          });
                          await cache.invalidateQueries({
                            queryKey: ["encore", account.userId, "operations-cases"],
                          });
                        } catch {
                          setError("Severity could not save.");
                        }
                      }}
                    >
                      <option>low</option>
                      <option>normal</option>
                      <option>high</option>
                      <option>urgent</option>
                    </select>
                  </label>
                )}
                <p className="text-xs text-muted-foreground">
                  {new Date(c.created_at).toLocaleString(es ? "es-US" : "en-US")} · SLA:{" "}
                  {
                    supportClocks(
                      c.created_at,
                      c.first_response_at,
                      c.resolved_at,
                      sla,
                      typeof policy["sla_resolution_minutes"] === "number"
                        ? policy["sla_resolution_minutes"]
                        : null,
                      Date.now(),
                    ).response.state
                  }{" "}
                  /{" "}
                  {
                    supportClocks(
                      c.created_at,
                      c.first_response_at,
                      c.resolved_at,
                      sla,
                      typeof policy["sla_resolution_minutes"] === "number"
                        ? policy["sla_resolution_minutes"]
                        : null,
                      Date.now(),
                    ).resolution.state
                  }{" "}
                  {c.escalated_at ? "· escalated" : ""} · {es ? "Responsable" : "Assigned"}:{" "}
                  {c.assigned_to ? "ops" : "pending"}
                </p>
                {Object.keys(c.proposal ?? {}).length > 0 && (
                  <pre className="my-3 whitespace-pre-wrap break-words text-sm">
                    {JSON.stringify(c.proposal, null, 2)}
                  </pre>
                )}
                {data.outcomes
                  .filter((o) => o.case_id === c.id)
                  .map((o) => (
                    <div key={o.id} className="my-4 border-l-2 border-secondary pl-4 text-sm">
                      <p>
                        {o.state.replaceAll("_", " ")} ·{" "}
                        {o.contract_version
                          ? `Contract version ${o.contract_version} · earlier signatures are historical only`
                          : "Reviewed outcome"}
                      </p>
                      <p>
                        Credit: {o.credit_amount ?? "pending"} · Refund:{" "}
                        {o.refund_amount ?? "pending"} · Overtime: {o.overtime_amount ?? "pending"}.
                        No money moved.
                      </p>
                      {o.replacement_booking_id && (
                        <Button asChild variant="outline" className="mt-3">
                          <Link to="/app/bookings">
                            Replacement request · new quote and contract required
                          </Link>
                        </Button>
                      )}
                    </div>
                  ))}
                {["reschedule", "venue_time", "overtime"].includes(c.kind) && (
                  <p className="my-3 text-sm text-muted-foreground">
                    {es
                      ? "El consentimiento se registra; la disponibilidad, las condiciones y el nuevo contrato requieren revisión antes de aplicar el cambio."
                      : "Consent is recorded; availability, terms and a refreshed contract require review before applying a change."}
                  </p>
                )}
                <ol className="my-4 space-y-2">
                  {data.events
                    .filter((e) => e.case_id === c.id)
                    .reverse()
                    .map((e) => (
                      <li key={e.id} className="text-sm">
                        <strong>{e.kind}</strong> · {e.note}
                      </li>
                    ))}
                </ol>
                <label className="text-sm">
                  {es ? "Respuesta / evidencia" : "Reply / evidence note"}
                  <textarea
                    className={field}
                    value={note}
                    maxLength={4000}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </label>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(
                    [
                      "reply",
                      "evidence",
                      ...(["reschedule", "venue_time", "overtime"].includes(c.kind)
                        ? ["approve", "decline"]
                        : []),
                      ...(data.isOps ? ["review", "resolve"] : []),
                    ] as const
                  ).map((action) => (
                    <Button
                      key={action}
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        run({
                          action: action as
                            "reply" | "evidence" | "approve" | "decline" | "review" | "resolve",
                          data: { caseId: c.id, note },
                        })
                      }
                    >
                      {action}
                    </Button>
                  ))}
                  {data.isOps && (
                    <Button
                      disabled={busy}
                      variant="outline"
                      onClick={() =>
                        run({
                          action: "assign",
                          data: {
                            caseId: c.id,
                            note: "Assigned to current operator",
                            assignee: account.userId,
                          },
                        })
                      }
                    >
                      Assign to me
                    </Button>
                  )}
                  {data.isOps && c.booking_id && (
                    <Button
                      disabled={busy}
                      variant="outline"
                      onClick={async () => {
                        setBusy(true);
                        setError("");
                        try {
                          await execute({ data: { caseId: c.id, note } });
                          await cache.invalidateQueries({
                            queryKey: ["encore", account.userId, "operations-cases"],
                          });
                          setNotice("Booking change applied.");
                        } catch (e) {
                          setError(e instanceof Error ? e.message : "Change pending.");
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      Apply reviewed change
                    </Button>
                  )}
                  {c.kind === "no_show" && (
                    <Button asChild variant="outline">
                      <Link to="/app/artists">Find replacement artist</Link>
                    </Button>
                  )}
                  {c.booking_id && (
                    <Button asChild variant="outline">
                      <Link to="/app/disputes">Dispute / private evidence</Link>
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    onClick={async () => {
                      try {
                        const result = await pack({ data: { caseId: c.id } });
                        const url = URL.createObjectURL(
                          new Blob([JSON.stringify(result, null, 2)], { type: "application/json" }),
                        );
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = "encore-evidence.json";
                        a.click();
                        URL.revokeObjectURL(url);
                      } catch {
                        setError("Evidence unavailable.");
                      }
                    }}
                  >
                    Evidence pack
                  </Button>
                  {data.isOps && (
                    <Button
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          const r = await draft({ data: { caseId: c.id } });
                          setDraftText(r.ok ? r.text : (r.error ?? "Draft unavailable."));
                        } catch {
                          setError("Draft unavailable.");
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      Draft reply
                    </Button>
                  )}
                </div>
              </article>
            )}
          </CursorList>
          {draftText && (
            <section className="my-6 border-t border-border py-5">
              <h2 className="font-serif text-xl">DRAFT · review before sending</h2>
              <p className="whitespace-pre-wrap break-words">{draftText}</p>
            </section>
          )}
        </>
      )}
      {view === "board" && (
        <>
          <h2 className="font-serif text-2xl">{es ? "Eventos activos" : "Active events"}</h2>
          <CursorList
            rows={data.bookings.filter((b) =>
              ["confirmed", "paid_deposit", "signed", "completed"].includes(b.status),
            )}
            rowKey={(b) => `${b.event_date ?? ""}/${b.id}`}
          >
            {(b) => (
              <section className="border-b border-border py-6">
                <h3 className="font-serif text-2xl">
                  {b.event_type} · {b.artists?.stage_name}
                </h3>
                <p className="my-3 text-sm">
                  {b.event_date ? new Date(b.event_date).toLocaleString() : "Date pending"} ·{" "}
                  {b.venue} · {b.status}
                </p>
                {b.status === "confirmed" && (
                  <EventDay
                    bookingId={b.id}
                    userId={account.userId}
                    isArtist={b.artists?.user_id === account.userId}
                    isClient={b.client_id === account.userId}
                    isOps={data.isOps}
                  />
                )}
              </section>
            )}
          </CursorList>
          {!data.bookings.some((b) => b.status === "confirmed") && (
            <p className="py-8">No confirmed events.</p>
          )}
        </>
      )}
      {view === "safety" && (
        <>
          <h2 className="font-serif text-2xl">
            {es ? "Seguridad y bloqueo" : "Safety & blocking"}
          </h2>
          <p className="my-4 text-sm">
            {es
              ? "Las reservas y obligaciones existentes se conservan. Si necesitas ayuda inmediata llama al 911."
              : "Existing bookings and obligations remain. For immediate help call 911."}
          </p>
          <CursorList rows={data.bookings} rowKey={(b) => b.id}>
            {(b) => {
              const counterpart = b.client_id === account.userId ? b.artists?.user_id : b.client_id;
              if (!counterpart || counterpart === account.userId) return null;
              const blocked = data.blocks.some((r) => r.blocked_id === counterpart);
              return (
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-4">
                  <span>
                    {b.event_type} · {b.artists?.stage_name}
                  </span>
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      run({ action: blocked ? "unblock" : "block", data: { userId: counterpart } })
                    }
                  >
                    {blocked ? "Unblock" : "Block counterpart"}
                  </Button>
                </div>
              );
            }}
          </CursorList>
        </>
      )}
      {view === "policy" && data.isOps && (
        <>
          <h2 className="font-serif text-2xl">Operations policy · owner approval pending</h2>
          <dl className="my-5 grid gap-3 sm:grid-cols-2">
            {policyKeys.map((k) => (
              <div key={k} className="border-b border-border py-2">
                <dt className="text-sm">{k.replaceAll("_", " ")}</dt>
                <dd className="text-sm text-muted-foreground">{String(policy[k] ?? "pending")}</dd>
              </div>
            ))}
          </dl>
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              void run({
                action: "policy",
                data: {
                  values: {
                    ...policy,
                    [policyKey]: policyValue
                      ? /^[0-9]+(\.[0-9]+)?$/.test(policyValue)
                        ? Number(policyValue)
                        : policyValue
                      : null,
                  } as Record<(typeof policyKeys)[number], string | number | null>,
                },
              });
            }}
          >
            <label className="text-sm">
              Setting
              <select
                className={field}
                value={policyKey}
                onChange={(e) => {
                  const k = policyKeys.find((k) => k === e.target.value);
                  if (k) setPolicyKey(k);
                }}
              >
                {policyKeys.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              Approved value (blank = pending)
              <input
                className={field}
                maxLength={2000}
                value={policyValue}
                onChange={(e) => setPolicyValue(e.target.value)}
              />
            </label>
            <Button disabled={busy}>Save policy</Button>
          </form>
        </>
      )}
      {view === "risk" && data.isOps && (
        <>
          <h2 className="font-serif text-2xl">Reviewed signals</h2>
          <p className="my-4 text-sm text-muted-foreground">
            Risk score: pending weights / thresholds. Reliability score: pending weights. Reports
            are allegations, not penalties. No automatic duplicate-account merge or sanctions.
          </p>
          <dl className="grid gap-4 sm:grid-cols-3">
            <div>
              <dt>No-show reports</dt>
              <dd>{data.cases.filter((c) => c.kind === "no_show").length}</dd>
            </div>
            <div>
              <dt>Cancellation reports</dt>
              <dd>
                {
                  data.cases.filter((c) => ["artist_cancel", "client_cancel"].includes(c.kind))
                    .length
                }
              </dd>
            </div>
            <div>
              <dt>Safety / damage reports</dt>
              <dd>{data.cases.filter((c) => ["safety", "damage"].includes(c.kind)).length}</dd>
            </div>
          </dl>
          <table className="my-6 w-full text-left text-sm">
            <caption className="text-left font-medium">
              Account signals · reports require reviewed evidence
            </caption>
            <thead>
              <tr>
                <th className="py-3">Account</th>
                <th>Risk</th>
                <th>Reliability</th>
              </tr>
            </thead>
            <tbody>
              {Array.from(
                new Set(
                  data.bookings.flatMap((b) =>
                    [b.client_id, b.artists?.user_id].filter((id): id is string => Boolean(id)),
                  ),
                ),
              ).map((id) => {
                const counts = Object.fromEntries(
                  ["risk", "reliability"].map((category) => [
                    category,
                    activeReviews(data.reviews)
                      .filter((r) => r.user_id === id && r.category === category)
                      .reduce((sum, r) => sum + (r.adjustment ?? 0), 0),
                  ]),
                );
                const risk = weightedSignal(counts, configuredWeights(policy["risk_weights"])),
                  reliability = weightedSignal(
                    counts,
                    configuredWeights(policy["reliability_weights"]),
                  );
                return (
                  <tr key={id} className="border-t border-border">
                    <td className="py-3 break-all">
                      {id === account.userId ? "Current account" : id.slice(0, 8)}
                    </td>
                    <td>{risk ?? "pending"}</td>
                    <td>{reliability ?? "pending"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <ol className="my-5">
            {data.reviews.map((r) => (
              <li key={r.id}>
                {r.category} · {r.adjustment ?? "pending"} · {r.reason}
              </li>
            ))}
          </ol>
          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              await run({
                action: "risk_review",
                data: {
                  userId: String(f.get("userId")),
                  category: String(f.get("category")) as
                    "risk" | "reliability" | "review_hold" | "duplicate_review",
                  adjustment: f.get("adjustment") ? Number(f.get("adjustment")) : null,
                  reason: String(f.get("reason")),
                  caseId: String(f.get("caseId")),
                  ...(f.get("supersedes") ? { supersedes: String(f.get("supersedes")) } : {}),
                },
              });
            }}
          >
            <label className="text-sm">
              Account
              <select name="userId" className={field} required>
                {Array.from(
                  new Set(
                    data.bookings.flatMap((b) =>
                      [b.client_id, b.artists?.user_id].filter((id): id is string => Boolean(id)),
                    ),
                  ),
                ).map((id) => (
                  <option key={id} value={id}>
                    {id === account.userId ? "Current account" : id}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              Review category
              <select name="category" className={field}>
                <option value="risk">Risk review</option>
                <option value="reliability">Reliability adjustment</option>
                <option value="review_hold">Review hold</option>
                <option value="duplicate_review">Duplicate-account review</option>
              </select>
            </label>
            <label className="text-sm">
              Approved adjustment (blank = pending)
              <input name="adjustment" type="number" min={-100} max={100} className={field} />
            </label>
            <label className="text-sm">
              Review rationale
              <textarea required name="reason" maxLength={2000} className={field} />
            </label>
            <Button disabled={busy}>Record audited review</Button>
            <label className="text-sm">
              Evidence case
              <select required name="caseId" className={field}>
                {data.cases
                  .filter((c) => c.booking_id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.subject}
                    </option>
                  ))}
              </select>
            </label>
            <label className="text-sm">
              Correct prior review (optional)
              <select name="supersedes" className={field}>
                <option value="">New reviewed signal</option>
                {activeReviews(data.reviews).map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.category} · {r.reason}
                  </option>
                ))}
              </select>
            </label>
          </form>
        </>
      )}
    </div>
  );
}
