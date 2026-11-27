import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import {
  requestSchema,
  quoteSchema,
  gigSchema,
  bidSchema,
  reviewSchema,
  changeSchema,
} from "./marketplace";
import type { Json } from "@/integrations/supabase/types";
import { maskContact, paidOnEncore } from "./profit";
export const getMarketplace = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabasePublicConfigured, sampleMarket } = await import("./sample-catalog");
    if (!supabasePublicConfigured()) return sampleMarket();
    const db = context.supabase;
    const { allQueryRows } = await import("./pagination.server");
    const [
      bookings,
      gigs,
      bids,
      threads,
      members,
      messages,
      notifications,
      reviews,
      changes,
      wishlists,
      items,
      availability,
    ] = await Promise.all([
      allQueryRows(
        db
          .from("bookings")
          .select("*,artists(id,slug,stage_name,user_id,media),packages(name,inclusions)")
          .order("created_at", { ascending: false })
          .order("id"),
      ),
      allQueryRows(
        db.from("gigs").select("*").order("created_at", { ascending: false }).order("id"),
      ),
      allQueryRows(
        db
          .from("bids")
          .select("*,artists(stage_name,slug,rating,verified),packages(name,inclusions)")
          .order("created_at", { ascending: false })
          .order("id"),
      ),
      allQueryRows(
        db
          .from("message_threads")
          .select("*")
          .order("created_at", { ascending: false })
          .order("id"),
      ),
      allQueryRows(db.from("thread_members").select("*").order("thread_id").order("user_id")),
      db.rpc("encore_safe_messages"),
      allQueryRows(
        db.from("notifications").select("*").order("created_at", { ascending: false }).order("id"),
      ),
      allQueryRows(db.from("reviews").select("*").order("id")),
      allQueryRows(db.from("booking_change_requests").select("*").order("id")),
      allQueryRows(db.from("wishlists").select("*").order("created_at").order("id")),
      allQueryRows(db.from("wishlist_items").select("*").order("wishlist_id").order("artist_id")),
      allQueryRows(
        db.from("availability").select("id,artist_id,starts_at,ends_at,state").order("id"),
      ),
    ]);
    if (
      [
        bookings,
        gigs,
        bids,
        threads,
        members,
        messages,
        notifications,
        reviews,
        changes,
        wishlists,
        items,
        availability,
      ].some((r) => r.error)
    )
      throw new Error("Your marketplace activity could not load. Please try again.");
    return {
      userId: context.userId,
      bookings: bookings.data || [],
      gigs: gigs.data || [],
      bids: bids.data || [],
      threads: threads.data || [],
      members: members.data || [],
      messages: (messages.data || []).map((m) => ({
        ...m,
        body: paidOnEncore(
          bookings.data?.find(
            (b) => b.id === threads.data?.find((t) => t.id === m.thread_id)?.booking_id,
          )?.status || "",
        )
          ? m.body
          : maskContact(m.body),
      })),
      notifications: notifications.data || [],
      reviews: reviews.data || [],
      changes: changes.data || [],
      wishlists: wishlists.data || [],
      items: items.data || [],
      availability: availability.data || [],
    };
  });
const actionSchemas = {
  request: requestSchema,
  quote: quoteSchema,
  accept: z.object({ bookingId: z.string().uuid() }),
  gig: gigSchema,
  bid: bidSchema,
  accept_bid: z.object({ bidId: z.string().uuid() }),
  review: reviewSchema,
  change: changeSchema,
};
export const marketplaceAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const base = z
      .object({
        action: z.enum([
          "request",
          "quote",
          "accept",
          "gig",
          "bid",
          "accept_bid",
          "review",
          "change",
        ]),
        payload: z.unknown(),
      })
      .parse(input);
    return { action: base.action, payload: actionSchemas[base.action].parse(base.payload) };
  })
  .handler(async ({ context, data }) => {
    const result = await context.supabase.rpc("encore_marketplace", {
      _action: data.action,
      _data: data.payload as Json,
    });
    if (result.error)
      throw new Error(
        result.error.message.includes("duplicate")
          ? "This action has already been submitted."
          : result.error.message,
      );
    return result.data;
  });
export const saveWishlist = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ name: z.string().trim().min(1).max(100) }))
  .handler(async ({ context, data }) => {
    const result = await context.supabase
      .from("wishlists")
      .insert({ user_id: context.userId, name: data.name })
      .select()
      .single();
    if (result.error) throw new Error("Your list could not be created.");
    return result.data;
  });
export const heartArtist = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({ wishlistId: z.string().uuid(), artistId: z.string().uuid(), saved: z.boolean() }),
  )
  .handler(async ({ context, data }) => {
    const result = data.saved
      ? await context.supabase
          .from("wishlist_items")
          .upsert({ wishlist_id: data.wishlistId, artist_id: data.artistId })
      : await context.supabase
          .from("wishlist_items")
          .delete()
          .eq("wishlist_id", data.wishlistId)
          .eq("artist_id", data.artistId);
    if (result.error) throw new Error("Your saved artists could not be updated.");
    return { ok: true };
  });
export const sendMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      threadId: z.string().uuid(),
      token: z.string().uuid(),
      body: z.string().trim().min(1).max(16000),
    }),
  )
  .handler(async ({ context, data }) => {
    const result = await context.supabase.rpc("encore_safe_message", {
      _thread: data.threadId,
      _token: data.token,
      _body: data.body,
    });
    if (result.error) {
      if (result.error.message.includes("Slow down"))
        throw new Error("Slow down. Please wait before sending another message.");
      throw new Error("Your message was not sent. Please retry.");
    }
    return result.data;
  });
export const markThreadRead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ threadId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const result = await context.supabase
      .from("thread_members")
      .update({ last_read_at: new Date().toISOString() })
      .eq("thread_id", data.threadId)
      .eq("user_id", context.userId);
    if (result.error) throw new Error("Read status could not update.");
    return { ok: true };
  });
export const readNotifications = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const result = await context.supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", context.userId)
      .is("read_at", null);
    if (result.error) throw new Error("Notifications could not update.");
    return { ok: true };
  });
export const generateAcceptedBrief = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ bookingId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const b = await context.supabase
      .from("bookings")
      .select("client_id,status")
      .eq("id", data.bookingId)
      .single();
    if (
      !b.data ||
      b.data.client_id !== context.userId ||
      !["contract_pending", "attorney_review"].includes(b.data.status)
    )
      throw new Error("Accepted participant booking required.");
    const { enforceRateLimit } = await import("../rate-limit.server");
    await enforceRateLimit("ai", context.userId);
    const { prepareAcceptedBrief } = await import("./attorney-brief.server");
    await prepareAcceptedBrief(context.supabase, data.bookingId, process.env["NVIDIA_API_KEY"]);
    return { ok: true };
  });
