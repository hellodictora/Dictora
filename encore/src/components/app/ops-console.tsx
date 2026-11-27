import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { opsQuery } from "@/lib/app/queries";
import { grantRole } from "@/lib/app/data.functions";
import { grantRoleSchema, type AppRole } from "@/lib/app/schemas";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AppLoading } from "./states";
export function OpsConsole() {
  const { data, error, isPending, refetch } = useQuery(opsQuery());
  const call = useServerFn(grantRole);
  const queryClient = useQueryClient();
  const [userId, setId] = useState("");
  const [role, setRole] = useState<AppRole>("attorney");
  const [status, setStatus] = useState("");
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setFailure("");
    setStatus("");
    const parsed = grantRoleSchema.safeParse({ userId, role });
    if (!parsed.success) {
      setFailure("Choose a valid account ID.");
      return;
    }
    setBusy(true);
    try {
      await call({ data: parsed.data });
      setStatus("Role granted. The account will receive this role on its next visit.");
      await queryClient.invalidateQueries({ queryKey: ["encore"] });
    } catch (err) {
      setFailure(err instanceof Error ? err.message : "Role could not be granted.");
    } finally {
      setBusy(false);
    }
  }
  if (isPending) return <AppLoading />;
  if (error || !data)
    return (
      <div role="alert">
        <p>The ops console could not load.</p>
        <Button onClick={() => refetch()}>Try again</Button>
      </div>
    );
  return (
    <>
      <p className="text-sm text-muted-foreground">ENCORE OPERATIONS</p>
      <h1 className="mt-3 font-serif text-4xl">Behind the curtain.</h1>
      <div className="my-8 grid grid-cols-2 gap-5 border-y border-border py-7 sm:grid-cols-4">
        {[
          ["Accounts", data.profiles.length],
          ["Artists", data.artistCount],
          ["Bookings", data.bookingCount],
          ["Contracts", data.contractCount],
        ].map(([label, count]) => (
          <div key={label}>
            <p className="font-serif text-3xl">{count}</p>
            <p className="mt-2 text-sm text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      <h2 className="font-serif text-2xl">Account roles</h2>
      <form onSubmit={submit} className="my-6 max-w-xl space-y-4">
        <label htmlFor="ops-account" className="block text-sm">
          Account
        </label>
        <select
          id="ops-account"
          required
          value={userId}
          onChange={(e) => setId(e.target.value)}
          className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">Select an account</option>
          {data.profiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.display_name || "Unnamed account"} · {p.id.slice(0, 8)}
            </option>
          ))}
        </select>
        <label htmlFor="ops-role" className="block text-sm">
          Role to add
        </label>
        <select
          id="ops-role"
          value={role}
          onChange={(e) => {
            const parsed = grantRoleSchema.shape.role.safeParse(e.target.value);
            if (parsed.success) setRole(parsed.data);
          }}
          className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
        >
          {["client", "artist", "ops", "attorney"].map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <Input value={userId} readOnly aria-label="Selected account ID" />
        <Button disabled={busy || !userId} type="submit">
          {busy ? "Granting…" : "Grant role"}
        </Button>
        {status && (
          <p role="status" className="text-sm">
            {status}
          </p>
        )}
        {failure && (
          <p role="alert" className="text-sm text-destructive">
            {failure}
          </p>
        )}
      </form>
    </>
  );
}
