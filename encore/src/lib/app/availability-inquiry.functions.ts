import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import type { Json } from "@/integrations/supabase/types";
import { requestSchema } from "./marketplace";

const inquirySchema = requestSchema.extend({
  artistId: z.string().uuid(),
  inquiryKey: z.string().uuid(),
});

export const submitAvailabilityInquiry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(inquirySchema)
  .handler(async ({ context, data }) => {
    const result = await context.supabase.rpc("encore_availability_inquiry", {
      _data: data as Json,
    });
    if (result.error) throw new Error(result.error.message);
    const saved = result.data;
    if (!saved || typeof saved !== "object" || Array.isArray(saved) || saved["accepted"] !== true)
      throw new Error("The request was not accepted.");
    return {
      id: String(saved["id"] || ""),
      accepted: true,
      duplicate: saved["duplicate"] === true,
      notified: saved["notified"] === true,
      artistName: typeof saved["artistName"] === "string" ? saved["artistName"] : "",
      date: typeof saved["date"] === "string" ? saved["date"] : "",
      guests: Number(saved["guests"]),
      href: "/app/bookings",
    };
  });
