import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";

export const rateScope = z.enum([
  "auth",
  "messaging",
  "bids",
  "gigs",
  "ai",
  "anonymous",
  "uploads",
]);
export const SLOW_DOWN = "Slow down. Please wait a moment before trying again.";
export async function enforceRateLimit(scope: z.infer<typeof rateScope>, userId?: string) {
  // Never accept forwarded IP or a caller-supplied identity. Unknown edge identity
  // shares a conservative bucket instead of allowing unrestricted requests.
  const identity = userId || getRequestHeader("cf-connecting-ip") || "unknown-edge";
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(identity));
  const subject = Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, "0")).join(
    "",
  );
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const result = await supabaseAdmin.rpc("encore_take_limit", { _scope: scope, _subject: subject });
  const parsed = z.object({ allowed: z.boolean(), retryAfter: z.number() }).safeParse(result.data);
  if (result.error || !parsed.success)
    throw new Error("Safety checks are temporarily unavailable. Please try again later.");
  if (!parsed.data.allowed)
    throw new Error(`${SLOW_DOWN} Try again in ${parsed.data.retryAfter} seconds.`);
}
