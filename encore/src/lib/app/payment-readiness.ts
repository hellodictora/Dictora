export const paymentMethods = [
  { id: "card", label: "Cards", processor: "stripe" },
  { id: "apple_pay", label: "Apple Pay", processor: "stripe" },
  { id: "google_pay", label: "Google Pay", processor: "stripe" },
  { id: "link", label: "Link", processor: "stripe" },
  { id: "ach", label: "ACH bank transfer", processor: "stripe" },
  { id: "cash_app", label: "Cash App Pay", processor: "stripe" },
  { id: "bnpl", label: "Buy now, pay later", processor: "stripe" },
  { id: "paypal", label: "PayPal", processor: "paypal" },
  { id: "venmo", label: "Venmo", processor: "paypal" },
  { id: "usd_transfer", label: "USD transfer · approved invoices", processor: "manual" },
] as const;
export const paymentReadiness = (id: string) => ({
  enabled: false,
  state: id === "paypal" || id === "venmo" ? "credentials_pending" : "activation_pending",
  message:
    id === "paypal" || id === "venmo"
      ? "PayPal/Venmo credentials and eligibility pending"
      : "Activates when Stripe is connected",
});
