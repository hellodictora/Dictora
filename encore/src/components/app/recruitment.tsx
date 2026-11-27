import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { foundingSchemas, foundingChecklist } from "@/lib/app/founding";
import { recruitmentAction } from "@/lib/app/founding.functions";
import { recruitmentQuery } from "@/lib/app/founding.queries";
import { accountQuery } from "@/lib/app/queries";
import { browseQuery } from "@/lib/app/public-queries";
import { categories } from "@/lib/app/marketplace";
import { shareEncore } from "@/lib/mobile";
export function RecruitmentWorkspace({ inviteCode = "" }: { inviteCode?: string }) {
  const { data: account } = useSuspenseQuery(accountQuery());
  const { data } = useSuspenseQuery(recruitmentQuery(account.userId));
  const { data: catalog } = useSuspenseQuery(browseQuery());
  const call = useServerFn(recruitmentAction);
  const cache = useQueryClient();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState("new");
  const [label, setLabel] = useState("");
  const [maxUses, setMaxUses] = useState(1);
  const [fee, setFee] = useState(data.summary.feePercent?.toString() || "");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [form, setForm] = useState({
    stageName: "",
    category: "music",
    neighborhood: "",
    links: "",
    sampleUrl: "",
    contact: "",
    artistId: "",
    evidence: "",
    inviteCode,
  });
  async function action(
    action: "apply" | "decide" | "invite" | "invite_disable" | "fee",
    payload: unknown,
  ) {
    setBusy(true);
    setError("");
    try {
      const parsed = foundingSchemas[action].parse(payload);
      await call({ data: { action, payload: parsed } });
      await cache.invalidateQueries({ queryKey: ["encore"] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const own = data.applications.find((a) => a.user_id === account.userId);
  const checks = foundingChecklist(data.artist, data.availability);
  const rows = data.applications
    .filter(
      (a) =>
        (status === "all" || a.status === status) &&
        (category === "all" || a.category === category),
    )
    .sort(
      (a, b) =>
        Number(Boolean(b.invite_id)) - Number(Boolean(a.invite_id)) ||
        a.created_at.localeCompare(b.created_at),
    );
  function exportCSV() {
    const cell = (v: unknown) =>
      '"' +
      String(v ?? "")
        .replace(/^[=+@-]/, "'$&")
        .replaceAll('"', '""') +
      '"';
    const csv = [
      ["Stage name", "Category", "Status", "Slot", "Invited", "Created"],
      ...rows.map((a) => [
        a.stage_name,
        a.category,
        a.status,
        a.slot,
        Boolean(a.invite_id),
        a.created_at,
      ]),
    ]
      .map((r) => r.map(cell).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "encore-recruitment.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <>
      <p className="text-sm text-muted-foreground">NEW ORLEANS · THE FIRST 100</p>
      <h1 className="mt-2 font-serif text-4xl">
        {data.ops ? "Artist recruitment" : "Your Founding Artist chapter"}
      </h1>
      <p className="my-5 text-lg">
        {data.summary.filled} / 100 approved · {data.summary.remaining} spots remaining
      </p>
      {error && (
        <p role="alert" className="my-4 text-destructive">
          {error}
        </p>
      )}
      {data.ops ? (
        <>
          <div className="my-8 grid gap-6 border-y border-border py-6 sm:grid-cols-3">
            <div>
              <p className="font-serif text-3xl">{data.applications.length}</p>Applications
            </div>
            <div>
              <p className="font-serif text-3xl">
                {data.applications.filter((a) => a.status === "waitlisted").length}
              </p>
              Waitlisted
            </div>
            <div>
              <p className="font-serif text-3xl">{data.invites.reduce((n, i) => n + i.uses, 0)}</p>
              Attributed applications
            </div>
          </div>
          <h2 className="font-serif text-2xl">Category gaps</h2>
          <div className="my-4 flex flex-wrap gap-5">
            {Object.entries(categories).map(([k, v]) => (
              <p key={k}>
                {v}:{" "}
                <strong>
                  {
                    data.applications.filter((a) => a.category === k && a.status === "approved")
                      .length
                  }
                </strong>{" "}
                approved / {data.applications.filter((a) => a.category === k).length} applied
              </p>
            ))}
          </div>
          <div className="my-6 flex flex-wrap items-end gap-4">
            <label>
              Status
              <select
                className="block rounded-md border border-input bg-background p-2"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {["all", "pending", "approved", "rejected", "waitlisted"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Category
              <select
                className="block rounded-md border border-input bg-background p-2"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="all">All</option>
                {Object.entries(categories).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <Button variant="outline" onClick={exportCSV}>
              Export CSV
            </Button>
          </div>
          {rows.length === 0 && (
            <p className="my-6 text-muted-foreground">No applications in this view.</p>
          )}
          {rows.map((a) => (
            <article key={a.id} className="border-b border-border py-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-serif text-2xl">{a.stage_name}</h3>
                <p>
                  {a.invite_id ? "Invite priority · " : ""}
                  {a.status}
                  {a.slot ? ` · #${a.slot}` : ""}
                </p>
              </div>
              <p className="my-2">
                {a.category} · {a.neighborhood}
              </p>
              <p className="break-words text-sm">Contact: {a.contact}</p>
              <a
                className="text-primary underline"
                href={a.sample_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Sample media
              </a>
              <div className="my-3 flex flex-wrap gap-4">
                {Array.isArray(a.links) &&
                  a.links
                    .filter((v): v is string => typeof v === "string")
                    .map((v) => (
                      <a
                        key={v}
                        href={v}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="max-w-full break-all text-sm underline"
                      >
                        {v}
                      </a>
                    ))}
              </div>
              {["pending", "waitlisted"].includes(a.status) && (
                <div className="flex flex-wrap gap-3">
                  <Button
                    disabled={busy}
                    onClick={() =>
                      action("decide", {
                        id: a.id,
                        decision: "approved",
                        notes: "Reviewed in recruitment",
                      })
                    }
                  >
                    Approve verified artist
                  </Button>
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      action("decide", {
                        id: a.id,
                        decision: "rejected",
                        notes: "Reviewed in recruitment",
                      })
                    }
                  >
                    Reject
                  </Button>
                  <Button asChild variant="link">
                    <Link to="/app/ops">Verification queue</Link>
                  </Button>
                </div>
              )}
            </article>
          ))}
          <section className="my-10 border-y border-border py-7">
            <h2 className="font-serif text-2xl">Founding artist fee %</h2>
            <p className="my-3 text-sm text-muted-foreground">
              Pending until owner-set. Applies for 12 months from approval; client prices never
              change. Standard artist fee remains 6%.
            </p>
            <div className="flex max-w-md gap-3">
              <Input
                aria-label="Founding artist fee %"
                type="number"
                min={0}
                max={5.99}
                step="0.01"
                placeholder="Pending"
                value={fee}
                onChange={(e) => setFee(e.target.value)}
              />
              <Button
                disabled={busy}
                onClick={() => action("fee", { percent: fee === "" ? null : Number(fee) })}
              >
                Save fee
              </Button>
            </div>
          </section>
          <h2 className="font-serif text-2xl">Invite performance</h2>
          <div className="my-5 flex flex-wrap items-end gap-3">
            <label>
              Attribution label
              <Input
                value={label}
                maxLength={100}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Venue or band leader"
              />
            </label>
            <label>
              Use limit
              <Input
                aria-label="Use limit"
                type="number"
                min={1}
                max={100}
                value={maxUses}
                onChange={(e) => setMaxUses(Number(e.target.value))}
              />
            </label>
            <Button disabled={busy} onClick={() => action("invite", { label, maxUses })}>
              Create invite
            </Button>
          </div>
        </>
      ) : own ? (
        <>
          <div className="my-8 border-y border-border py-6">
            <h2 className="font-serif text-3xl">
              {own.slot
                ? `Founding Artist #${own.slot}`
                : own.status === "waitlisted"
                  ? "You’re on the waitlist"
                  : "Application received"}
            </h2>
            <p className="my-3">
              Status: {own.status}.{" "}
              {own.status === "pending"
                ? "Encore ops will review your application and verification details."
                : ""}
            </p>
            {own.slot && (
              <p>
                {data.summary.feePercent == null
                  ? "Reduced artist fee (rate announced at launch)"
                  : `${data.summary.feePercent}% founding artist fee`}{" "}
                · eligibility through {own.fee_expires_at?.slice(0, 10)}
              </p>
            )}
          </div>
          <h2 className="font-serif text-2xl">Your welcome checklist</h2>
          <progress
            aria-label="Welcome checklist progress"
            max={4}
            value={checks.filter((c) => c.done).length}
            className="my-4 w-full accent-primary"
          />
          <p>{checks.filter((c) => c.done).length} / 4 complete</p>
          <ul className="my-4 space-y-3">
            {checks.map((c) => (
              <li key={c.label}>
                {c.done ? "✓" : "○"} {c.label}
              </li>
            ))}
          </ul>
          <Button asChild>
            <Link to="/app/artist">Complete artist profile</Link>
          </Button>
        </>
      ) : account.roles.includes("artist") ? (
        <form
          className="my-8 max-w-2xl space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            void action("apply", {
              ...form,
              links: form.links
                .split(/\n/)
                .map((s) => s.trim())
                .filter(Boolean),
              artistId: mode === "claim" ? form.artistId : null,
            });
          }}
        >
          <fieldset className="flex flex-wrap gap-5">
            <legend className="mb-3 font-medium">Your application path</legend>
            {(
              [
                ["new", "New artist"],
                ["claim", "Claim my existing Encore listing"],
              ] as const
            ).map(([k, v]) => (
              <label key={k} className="flex gap-2">
                <input
                  type="radio"
                  name="path"
                  value={k}
                  checked={mode === k}
                  onChange={() => setMode(k)}
                />
                {v}
              </label>
            ))}
          </fieldset>
          {mode === "claim" && (
            <>
              <label className="block">
                Encore listing
                <select
                  required
                  className="mt-2 block w-full rounded-md border border-input bg-background p-3"
                  value={form.artistId}
                  onChange={(e) => {
                    const a = catalog.artists.find((a) => a.id === e.target.value);
                    setForm({
                      ...form,
                      artistId: e.target.value,
                      stageName: a?.stage_name || "",
                      category: a?.category || "music",
                      neighborhood: a?.neighborhood || "",
                    });
                  }}
                >
                  <option value="">Choose your listing</option>
                  {catalog.artists.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.stage_name} · {a.neighborhood}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                Ownership evidence
                <textarea
                  required
                  minLength={10}
                  maxLength={4000}
                  className="mt-2 w-full rounded-md border border-input bg-background p-3"
                  value={form.evidence}
                  onChange={(e) => setForm({ ...form, evidence: e.target.value })}
                />
              </label>
            </>
          )}
          {(
            [
              ["stageName", "Stage name", 100],
              ["neighborhood", "Neighborhood", 100],
              ["contact", "Contact email or phone", 255],
              ["sampleUrl", "Sample media — HTTPS link", 2000],
              ["inviteCode", "Invite code (optional)", 24],
            ] as const
          ).map(([key, label, max]) => (
            <label key={key} className="block">
              {label}
              <Input
                required={key !== "inviteCode"}
                type={key === "sampleUrl" ? "url" : "text"}
                maxLength={max}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            </label>
          ))}
          <label className="block">
            Category
            <select
              className="mt-2 block w-full rounded-md border border-input bg-background p-3"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {Object.entries(categories).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            Links / socials — one HTTPS link per line
            <textarea
              maxLength={16000}
              className="mt-2 w-full rounded-md border border-input bg-background p-3"
              value={form.links}
              onChange={(e) => setForm({ ...form, links: e.target.value })}
            />
          </label>
          <p className="text-sm text-muted-foreground">
            New artists complete photos, packages, ID and insurance in the existing verification
            process before approval. Invitations prioritize review, not approval.
          </p>
          <Button disabled={busy} type="submit">
            {busy ? "Submitting…" : "Submit application"}
          </Button>
        </form>
      ) : (
        <>
          <p className="my-6">Founding Artist applications require an artist account.</p>
          <Button asChild variant="outline">
            <Link to="/app/account">Account</Link>
          </Button>
        </>
      )}
      {data.invites.length > 0 && (
        <section className="mt-10">
          <h2 className="font-serif text-2xl">
            {data.ops ? "Codes and attribution" : "Your three personal invitations"}
          </h2>
          {data.invites.map((i) => (
            <div key={i.id} className="border-b border-border py-4">
              <p>
                {i.label} · {i.uses} / {i.max_uses} used · {i.active ? "Active" : "Disabled"} ·{" "}
                {
                  data.applications.filter((a) => a.invite_id === i.id && a.status === "approved")
                    .length
                }{" "}
                approved
              </p>
              <Link
                className="my-2 block break-all text-sm underline"
                to="/founding-artists"
                search={{ invite: i.code }}
              >
                https://zipseed-project-maker.lovable.app/founding-artists?invite={i.code}
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  try {
                    await shareEncore(
                      "Encore Founding Artists invitation",
                      `/founding-artists?invite=${i.code}`,
                    );
                  } catch {
                    setError("Share unavailable. Copy the invitation link instead.");
                  }
                }}
              >
                Share invitation
              </Button>
              {data.ops && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy || !i.active}
                  onClick={() => action("invite_disable", { id: i.id })}
                >
                  Disable code
                </Button>
              )}
            </div>
          ))}
        </section>
      )}
      <p className="mt-10 text-sm text-muted-foreground">
        Payments and email are coming at launch. In-app updates follow your notification
        preferences.
      </p>
    </>
  );
}
