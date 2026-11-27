import { createFileRoute, Link } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";
import { useSuspenseQuery } from "@tanstack/react-query";
import { foundingQuery } from "@/lib/app/founding.queries";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/app/brand";
import { LegalFooter } from "@/components/app/legal-footer";
import { AppError, AppLoading, AppNotFound } from "@/components/app/states";
import photograph from "@/assets/founding-artists.jpg";
import { ShareMenu } from "@/components/app/share-menu";
import { VisitorPrivacy } from "@/components/app/visitor-consent";
const share = "https://zipseed-project-maker.lovable.app/founding-artists-share.jpg";
export const Route = createFileRoute("/founding-artists")({
  staticData: { sitemap: true },
  validateSearch: zodValidator(z.object({ invite: z.string().max(24).optional() })),
  head: () => ({
    meta: [
      { title: "Founding Artists — Encore New Orleans" },
      {
        name: "description",
        content:
          "Join Encore’s first 100 Founding Artists in New Orleans. Apply or claim your listing; build your profile, packages and availability.",
      },
      { property: "og:title", content: "Founding Artists — Encore New Orleans" },
      {
        property: "og:description",
        content:
          "A place for the artists New Orleans asks for again. The first 100 approved artists.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: share },
      { name: "twitter:image", content: share },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://zipseed-project-maker.lovable.app/founding-artists" },
    ],
    links: [
      { rel: "canonical", href: "https://zipseed-project-maker.lovable.app/founding-artists" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(foundingQuery()),
  component: FoundingPage,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});
function FoundingPage() {
  const { data } = useSuspenseQuery(foundingQuery());
  const invite = Route.useSearch().invite;
  return (
    <div className="encore-theme encore-app min-h-dvh bg-background text-foreground">
      <a href="#founding-content" className="sr-only focus:not-sr-only">
        Skip to content
      </a>
      <VisitorPrivacy />
      <header className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-5">
        <Link to="/app" aria-label="Encore home">
          <Brand />
        </Link>
        <div className="flex min-w-0 max-w-full flex-wrap gap-2">
          <ShareMenu
            title="Encore Founding Artists"
            path={`/founding-artists${invite ? `?invite=${encodeURIComponent(invite)}` : ""}`}
          />
          <Button asChild variant="ghost">
            <Link to="/app/artists">Meet the artists</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/app/recruitment" search={{ invite }}>
              Your application
            </Link>
          </Button>
        </div>
      </header>
      <main id="founding-content">
        <section className="relative overflow-hidden bg-primary text-primary-foreground">
          <img
            src={photograph}
            alt="Illustrative New Orleans courtyard rehearsal with a vocalist, saxophonist, bassist and drummer"
            width={1536}
            height={1024}
            fetchPriority="high"
            className="absolute inset-0 size-full object-cover"
          />
          <div className="encore-cover absolute inset-0" />
          <div className="relative mx-auto max-w-7xl px-6 py-16 sm:py-24">
            <div className="max-w-xl">
              <p className="text-sm">NEW ORLEANS · THE FIRST 100</p>
              <h1 className="mt-5 font-serif text-5xl sm:text-6xl">
                Encore
                <br />
                Founding Artists
              </h1>
              <p className="mt-5 max-w-md text-xl leading-relaxed">
                The talent that they will ask for again.
              </p>
              <p className="mt-4 max-w-md leading-relaxed">
                For the musicians, chefs, mixologists and performers who make a gathering feel like
                New Orleans.
              </p>
              <Button asChild variant="secondary" className="mt-7">
                <Link to="/app/recruitment" search={{ invite }}>
                  {data.remaining ? "Apply for a founding spot" : "Join the waitlist"}
                </Link>
              </Button>
              <p aria-live="polite" className="mt-5 text-sm">
                {data.remaining} of 100 spots remaining · assigned after approval
              </p>
            </div>
          </div>
        </section>
        <div className="mx-auto max-w-6xl px-6">
          <section className="border-b border-border py-10">
            <p className="text-xs text-primary">YOUR WORK. YOUR STAGE.</p>
            <h2 className="mt-3 font-serif text-3xl">A local roster, built around artists.</h2>
            <p className="mt-4 max-w-3xl leading-relaxed text-muted-foreground">
              Show your work, set your packages and availability, receive booking requests and
              respond to open gigs. Keep the conversation, quote and contract history together in
              Encore.
            </p>
          </section>
          <section className="grid gap-8 border-b border-border py-10 md:grid-cols-3">
            {[
              [
                "01",
                "Get discovered",
                "A published artist profile, sample media, packages and calendar help clients find the right fit.",
              ],
              [
                "02",
                "Agree on the occasion",
                "Requests and quotes are live. Each artist has a separate contract with attorney-review and signature steps; signing remains gated by approved pricing and legal terms.",
              ],
              [
                "03",
                "Get paid — coming at launch",
                "Stripe checkout and artist payouts are coming at launch. The configured deposit is 50%, with balance due before the event. Payments are not active yet.",
              ],
            ].map(([n, h, p]) => (
              <div key={n}>
                <p className="text-sm text-primary">{n}</p>
                <h3 className="mt-3 font-serif text-2xl">{h}</h3>
                <p className="mt-3 leading-relaxed text-muted-foreground">{p}</p>
              </div>
            ))}
          </section>
          <section className="py-12">
            <p className="text-xs text-primary">FOUNDING, NOT JUST FIRST</p>
            <h2 className="mt-3 font-serif text-3xl">The first 100 approved artists.</h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              <div>
                <h3 className="font-serif text-2xl">A permanent place in the opening chapter</h3>
                <p className="mt-3 leading-relaxed text-muted-foreground">
                  Your numbered Founding Artist badge appears on your profile and in search. Bring
                  your circle with three personal invitations.
                </p>
              </div>
              <div>
                <h3 className="font-serif text-2xl">12 months of a reduced artist fee</h3>
                <p className="mt-3 leading-relaxed text-muted-foreground">
                  {data.feePercent == null
                    ? "Reduced artist fee (rate announced at launch). Until a rate is set, the standard 6% artist fee applies."
                    : `The configured founding artist fee is ${data.feePercent}%, for 12 months from approval.`}{" "}
                  Client service fees remain 12% for every client.
                </p>
              </div>
            </div>
          </section>
          <section className="border-y border-border py-10">
            <h2 className="font-serif text-3xl">Encore Protection</h2>
            <p className="mt-4 max-w-3xl leading-relaxed text-muted-foreground">
              Protection eligibility applies only to bookings paid through Encore. Payments are
              coming at launch; unpaid bookings do not qualify. Encore does not promise insurance or
              guaranteed refunds. Contract review and dispute workflows already exist; legal drafts
              still require attorney sign-off.
            </p>
          </section>
          <section className="py-10">
            <h2 className="font-serif text-3xl">Before your first encore</h2>
            {[
              [
                "Already in the Encore roster?",
                "Choose “Claim my existing Encore listing” and provide ownership evidence. Ops reviews the claim; a listing is never assigned automatically.",
              ],
              [
                "What happens after 100 approvals?",
                "New applications join the waitlist. An invitation gives priority in the review queue, not a guaranteed founding slot.",
              ],
              [
                "What do I need to apply?",
                "Your stage name, category, neighborhood, contact and HTTPS links to your work. New artists then complete photos, packages, ID and insurance in the existing verification process.",
              ],
              [
                "Does an invite skip verification?",
                "No. Codes are limited-use, attribution is tracked, and all applicants still need ops approval.",
              ],
              [
                "When do payments and emails start?",
                "Both are coming at launch after Stripe and the sender domain are set up. Recruitment updates are available in-app now.",
              ],
            ].map(([q, a]) => (
              <details key={q} className="border-b border-border py-5">
                <summary className="cursor-pointer font-medium">{q}</summary>
                <p className="mt-4 max-w-3xl leading-relaxed text-muted-foreground">{a}</p>
              </details>
            ))}
          </section>
          <section className="pb-12">
            <h2 className="font-serif text-3xl">Your next chapter starts here.</h2>
            <Button asChild className="mt-6">
              <Link to="/app/recruitment" search={{ invite }}>
                Apply or claim your listing
              </Link>
            </Button>
          </section>
        </div>
      </main>
      <LegalFooter />
    </div>
  );
}
