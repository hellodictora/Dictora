import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { profitSchemas } from "./profit";
import type { Json } from "@/integrations/supabase/types";
export const getProfit = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const { allQueryRows } = await import("./pagination.server");
    const due = await db.rpc("encore_due_reminders");
    if (due.error) throw new Error("Your event reminders could not load.");
    const [
      events,
      lines,
      bundles,
      companies,
      members,
      partners,
      interest,
      pro,
      reminders,
      policy,
      roles,
      vip,
    ] = await Promise.all([
      allQueryRows(
        db.from("encore_events").select("*").order("created_at", { ascending: false }).order("id"),
      ),
      allQueryRows(db.from("encore_event_lines").select("*").order("id")),
      allQueryRows(db.from("encore_bundles").select("*").order("id")),
      allQueryRows(db.from("encore_companies").select("*").order("id")),
      allQueryRows(
        db.from("encore_company_members").select("*").order("company_id").order("user_id"),
      ),
      allQueryRows(
        db.from("encore_partners").select("id,name,kind,code,listing,price,published").order("id"),
      ),
      allQueryRows(db.from("encore_plan_interest").select("*").order("user_id").order("plan")),
      allQueryRows(db.from("encore_pro_entitlements").select("*").order("artist_id")),
      allQueryRows(db.from("encore_reminders").select("*").order("id")),
      db
        .from("pricing_policy")
        .select(
          "client_service_percent,artist_fee_percent,pro_artist_fee_percent,instant_payout_percent,minimum_fee,processing_percent,processing_flat,profit_enabled,attorney_billing,counsel_confirmed",
        )
        .maybeSingle(),
      db.from("user_roles").select("role").eq("user_id", context.userId),
      db.from("vip_memberships").select("tier,perks,expires_at").eq("user_id", context.userId),
    ]);
    if (
      [
        events,
        lines,
        bundles,
        companies,
        members,
        partners,
        interest,
        pro,
        reminders,
        policy,
        roles,
        vip,
      ].some((r) => r.error)
    )
      throw new Error("Your event workspace could not load. Please try again.");
    const ops = roles.data?.some((r) => r.role === "ops") || false;
    const insight = ops ? await db.rpc("encore_profit_report") : null;
    if (insight?.error) throw new Error("Your operations report could not load.");
    return {
      userId: context.userId,
      events: events.data || [],
      lines: lines.data || [],
      bundles: bundles.data || [],
      companies: companies.data || [],
      members: members.data || [],
      partners: partners.data || [],
      interest: interest.data || [],
      pro: pro.data || [],
      reminders: reminders.data || [],
      policy: policy.data,
      roles: (roles.data || []).map((r) => r.role),
      vip: vip.data || [],
      report: insight?.data || null,
    };
  });
export const profitAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const base = z
      .object({
        action: z.enum([
          "event_save",
          "event_request",
          "book_again",
          "bundle_save",
          "bundle_publish",
          "interest",
          "company_create",
          "company_member",
          "company_remove",
          "company_approve",
          "partner_save",
          "partner_update",
          "profit_policy",
          "reminder",
          "reminder_update",
        ]),
        payload: z.unknown(),
      })
      .parse(input);
    return { action: base.action, payload: profitSchemas[base.action].parse(base.payload) };
  })
  .handler(async ({ context, data }) => {
    const result = await context.supabase.rpc("encore_profit", {
      _action: data.action,
      _data: data.payload as Json,
    });
    if (result.error)
      throw new Error(
        result.error.message.includes("Slow down")
          ? "Slow down. Please wait before saving more changes."
          : result.error.message,
      );
    return result.data;
  });
export const acceptCompany = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const r = await context.supabase.rpc("encore_accept_company", { c: data.id });
    if (r.error) throw new Error("Your invitation could not be accepted.");
    return { ok: true };
  });
