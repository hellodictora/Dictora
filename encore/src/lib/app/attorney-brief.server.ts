import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { callNvidia } from "@/lib/nvidia.server";
// Called once after an authorized acceptance. A durable lease deduplicates requests.
export async function prepareAcceptedBrief(
  db: SupabaseClient<Database>,
  bookingId: string,
  key: string | undefined,
) {
  const c = await db
    .from("contracts")
    .select("id,current_version")
    .eq("booking_id", bookingId)
    .maybeSingle();
  if (!c.data) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const lease = await supabaseAdmin
    .from("contracts")
    .update({ brief_lease_until: new Date(Date.now() + 90000).toISOString() })
    .eq("id", c.data.id)
    .is("brief_lease_until", null)
    .is("attorney_brief", null)
    .is("brief_error", null)
    .select("id")
    .maybeSingle();
  if (!lease.data) return;
  try {
    const v = await db
      .from("contract_versions")
      .select("body")
      .eq("contract_id", c.data.id)
      .eq("version", c.data.current_version)
      .single();
    if (!v.data) throw new Error("Contract version unavailable");
    const result = await callNvidia(
      {
        task: "attorney",
        prompt:
          "Prepare a draft review brief for this accepted booking. Highlight missing terms; counsel must review.",
        context: v.data.body,
      },
      key,
    );
    await supabaseAdmin
      .from("contracts")
      .update(
        result.ok
          ? { attorney_brief: result.text, brief_error: null }
          : {
              brief_error:
                result.error || "Automatic brief unavailable. Counsel can retry manually.",
            },
      )
      .eq("id", c.data.id)
      .eq("current_version", c.data.current_version);
  } catch {
    await supabaseAdmin
      .from("contracts")
      .update({
        brief_error:
          "Automatic brief unavailable. The contract can proceed; counsel can retry manually.",
      })
      .eq("id", c.data.id)
      .eq("current_version", c.data.current_version);
  }
}
