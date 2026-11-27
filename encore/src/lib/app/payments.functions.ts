import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
export const getPaymentReadiness = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [ledger, ops] = await Promise.all([
      context.supabase
        .from("encore_payment_ledger")
        .select("id,processor,method,purpose,state,amount_cents,currency,created_at")
        .order("created_at", { ascending: false })
        .limit(100),
      context.supabase.rpc("has_role", { _user_id: context.userId, _role: "ops" }),
    ]);
    if (ledger.error || ops.error) throw new Error("Payment records unavailable.");
    return { ledger: ledger.data, isOps: Boolean(ops.data) };
  });
