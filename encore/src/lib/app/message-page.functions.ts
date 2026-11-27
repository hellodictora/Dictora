import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
export const getMessagePage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      threadId: z.string().uuid(),
      before: z
        .object({ time: z.string().datetime({ offset: true }), id: z.string().uuid() })
        .optional(),
    }),
  )
  .handler(async ({ context, data }) => {
    const r = await context.supabase.rpc("encore_message_page", {
      _thread: data.threadId,
      ...(data.before ? { _before: data.before.time, _before_id: data.before.id } : {}),
    });
    if (r.error) throw new Error("Messages unavailable.");
    const items = (r.data ?? []).slice(0, 50);
    const last = items.at(-1);
    return {
      items,
      next: (r.data?.length ?? 0) > 50 && last ? { time: last.created_at, id: last.id } : null,
    };
  });
