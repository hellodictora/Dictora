import { z } from "zod";
export const categories: Record<string, string> = {
  music: "Live music",
  dj: "DJs",
  show: "Performers",
  host: "Hosts & MCs",
  photo: "Photo & video",
  bar: "Mixologists",
  food: "Private chefs",
  planner: "Party planners",
  cabaret: "Cabaret & burlesque",
  magic: "Magicians",
  flowers: "Flower shops",
  valet: "Valet & transport",
  local: "Local businesses",
  weddings: "Weddings",
  agents: "Agents & managers",
};
const money = z.number().min(0).max(1000000);
const text = z.string().trim().min(1).max(4000);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const requestSchema = z.object({
  packageId: z.string().uuid(),
  eventType: text.max(100),
  date,
  time: z.string().regex(/^\d{2}:\d{2}$/),
  guests: z.number().int().min(1).max(10000),
  venue: text.max(500),
  notes: z.string().max(4000).default(""),
  addOns: z
    .array(z.string().max(200))
    .max(30)
    .refine((v) => new Set(v).size === v.length),
});
export const quoteSchema = z.object({
  bookingId: z.string().uuid(),
  artistRate: money,
  encoreFee: money,
  tax: money,
  travel: money,
  notes: z.string().max(4000),
});
export const gigSchema = z.object({
  title: text.max(150),
  eventType: text.max(100),
  date,
  guests: z.number().int().min(1).max(10000),
  venue: text.max(500),
  budget: money,
  categories: z.array(z.string().max(50)).min(1).max(10),
  description: text,
});
export const bidSchema = z.object({
  gigId: z.string().uuid(),
  packageId: z.string().uuid(),
  amount: money,
  message: text,
});
export const reviewSchema = z.object({
  bookingId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  body: text,
  categoryRatings: z.object({
    quality: z.number().int().min(1).max(5),
    communication: z.number().int().min(1).max(5),
    value: z.number().int().min(1).max(5),
  }),
});
export const changeSchema = z.object({
  bookingId: z.string().uuid(),
  kind: z.enum(["change", "cancel"]),
  reason: text,
});
export function packageEstimate(price: number, unit: string, guests: number, addOns: number[]) {
  return price * (unit === "guest" ? guests : 1) + addOns.reduce((sum, value) => sum + value, 0);
}
export function moneyLabel(value: number) {
  const amount = Number.isFinite(value) ? value : 0;
  const whole = Math.round(amount * 100) % 100 === 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** Hours as a count plus a singular or plural unit key. */
export function durationParts(hours: number) {
  if (!Number.isFinite(hours) || hours <= 0) return null;
  const whole = Math.abs(hours - Math.round(hours)) < 0.001;
  const count = whole ? Math.round(hours) : hours;
  return { count, unit: count === 1 ? "hour" : "hours" };
}

export function priceUnitKey(unit: string | null | undefined) {
  if (unit === "guest") return "per guest";
  if (unit === "event") return "per event";
  return "";
}
export function isPastBooking(status: string) {
  return status === "completed" || status === "cancelled";
}
export const neighborhoods: Record<string, [number, number]> = {
  Tremé: [-90.071, 29.973],
  Treme: [-90.071, 29.973],
  Marigny: [-90.054, 29.967],
  Bywater: [-90.034, 29.968],
  "French Quarter": [-90.065, 29.958],
  Uptown: [-90.119, 29.927],
  "Garden District": [-90.085, 29.929],
  "Mid-City": [-90.105, 29.976],
  "Warehouse District": [-90.068, 29.942],
  CBD: [-90.075, 29.951],
  Algiers: [-90.052, 29.944],
  Gentilly: [-90.048, 30.004],
  Lakeview: [-90.111, 30.005],
  "New Orleans": [-90.071, 29.951],
};
export function neighborhoodPoint(name: string) {
  const key = Object.keys(neighborhoods).find((k) => name.toLowerCase().includes(k.toLowerCase()));
  return key ? neighborhoods[key] : undefined;
}
