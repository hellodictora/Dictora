import { useSuspenseQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { healthQuery } from "@/lib/app/hardening.queries";
import { accountQuery } from "@/lib/app/queries";
import { RefreshCw } from "lucide-react";
export function OpsHealth() {
  const { data: account } = useSuspenseQuery(accountQuery());
  const { data, refetch, isFetching } = useSuspenseQuery(healthQuery(account.userId));
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-4xl">Encore health</h1>
        <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>
          <RefreshCw />
          Refresh
        </Button>
      </div>
      <h2 className="mt-8 font-serif text-2xl">Recent events</h2>
      {data.events.length ? (
        <ul className="mt-4 divide-y divide-border">
          {data.events.map((e) => (
            <li key={e.id} className="flex flex-wrap justify-between gap-3 py-4">
              <span>
                {e.event.replaceAll("_", " ")} · {e.status || "—"}
              </span>
              <time dateTime={e.created_at} className="text-sm text-muted-foreground">
                {new Date(e.created_at).toLocaleString()}
              </time>
            </li>
          ))}
        </ul>
      ) : (
        <p role="status" className="mt-4 text-muted-foreground">
          No recent errors or rate-limit hits.
        </p>
      )}
      <h2 className="mt-8 font-serif text-2xl">Attorney draft jobs</h2>
      {data.jobs.length ? (
        <ul className="mt-4 divide-y divide-border">
          {data.jobs.map((j) => (
            <li key={j.id} className="flex flex-wrap justify-between gap-3 py-4">
              <span className="break-all text-sm">{j.id}</span>
              <span>{j.status}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-muted-foreground">No draft jobs yet.</p>
      )}
    </>
  );
}
