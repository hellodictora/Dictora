import { useSuspenseQuery } from "@tanstack/react-query";
import { activityQuery } from "@/lib/app/queries";
import { Empty } from "./states";
export function ActivityPage({ kind }: { kind: "bookings" | "gigs" | "messages" }) {
  const { data } = useSuspenseQuery(activityQuery());
  const titles = { bookings: "Your bookings", gigs: "The gig board", messages: "Messages" };
  return (
    <>
      <h1 className="mb-8 font-serif text-4xl">{titles[kind]}</h1>
      {kind === "bookings" ? (
        data.bookings.length ? (
          <div className="divide-y divide-border">
            {data.bookings.map((b) => (
              <article key={b.id} className="flex flex-wrap justify-between gap-4 py-5">
                <div>
                  <h2 className="font-serif text-xl">{b.event_type}</h2>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {b.artists?.stage_name} · {b.venue || "Venue pending"}
                  </p>
                </div>
                <p className="text-sm capitalize">
                  {b.status.replaceAll("_", " ")} · ${(b.total ?? 0).toLocaleString()}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <Empty
            title="No bookings yet"
            detail="Your requests, quotes and confirmed events will appear here."
          />
        )
      ) : kind === "gigs" ? (
        data.gigs.length ? (
          <div className="divide-y divide-border">
            {data.gigs.map((g) => (
              <article key={g.id} className="py-5">
                <h2 className="font-serif text-xl">{g.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {g.event_type} · {g.venue || "Venue pending"} · {g.status}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <Empty
            title="No gigs yet"
            detail="Posted opportunities and your own event briefs will appear here."
          />
        )
      ) : data.threads.length ? (
        <div className="divide-y divide-border">
          {data.threads.map((t) => (
            <article key={t.id} className="py-5">
              <h2 className="font-serif text-xl">{t.subject || "Event conversation"}</h2>
            </article>
          ))}
        </div>
      ) : (
        <Empty title="A little quiet for now" detail="Your event conversations will appear here." />
      )}
    </>
  );
}
