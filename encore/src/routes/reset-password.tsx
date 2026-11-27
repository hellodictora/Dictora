import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Brand } from "@/components/app/brand";
import { appHead } from "@/lib/app/schemas";
export const Route = createFileRoute("/reset-password")({
  staticData: { sitemap: false },
  head: () => appHead("Reset password", "Choose a new password for your Encore account."),
  component: Reset,
});
function Reset() {
  const [recovery, setRecovery] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setRecovery(
      new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery" ||
        new URLSearchParams(window.location.search).get("type") === "recovery",
    );
  }, []);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await supabase.auth.updateUser({ password });
      if (result.error) throw result.error;
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password could not be updated.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="encore-theme encore-app flex min-h-dvh flex-col items-center bg-background px-5 py-16 text-foreground">
      <Brand />
      <section className="mt-12 w-full max-w-md">
        <h1 className="font-serif text-4xl">A fresh start.</h1>
        {done ? (
          <>
            <p className="my-6" role="status">
              Your password has been updated.
            </p>
            <Button asChild>
              <Link to="/app">Open Encore</Link>
            </Button>
          </>
        ) : recovery ? (
          <form onSubmit={submit} className="mt-6 space-y-5">
            <label htmlFor="new-password" className="block">
              New password
            </label>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <p className="text-sm text-muted-foreground">At least 12 characters.</p>
            {error && (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            )}
            <Button disabled={busy} type="submit">
              {busy ? "Saving…" : "Save new password"}
            </Button>
          </form>
        ) : (
          <>
            <p className="my-6">Open the password reset link from your email to continue.</p>
            <Button asChild>
              <Link to="/auth" search={{ returnTo: undefined }}>
                Return to sign in
              </Link>
            </Button>
          </>
        )}
      </section>
    </main>
  );
}
