export interface PricingPolicy {
  fee_percent: number | null;
  flat_fee: number | null;
  tax_percent: number | null;
  deposit_percent: number | null;
  travel_rule: string | null;
  confirmed: boolean;
  profit_enabled?: boolean;
  client_service_percent?: number | null;
  minimum_fee?: number | null;
  artist_fee_percent?: number | null;
  attorney_fee?: number | null;
}
const cents = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export function policyEstimate(rate: number, policy: PricingPolicy | null | undefined) {
  const fee = policy?.profit_enabled
    ? policy.client_service_percent != null
      ? Math.max(cents((rate * policy.client_service_percent) / 100), policy.minimum_fee ?? 0)
      : null
    : policy?.fee_percent != null && policy.flat_fee != null
      ? cents((rate * policy.fee_percent) / 100 + policy.flat_fee)
      : null;
  const rule = policy?.travel_rule?.trim().toLowerCase();
  const travel =
    rule && /^flat:\d+(\.\d{1,2})?$/.test(rule)
      ? Number(rule.slice(5))
      : rule && ["none", "included", "no travel charge"].includes(rule)
        ? 0
        : null;
  const tax =
    policy?.tax_percent != null && fee != null && (policy.profit_enabled || travel != null)
      ? cents(
          ((policy.profit_enabled ? fee : rate + fee + (travel ?? 0)) * policy.tax_percent) / 100,
        )
      : null;
  const total =
    policy?.confirmed && fee != null && tax != null && travel != null
      ? cents(rate + fee + tax + travel)
      : null;
  const deposit =
    total != null && policy?.deposit_percent != null
      ? cents((total * policy.deposit_percent) / 100)
      : null;
  const subtotal = fee == null ? null : cents(rate + fee);
  const provisionalDeposit =
    subtotal != null && policy?.deposit_percent != null
      ? cents((subtotal * policy.deposit_percent) / 100)
      : null;
  const artistFee =
    policy?.artist_fee_percent == null ? null : cents((rate * policy.artist_fee_percent) / 100);
  const provisionalPayout = artistFee == null ? null : cents(rate - artistFee);
  return {
    rate,
    fee,
    travel,
    tax,
    total,
    deposit,
    subtotal,
    provisionalDeposit,
    artistFee,
    provisionalPayout,
  };
}
export function bookingEstimate(
  booking: {
    artist_rate: number;
    encore_fee: number;
    artist_service_fee: number;
    artist_net_payout: number | null;
    total: number | null;
    pricing_ready: boolean;
    pricing_snapshot?: unknown;
  },
  policy: PricingPolicy | null | undefined,
) {
  const snapshot = booking.pricing_snapshot;
  const s =
    snapshot && typeof snapshot === "object" && !Array.isArray(snapshot)
      ? (snapshot as Record<string, unknown>)
      : null;
  const q = policyEstimate(
    booking.artist_rate,
    s
      ? {
          ...policy,
          fee_percent: null,
          flat_fee: null,
          tax_percent: typeof s["taxPercent"] === "number" ? s["taxPercent"] : null,
          deposit_percent: typeof s["depositPercent"] === "number" ? s["depositPercent"] : null,
          travel_rule: typeof s["travelRule"] === "string" ? s["travelRule"] : null,
          confirmed: booking.pricing_ready,
          profit_enabled: true,
          client_service_percent:
            typeof s["clientPercent"] === "number" ? s["clientPercent"] : null,
          artist_fee_percent: typeof s["artistPercent"] === "number" ? s["artistPercent"] : null,
          minimum_fee: typeof s["minimumFee"] === "number" ? s["minimumFee"] : null,
        }
      : policy,
  );
  return {
    ...q,
    fee: booking.encore_fee,
    subtotal: cents(booking.artist_rate + booking.encore_fee),
    artistFee: booking.artist_service_fee,
    provisionalPayout: booking.artist_net_payout ?? q.provisionalPayout,
    total: booking.pricing_ready ? booking.total : null,
  };
}
export function chicagoDate(value: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}
export function availableOnDate(
  slots: { starts_at: string; ends_at: string; state: string }[],
  date: string,
) {
  const matches = slots.filter(
    (v) =>
      chicagoDate(v.starts_at) <= date &&
      chicagoDate(new Date(new Date(v.ends_at).getTime() - 1).toISOString()) >= date,
  );
  return (
    matches.some((v) => v.state === "available") &&
    !matches.some((v) => v.state === "blocked" || v.state === "booked")
  );
}
