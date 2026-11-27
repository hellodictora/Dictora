import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/app/brand";
import { LegalFooter } from "@/components/app/legal-footer";
import { appHead } from "@/lib/app/schemas";
export const Route = createFileRoute("/account-deletion")({
  staticData: { sitemap: true },
  head: () =>
    appHead(
      "Account deletion",
      "Delete or anonymize your Encore account and understand retained booking and contract records.",
    ),
  validateSearch: (
    s: Record<string, unknown>,
  ): { closed?: string | undefined; complete?: string | undefined } => ({
    closed: String(s["closed"]) === "1" ? "1" : undefined,
    complete: String(s["complete"]) === "0" ? "0" : undefined,
  }),
  component: AccountDeletion,
});
function AccountDeletion() {
  const { closed, complete } = Route.useSearch();
  return (
    <div className="encore-theme encore-app min-h-dvh bg-background text-foreground">
      <header className="mx-auto max-w-4xl px-5 py-8">
        <Link to="/app">
          <Brand />
        </Link>
      </header>
      <main className="mx-auto max-w-4xl px-5 py-8">
        <h1 className="font-serif text-4xl">
          {closed ? "Your Encore account is closed" : "Delete your Encore account"}
        </h1>
        {closed && complete === "0" && (
          <p role="alert" className="mt-4 text-destructive">
            Account access is closed, but identity or private-file removal needs follow-up. Encore’s
            support contact must be configured before launch.
          </p>
        )}
        {closed && (
          <Button asChild variant="outline" className="mt-5">
            <a
              href="https://zipseed-project-maker.lovable.app/~oauth/apple/revoke?redirect_uri=https%3A%2F%2Fzipseed-project-maker.lovable.app%2Faccount-deletion"
              target="_blank"
              rel="noopener noreferrer"
            >
              Disconnect Apple
            </a>
          </Button>
        )}
        <p className="mt-5 max-w-xl">
          Sign in, open Your account, and select Delete my account. Confirm with your current
          password and type DELETE. If you use magic links, reset your password from the sign-in
          page first.
        </p>
        <p className="mt-5 max-w-xl text-sm text-muted-foreground">
          Sign-in identity and profile details are anonymized, device registrations and saved
          artists are removed, and artist listings are unpublished. Booking, contract, signature and
          dispute evidence is retained. Retention periods and legal obligations require attorney
          review before launch. Deletion does not cancel outstanding bookings or payment
          obligations.
        </p>
        <Button asChild className="mt-6">
          <Link to="/auth" search={{ returnTo: "/app/account" }}>
            Sign in to delete account
          </Link>
        </Button>
        <p className="mt-6 text-sm text-muted-foreground">
          DRAFT — requires attorney review before launch. An owner-verified support contact and
          alternative identity-verification process are still required for people unable to sign in.
        </p>
      </main>
      <LegalFooter />
    </div>
  );
}
