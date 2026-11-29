import type { ReactNode } from "react";
import { useLocation, Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/app/locale";
export function SignInAction({
  label,
  heart = false,
  block = false,
  icon,
}: {
  label: string;
  heart?: boolean;
  block?: boolean;
  icon?: ReactNode;
}) {
  const { locale, t } = useLocale();
  const localized =
    locale === "es"
      ? label
          .replace(/^Sign in to save /, "Inicia sesión para guardar ")
          .replace("Sign in to report content", "Inicia sesión para informar sobre contenido")
      : t(label);
  const location = useLocation();
  return (
    <Button
      asChild
      variant={heart || icon ? "secondary" : "default"}
      size={heart || icon ? "icon" : "default"}
      className={heart || icon ? "size-11" : block ? "h-12 w-full" : undefined}
      aria-label={localized}
      title={localized}
    >
      <Link to="/auth" search={{ returnTo: location.href }}>
        {heart ? <Heart /> : icon ? icon : localized}
      </Link>
    </Button>
  );
}
