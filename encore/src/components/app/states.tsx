import { useLocale } from "@/lib/app/locale";
import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { reportLovableError } from "@/lib/lovable-error-reporting";
import { Button } from "@/components/ui/button";
import { EncoreSparkle } from "./brand";
export function AppLoading() {
  const { t } = useLocale();
  return (
    <div className="encore-theme min-h-72 bg-background py-8 text-foreground" role="status">
      <p className="sr-only">{t("Loading Encore…")}</p>
      <div aria-hidden="true" className="grid animate-pulse grid-cols-2 gap-5 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i}>
            <div className="aspect-[4/3] rounded-[22px] bg-muted" />
            <div className="mt-4 h-5 w-3/4 rounded-sm bg-muted" />
            <div className="mt-3 h-3 w-1/2 rounded-sm bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}
export function AppError({ error, reset }: ErrorComponentProps) {
  const { t, locale } = useLocale();
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "app" });
  }, [error]);
  return (
    <div className="encore-theme space-y-4 bg-background p-8 text-foreground" role="alert">
      <h1 className="font-serif text-3xl">{t("We couldn’t load this page")}</h1>
      <p>{t("Your saved work is safe. Please try again in a moment.")}</p>
      <Button
        onClick={() => {
          void router.invalidate().then(() => reset());
        }}
      >
        {t("Try again")}
      </Button>
      <Button asChild variant="outline">
        <Link to="/app">{t("Encore home")}</Link>
      </Button>
    </div>
  );
}
export function AppNotFound() {
  const { t, locale } = useLocale();
  return (
    <div className="encore-theme space-y-4 bg-background p-8 text-foreground">
      <h1 className="font-serif text-3xl">{t("This encore couldn’t be found")}</h1>
      <p>{t("The page may have moved or is no longer available.")}</p>
      <Button asChild>
        <Link to="/app">{t("Encore home")}</Link>
      </Button>
    </div>
  );
}
export function Empty({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children?: ReactNode;
}) {
  const { t } = useLocale();
  return (
    <div className="border-y border-border py-12 text-center">
      <EncoreSparkle className="mx-auto size-8" />
      <h2 className="mt-4 font-serif text-2xl">{t(title)}</h2>
      <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">{t(detail)}</p>
      {children ? <div className="mx-auto mt-5 flex max-w-lg flex-wrap justify-center gap-2">{children}</div> : null}
    </div>
  );
}
