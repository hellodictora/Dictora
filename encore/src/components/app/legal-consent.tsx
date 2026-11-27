import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { acceptLegalDocuments } from "@/lib/app/hardening.functions";
import { getLegalPage } from "@/lib/app/legal";
import { Button } from "@/components/ui/button";

export function LegalConsent({
  versions,
}: {
  versions: { slug: string; version: string; draft: boolean }[];
}) {
  const [checked, setChecked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const accept = useServerFn(acceptLegalDocuments);
  const cache = useQueryClient();
  return (
    <section className="max-w-2xl">
      <h1 className="font-serif text-4xl">Review Encore’s documents</h1>
      <p className="mt-4 text-sm text-muted-foreground">
        DRAFT — requires attorney review before launch
      </p>
      <form
        className="mt-6 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            await accept({ data: Object.fromEntries(versions.map((v) => [v.slug, v.version])) });
            await cache.invalidateQueries({ queryKey: ["encore", "account"] });
          } catch (e) {
            setError(e instanceof Error ? e.message : "Acknowledgments could not save.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {versions.map((v) => (
          <label key={`${v.slug}:${v.version}`} className="flex min-h-11 items-start gap-3">
            <input
              type="checkbox"
              required
              checked={checked.includes(v.slug)}
              onChange={(e) =>
                setChecked((old) =>
                  e.target.checked ? [...old, v.slug] : old.filter((s) => s !== v.slug),
                )
              }
            />
            <span>
              I acknowledge the {v.draft ? "draft " : ""}
              <Link to="/app/legal/$slug" params={{ slug: v.slug }} className="underline">
                {getLegalPage(v.slug)?.title || v.slug}
              </Link>
              <span className="mt-1 block text-xs text-muted-foreground">Version {v.version}</span>
            </span>
          </label>
        ))}
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy || checked.length !== versions.length}>
          {busy ? "Saving…" : "Save acknowledgments"}
        </Button>
      </form>
    </section>
  );
}
