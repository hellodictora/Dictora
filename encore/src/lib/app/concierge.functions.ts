import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { aiInputSchema } from "@/lib/encore-ai";
import { callNvidia } from "@/lib/nvidia.server";
export const generateMarketplaceDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(aiInputSchema)
  .handler(async ({ context, data }) => {
    const { enforceRateLimit } = await import("../rate-limit.server");
    await enforceRateLimit("ai", context.userId);
    const catalog = await context.supabase
      .from("artists")
      .select("id,slug,stage_name,category,neighborhood,bio,packages(name,price,price_unit)")
      .eq("published", true);
    if (catalog.error) throw new Error("The live artist catalog could not load.");
    const projection = catalog.data.map((a) => ({
      id: a.id,
      slug: a.slug,
      name: a.stage_name,
      category: a.category,
      neighborhood: a.neighborhood,
      bio: a.bio,
      packages: a.packages,
    }));
    const input =
      data.task === "booking"
        ? {
            ...data,
            context: `${data.context || ""}\nReturn up to three complementary preliminary catalog artist matches across relevant categories, avoiding already selected artists when supplied. Use each exact stage name and explain the fit; then ask essential follow-up questions. Drafts only: never book, hold dates or promise availability.`,
          }
        : data;
    const result = await callNvidia(input, process.env["NVIDIA_API_KEY"], fetch, projection);
    const matches =
      result.ok && data.task === "booking"
        ? catalog.data
            .filter((a) => result.text.toLowerCase().includes(a.stage_name.toLowerCase()))
            .slice(0, 3)
            .map((a) => ({ slug: a.slug, name: a.stage_name }))
        : [];
    return { ...result, matches };
  });
