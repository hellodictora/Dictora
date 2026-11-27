import { useEffect } from "react";
import { useSuspenseQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { accountQuery } from "@/lib/app/queries";
import { marketQuery } from "@/lib/app/marketplace.queries";
import type { z } from "zod";
import {
  requestSchema,
  quoteSchema,
  gigSchema,
  bidSchema,
  reviewSchema,
  changeSchema,
} from "@/lib/app/marketplace";
import { marketplaceAction, generateAcceptedBrief } from "@/lib/app/marketplace.functions";
export function useMarket() {
  const { data: account } = useSuspenseQuery(accountQuery());
  return useSuspenseQuery(marketQuery(account.userId));
}
export function useMarketAction() {
  const call = useServerFn(marketplaceAction);
  const brief = useServerFn(generateAcceptedBrief);
  const cache = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      action: "request" | "quote" | "accept" | "gig" | "bid" | "accept_bid" | "review" | "change";
      payload:
        | z.infer<typeof requestSchema>
        | z.infer<typeof quoteSchema>
        | z.infer<typeof gigSchema>
        | z.infer<typeof bidSchema>
        | z.infer<typeof reviewSchema>
        | z.infer<typeof changeSchema>
        | { bookingId: string }
        | { bidId: string };
    }) => call({ data }),
    onSuccess: async (result, input) => {
      if (input.action === "accept" || input.action === "accept_bid") {
        const id =
          result && typeof result === "object" && !Array.isArray(result) ? result["id"] : undefined;
        if (typeof id === "string")
          void brief({ data: { bookingId: id } })
            .then(() => cache.invalidateQueries({ queryKey: ["encore"] }))
            .catch(() => cache.invalidateQueries({ queryKey: ["encore"] }));
      }
      await cache.invalidateQueries({ queryKey: ["encore"] });
    },
  });
}
export function useMarketplaceRealtime(userId: string) {
  const cache = useQueryClient();
  useEffect(() => {
    const channel = supabase.channel(
      `encore-market-${userId}-${Math.random().toString(36).slice(2)}`,
    );
    for (const table of ["messages", "notifications", "bookings", "bids"])
      channel.on("postgres_changes", { event: "*", schema: "public", table }, () => {
        void cache.invalidateQueries({ queryKey: ["encore", userId] });
      });
    channel.subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [cache, userId]);
}
