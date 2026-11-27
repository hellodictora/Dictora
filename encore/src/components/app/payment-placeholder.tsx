import { useLocale } from "@/lib/app/locale";
import { CreditCard, WalletCards, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { paymentActivationMessage } from "@/lib/app/phase-four";
export function BookingPaymentSteps({
  deposit = null,
  subtotal = null,
}: { deposit?: number | null; subtotal?: number | null } = {}) {
  const { t, locale } = useLocale();
  const usd = (n: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
  return (
    <section className="mt-5 border-t border-border pt-5" aria-label="Booking payment steps">
      <p className="text-sm text-muted-foreground">{t(paymentActivationMessage)}</p>
      <ol className="mt-4 grid gap-4 sm:grid-cols-2">
        <li className="flex gap-3">
          <CreditCard className="size-5 shrink-0" />
          <div>
            <h3 className="text-sm font-medium">{t("Deposit · at signing")}</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {deposit != null
                ? `${usd(deposit)} ${locale === "es" ? "provisional · según la política configurada. No se ha cobrado ningún pago." : "provisional · from the configured pricing policy. No payment collected."}`
                : locale === "es"
                  ? "Porcentaje según la política configurada. No se ha cobrado ningún pago."
                  : "Percentage from the configured pricing policy. No payment collected."}
            </p>
          </div>
        </li>
        <li className="flex gap-3">
          <WalletCards className="size-5 shrink-0" />
          <div>
            <h3 className="text-sm font-medium">{t("Balance · before the event")}</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {deposit != null && subtotal != null
                ? `${usd(Math.round((subtotal - deposit) * 100) / 100)} ${locale === "es" ? "provisional más cargos pendientes. No se ha cobrado ningún pago." : "provisional plus pending charges. No payment collected."}`
                : locale === "es"
                  ? "Calendario pendiente. No se ha cobrado ningún pago."
                  : "Schedule pending. No payment collected."}
            </p>
          </div>
        </li>
      </ol>
    </section>
  );
}
export function PayoutSetupCard() {
  const { t, locale } = useLocale();
  return (
    <section className="mt-7 border border-border rounded-md p-6">
      <WalletCards />
      <h3 className="mt-4 font-serif text-2xl">{t("Set up payouts")}</h3>
      <p className="mt-3 text-sm text-muted-foreground">{paymentActivationMessage}</p>
      <Button disabled className="mt-5">
        <LockKeyhole />
        {t("Set up payouts")}
      </Button>
      <p className="mt-4 text-xs text-muted-foreground">
        {t("No funds have been collected or paid out.")}
      </p>
    </section>
  );
}
export function PaymentsLedger() {
  const { t, locale } = useLocale();
  return (
    <section>
      <h2 className="font-serif text-3xl">{t("Payments ledger")}</h2>
      <p className="mt-3 text-sm text-muted-foreground">{paymentActivationMessage}</p>
      <div className="my-7 grid grid-cols-2 gap-6 border-y border-border py-6 sm:grid-cols-4">
        {["Collected GMV", "Encore fees", "Artist payouts", "Refunds"].map((label) => (
          <div key={label}>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-3 font-serif text-3xl">—</p>
          </div>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{t("Payment transactions")}</caption>
          <thead>
            <tr className="border-b border-border">
              {["Booking", "Type", "Amount", "Status", "Date"].map((h) => (
                <th key={h} className="px-3 py-4">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={5} className="py-12 text-center text-muted-foreground">
                {t("No payment transactions. Stripe is not connected.")}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
