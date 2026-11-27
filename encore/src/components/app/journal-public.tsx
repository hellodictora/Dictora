import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { journalQuery } from "@/lib/app/phase-four.queries";
import { Button } from "@/components/ui/button";
import type { getPublicJournal } from "@/lib/app/phase-four.functions";
import journalShare from "@/assets/encore-journal-share.jpg";
export function JournalModule() {
  const { data } = useSuspenseQuery(journalQuery());
  if (!data.length) return null;
  return (
    <section className="mt-14 border-t border-border pt-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h2 className="font-serif text-3xl">Encore Journal</h2>
        <Button asChild variant="link">
          <Link to="/app/journal">Read the Journal</Link>
        </Button>
      </div>
      <JournalCards articles={data.slice(0, 3)} />
    </section>
  );
}
export function JournalCards({
  articles,
}: {
  articles: Awaited<ReturnType<typeof getPublicJournal>>;
}) {
  return (
    <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {articles.map((a) => (
        <article key={a.id}>
          <Link to="/app/journal/$slug" params={{ slug: a.slug }}>
            <img
              src={a.cover_url || journalShare}
              width={1200}
              height={630}
              loading="lazy"
              decoding="async"
              alt={a.cover_alt || "Illustrative Encore Journal cover"}
              className="aspect-[1.9/1] w-full rounded-md object-cover"
            />
            <p className="mt-4 text-xs uppercase text-muted-foreground">
              {a.content_type.replaceAll("-", " ")}
            </p>
            <h2 className="mt-2 font-serif text-2xl">{a.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a.excerpt}</p>
          </Link>
        </article>
      ))}
    </div>
  );
}
