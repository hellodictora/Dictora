import { useLocale } from "@/lib/app/locale";
import { ShieldCheck } from "lucide-react";
export function EncoreProtection() {
  const { t, locale } = useLocale();
  return (
    <details className="my-4 border-y border-border py-4 text-sm">
      <summary className="flex cursor-pointer items-center gap-2 font-medium">
        <ShieldCheck className="size-4" />
        {t("Encore Protection")}
      </summary>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        {t(
          "Refunds, no-show cover and the Encore contract apply only to bookings paid through Encore, subject to the approved policy and contract. Payments made outside Encore are not covered. Coverage terms remain pending attorney review; this is not an insurance policy.",
        )}
      </p>
    </details>
  );
}
