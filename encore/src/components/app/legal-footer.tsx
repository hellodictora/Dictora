import { Link } from "@tanstack/react-router";
import { legalPages, type LegalSlug } from "@/lib/app/legal";
export function LegalFooter() {
  return (
    <footer className="mx-auto max-w-7xl border-t border-border px-5 py-7 pb-28 text-sm lg:pb-7">
      <p className="mb-3 font-serif text-lg">Encore</p>
      <nav aria-label="Legal notices">
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {(Object.keys(legalPages) as LegalSlug[]).map((slug) => (
            <li key={slug}>
              <Link
                className="inline-flex min-h-11 items-center underline underline-offset-4"
                to="/app/legal/$slug"
                params={{ slug }}
              >
                {legalPages[slug].title}
              </Link>
            </li>
          ))}
          <li>
            <Link
              className="inline-flex min-h-11 items-center underline underline-offset-4"
              to="/account-deletion"
            >
              Account deletion
            </Link>
          </li>
        </ul>
      </nav>
      <p className="mt-3 text-muted-foreground">DRAFT — requires attorney review before launch</p>
    </footer>
  );
}
