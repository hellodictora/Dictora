import { createFileRoute, notFound } from "@tanstack/react-router";
import { appHead } from "@/lib/app/schemas";
import { getLegalPage } from "@/lib/app/legal";
import { AppError, AppNotFound } from "@/components/app/states";
export const Route = createFileRoute("/app/legal/$slug")({
  staticData: { sitemap: false },
  loader: ({ params }) => {
    if (!getLegalPage(params.slug)) throw notFound();
    return { slug: params.slug };
  },
  head: ({ loaderData }) => ({
    ...appHead(
      getLegalPage(loaderData?.slug ?? "")?.title ?? "Legal draft",
      "Encore legal template. Draft requiring attorney review before launch.",
    ),
    meta: [
      ...appHead(
        getLegalPage(loaderData?.slug ?? "")?.title ?? "Legal draft",
        "Encore legal template. Draft requiring attorney review before launch.",
      ).meta,
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LegalPage,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
function LegalPage() {
  const { slug } = Route.useLoaderData();
  const page = getLegalPage(slug);
  if (!page) return <AppNotFound />;
  return (
    <article className="mx-auto max-w-3xl py-6">
      <p className="border-y-2 border-secondary py-4 font-medium" role="note">
        DRAFT — requires attorney review before launch
      </p>
      <h1 className="mt-8 font-serif text-4xl">{page.title}</h1>
      <p className="mt-4 text-muted-foreground">
        This is an incomplete review template, not an approved legal policy. No legal rates,
        deadlines or obligations have been selected.
      </p>
      {page.sections.map((title) => (
        <section key={title} className="mt-8">
          <h2 className="font-serif text-2xl">{title}</h2>
          <p className="mt-3 leading-relaxed">
            [Attorney to supply approved wording, applicable requirements and any owner decisions
            for this section.]
          </p>
        </section>
      ))}
    </article>
  );
}
