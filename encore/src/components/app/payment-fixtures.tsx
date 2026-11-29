import { useEffect, useState } from "react";
import { paymentCases } from "@/lib/app/booking-payment";
import { useLocale } from "@/lib/app/locale";

/** Stripe is not connected. These cards replay signed test events, not charges. */
export function PaymentFixtures({ view }: { view: "guest" | "artist" }) {
  const { t } = useLocale();
  const cases = paymentCases();
  return (
    <div className="mt-8 space-y-8">
      <p className="max-w-2xl break-words text-sm text-muted-foreground">
        {t("Test transaction. Stripe is not connected, so this is not a charge.")}
      </p>
      {cases.map((item) => (
        <section key={item.id} data-payment-case={item.id} className="min-w-0 border-t border-border pt-5">
          <h2 className="font-serif text-3xl">{t(item.title)}</h2>
          <p className="mt-2 break-words text-sm">Harbor Light Quartet</p>
          <p className="text-sm">Saturday, June 12, 2027</p>
          <p className="text-sm">6:00 PM–8:00 PM Central Time</p>
          <dl className="mt-4 grid gap-2 text-sm">
            <Fact label="Deposit" value={item.before.deposit} />
            <Fact label="Currency" value={item.before.currency} />
            <Fact label="Balance due" value={item.before.balance} />
            <Fact label="Due date" value={item.before.dueDate} />
          </dl>
          {item.pending ? (
            <p data-payment-pending={item.id} className="mt-4 break-words text-sm">
              {t(
                item.id === "expired"
                  ? "Before the refund is confirmed"
                  : item.id === "declined"
                    ? "Reopen checkout"
                    : "Before the provider event",
              )}
              {" · "}
              {t(view === "artist" ? item.pending.artist : item.pending.guest)}
            </p>
          ) : null}
          <p
            data-payment-outcome={item.id}
            className="mt-3 break-words text-sm font-medium"
          >
            {t(view === "artist" ? item.result.artist : item.result.guest)}
          </p>
          <p data-payment-calendar={item.id} className="mt-1 text-sm">
            {t("Calendar")} · {t(item.result.calendar)}
          </p>
          {item.otherCalendar ? (
            <p className="mt-1 break-words text-sm">{t("The other booking stays reserved.")}</p>
          ) : null}
          {item.result.receipt ? (
            <p data-payment-receipt={item.id} className="mt-3 break-words text-sm">
              {t("Receipt")} · {t("Deposit")} {item.result.deposit} · {t("Currency")} {item.result.currency} ·{" "}
              {t("Balance due")} {item.result.balance} · {t("Due date")} {item.result.dueDate}
            </p>
          ) : null}
        </section>
      ))}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  const { t } = useLocale();
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{t(label)}</dt>
      <dd className="break-words">{value}</dd>
    </div>
  );
}

export function usePaymentFixtures() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    setEnabled(window.location.hash === "#payment-fixtures");
  }, []);
  return enabled;
}
