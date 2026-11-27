import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { aiInputSchema } from "./encore-ai";
import { callNvidia, NVIDIA_CONFIG } from "./nvidia.server";

export const generateEncoreDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => aiInputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { enforceRateLimit } = await import("./rate-limit.server");
    await enforceRateLimit("ai", context.userId);
    return callNvidia(data, process.env["NVIDIA_API_KEY"]);
  });

export const getNvidiaConfiguration = createServerFn({ method: "GET" }).handler(async () => ({
  configured: Boolean(process.env["NVIDIA_API_KEY"]),
  model: NVIDIA_CONFIG.model,
}));
