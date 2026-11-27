import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { artistQuery } from "@/lib/app/queries";
import { appHead } from "@/lib/app/schemas";
import { AppError, AppLoading, Empty, AppNotFound } from "@/components/app/states";
import { ArtistProfile } from "@/components/app/artist-profile";
import { browseQuery } from "@/lib/app/public-queries";
export const Route = createFileRoute("/app/artists/$slug")({
  staticData: { sitemap: true },
  loader: async ({ context, params }) => {
    const catalog = await context.queryClient.ensureQueryData(browseQuery());
    return catalog.artists.find((a) => a.slug === params.slug) || null;
  },
  head: ({ loaderData: a }) => {
    const base = appHead(
      a?.stage_name || "Artist unavailable",
      a?.headline || a?.bio.slice(0, 155) || "New Orleans artist biography and packages on Encore.",
    );
    const url = `https://zipseed-project-maker.lovable.app/app/artists/${a?.slug || ""}`;
    const media = Array.isArray(a?.media)
      ? a.media.find(
          (v) => v && typeof v === "object" && !Array.isArray(v) && typeof v["src"] === "string",
        )
      : null;
    const image =
      media && typeof media === "object" && !Array.isArray(media) ? String(media["src"]) : "";
    return {
      ...base,
      meta: [
        ...base.meta,
        { property: "og:url", content: url },
        ...(!a ? [{ name: "robots", content: "noindex" }] : []),
        ...(image.startsWith("https://")
          ? [
              { property: "og:image", content: image },
              { name: "twitter:image", content: image },
            ]
          : []),
      ],
      links: a ? [{ rel: "canonical", href: url }] : [],
      scripts: a
        ? [
            {
              type: "application/ld+json",
              children: JSON.stringify({
                "@context": "https://schema.org",
                "@type": a.category === "music" ? "PerformingGroup" : "LocalBusiness",
                name: a.stage_name,
                description: a.bio,
                url,
                areaServed: "New Orleans, Louisiana",
                offers: a.packages.map((p) => ({
                  "@type": "Offer",
                  name: p.name,
                  price: p.price,
                  priceCurrency: "USD",
                  url,
                })),
              }),
            },
          ]
        : [],
    };
  },
  component: Artist,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
function Artist() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(browseQuery());
  const a = data.artists.find((a) => a.slug === slug);
  if (!a)
    return <Empty title="Artist not found" detail="This artist is not in the Encore roster." />;
  return <ArtistProfile artist={a} />;
}
