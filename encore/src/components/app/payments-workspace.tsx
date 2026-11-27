import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CreditCard, WalletCards, Landmark, LockKeyhole, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { paymentMethods, paymentReadiness } from "@/lib/app/payment-readiness";
import { paymentsQuery } from "@/lib/app/payments.queries";
import { accountQuery } from "@/lib/app/queries";
import { useAppRole } from "./shell";
export function PaymentsWorkspace() {
  const { role } = useAppRole();
  const [view, setView] = useState(
    role === "artist" ? "payouts" : role === "ops" ? "ledger" : "methods",
  );
  const { data: account } = useSuspenseQuery(accountQuery());
  const { data } = useSuspenseQuery(paymentsQuery(account.userId));
  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <p className="text-sm text-muted-foreground">Encore / Payments</p>
      <h1 className="mt-2 font-serif text-4xl">Payments & wallet</h1>
      <p className="my-5 text-sm text-muted-foreground">
        Activates when Stripe is connected. No funds collected or paid out.
      </p>
      <div role="tablist" aria-label="Payment views" className="mb-6 flex flex-wrap gap-2">
        {[
          ["methods", "Payment methods"],
          ["wallet", "Wallet"],
          ["payouts", "Artist payouts"],
          ["invoices", "Corporate invoices"],
          ...(data.isOps ? [["ledger", "Ledger"]] : []),
        ].map(([key, label]) => (
          <Button
            key={key}
            role="tab"
            aria-selected={view === key}
            variant={view === key ? "secondary" : "ghost"}
            onClick={() => {
              if (key) setView(key);
            }}
          >
            {label}
          </Button>
        ))}
      </div>
      {view === "methods" && (
        <section>
          <h2 className="font-serif text-2xl">Payment methods</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {paymentMethods.map((m) => (
              <article key={m.id} className="rounded-md border border-border p-5">
                <CreditCard className="size-5" />
                <h3 className="mt-3 font-medium">{m.label}</h3>
                <p className="my-3 text-sm text-muted-foreground">
                  {paymentReadiness(m.id).message}
                </p>
                <Button disabled variant="outline">
                  <LockKeyhole className="size-4" />
                  {m.label}
                </Button>
                <p className="mt-3 text-xs text-muted-foreground">
                  Availability, limits and settlement depend on eligibility. No surcharge
                  configured.
                </p>
              </article>
            ))}
          </div>
        </section>
      )}
      {view === "wallet" && (
        <section>
          <WalletCards />
          <h2 className="mt-4 font-serif text-2xl">Your wallet</h2>
          <p className="my-4 text-muted-foreground">No saved cards or bank accounts.</p>
          <div className="flex flex-wrap gap-3">
            <Button disabled>Add card</Button>
            <Button disabled variant="outline">
              Add bank account
            </Button>
          </div>
          <p className="mt-4 text-sm">
            Activates when Stripe is connected. Card and bank details will never be entered or
            stored here before secure processor setup.
          </p>
        </section>
      )}
      {view === "payouts" && (
        <section>
          <Landmark />
          <h2 className="mt-4 font-serif text-2xl">Artist payout settings</h2>
          <p className="my-4">Bank/debit eligibility and payout schedule pending setup.</p>
          <div className="flex flex-wrap gap-3">
            <Button disabled>Set up payouts</Button>
            <Button disabled variant="outline">
              Standard payout
            </Button>
            <Button disabled variant="outline">
              Instant payout · fee pending
            </Button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            Activates when Stripe is connected. No destination, schedule or fee has been assumed.
          </p>
        </section>
      )}
      {view === "invoices" && (
        <section>
          <Receipt />
          <h2 className="mt-4 font-serif text-2xl">Corporate invoices</h2>
          <p className="my-4 text-muted-foreground">
            No issued invoices. Net-30 requires ops approval.
          </p>
          <Button disabled>Create invoice</Button>
          <p className="mt-4 text-sm">
            ACH/USD transfer and invoice collection activate after payment setup and approved credit
            terms.
          </p>
        </section>
      )}
      {view === "ledger" && data.isOps && (
        <section>
          <h2 className="font-serif text-2xl">Method-aware ledger</h2>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  {["Processor", "Method", "Purpose", "State", "USD"].map((h) => (
                    <th key={h} className="p-3">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.ledger.map((r) => (
                  <tr key={r.id} className="border-t border-border">
                    <td className="p-3">{r.processor}</td>
                    <td className="p-3">{r.method}</td>
                    <td className="p-3">{r.purpose}</td>
                    <td className="p-3">{r.state}</td>
                    <td className="p-3">
                      {r.amount_cents == null ? "pending" : (r.amount_cents / 100).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!data.ledger.length && (
            <p className="py-6 text-muted-foreground">
              No payment records. Nothing has been charged, refunded or paid out.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
