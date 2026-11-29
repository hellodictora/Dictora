import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import type { Json } from "@/integrations/supabase/types";

const confirmSchema = z.object({
  bookingId: z.string().uuid(),
  token: z.string().uuid(),
  start: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  end: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  timeZone: z.string().trim().min(1).max(64).default("America/Chicago"),
});

export const confirmBookingTime = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(confirmSchema)
  .handler(async ({ context, data }) => {
    const result = await context.supabase.rpc("encore_confirm_booking", {
      _data: {
        bookingId: data.bookingId,
        token: data.token,
        start: data.start ?? null,
        end: data.end ?? null,
        timeZone: data.timeZone,
      } as Json,
    });
    if (result.error) throw new Error(result.error.message);
    const saved = result.data;
    if (!saved || typeof saved !== "object" || Array.isArray(saved) || typeof saved["id"] !== "string") {
      throw new Error("The booking was not confirmed.");
    }
    const outcome = saved["outcome"];
    return {
      id: saved["id"],
      outcome:
        outcome === "confirmed" || outcome === "same" || outcome === "needs-time" || outcome === "taken" || outcome === "not-ready"
          ? outcome
          : "not-ready",
      message: typeof saved["message"] === "string" ? saved["message"] : "",
      action: saved["action"] === "request-another-time" ? "request-another-time" : null,
    };
  });
