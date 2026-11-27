import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { journalQuery } from "@/lib/app/phase-four.queries";
import { appHead } from "@/lib/app/schemas";
import { journalNodeSchema } from "@/lib/app/phase-four";
import { JournalContent } from "@/components/app/journal-content";
import { AppLoading, AppError } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import journalShare from "@/assets/encore-journal-share.jpg";
import { ShareMenu } from "@/components/app/share-menu";
export const Route = createFileRoute("/app/journal/$slug")({
  staticData: { sitemap: true },
  loader: async ({ context, params }) => {
    const rows = await context.queryClient.ensureQueryData(journalQuery());
    const article = rows.find((a) => a.slug === params.slug);
    if (!article) throw notFound();
    return article;
  },
  head: ({ loaderData, params }) => {
    if (!loaderData)
      return appHead("Journal story unavailable", "This Encore Journal story is not available.");
    const a = loaderData;
    const url = `https://zipseed-project-maker.lovable.app/app/journal/${params.slug}`;
    return {
      meta: [
        ...appHead(a.title, a.excerpt).meta.filter(
          (m) => !("property" in m && m.property === "og:type"),
        ),
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        ...(a.cover_url?.startsWith("https://")
          ? [
              { property: "og:image", content: a.cover_url },
              { name: "twitter:image", content: a.cover_url },
            ]
          : []),
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: a.title,
            description: a.excerpt,
            datePublished: a.publish_at,
            dateModified: a.updated_at,
            author: { "@type": "Organization", name: a.author_name },
            publisher: { "@type": "Organization", name: "Encore" },
            mainEntityOfPage: url,
            ...(a.cover_url?.startsWith("https://") ? { image: [a.cover_url] } : {}),
          }).replace(/</g, "\\u003c"),
        },
      ],
    };
  },
  component: Article,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: () => <p>This Journal story is not published.</p>,
});
function Article() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(journalQuery());
  const a = data.find((a) => a.slug === slug);
  if (!a) return <p>This story is not published.</p>;
  return (
    <article>
      <Button asChild variant="link" className="px-0">
        <Link to="/app/journal">← Encore Journal</Link>
      </Button>
      <header className="mx-auto max-w-3xl py-7">
        <p className="text-xs uppercase text-muted-foreground">
          {a.content_type.replaceAll("-", " ")}
        </p>
        <h1 className="mt-4 font-serif text-4xl leading-tight">{a.title}</h1>
        <div className="mt-4">
          <ShareMenu title={a.title} path={`/app/journal/${a.slug}`} />
        </div>
        <p className="mt-5 text-lg text-muted-foreground">{a.excerpt}</p>
        <p className="mt-5 text-sm text-muted-foreground">
          {a.author_name} ·{" "}
          {a.publish_at
            ? new Date(a.publish_at).toLocaleDateString("en-US", {
                timeZone: "America/Chicago",
                dateStyle: "long",
              })
            : ""}
        </p>
      </header>
      <img
        src={a.cover_url || journalShare}
        width={1600}
        height={840}
        fetchPriority="high"
        alt={a.cover_alt || "Illustrative Encore Journal cover"}
        className="mx-auto max-h-[520px] w-full object-cover"
      />
      <div className="journal-prose mx-auto mt-9 max-w-3xl">
        <JournalContent node={journalNodeSchema.parse(a.content)} />
      </div>
      {a.artists && (
        <div className="mx-auto mt-8 max-w-3xl border-t border-border pt-6">
          <Button asChild variant="outline">
            <Link to="/app/artists/$slug" params={{ slug: a.artists.slug }}>
              Meet {a.artists.stage_name}
            </Link>
          </Button>
        </div>
      )}
    </article>
  );
}
