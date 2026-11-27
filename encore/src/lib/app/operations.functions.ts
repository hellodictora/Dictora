import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { operationSchema, governanceSchema, scrubSupportContext } from "./operations";
import type { Json } from "@/integrations/supabase/types";
export const operationsAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(operationSchema)
  .handler(async ({ context, data }) => {
    const { enforceRateLimit } = await import("@/lib/rate-limit.server");
    await enforceRateLimit("messaging", context.userId);
    const r = await context.supabase.rpc("encore_operations_action", {
      _action: data.action,
      _data: data.data as Json,
    });
    if (r.error)
      throw new Error("This action could not be completed. Check your access and the case status.");
    return r.data;
  });
export const getOperations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const [cases, events, blocks, policy, bookings, roles, outcomes, artists] = await Promise.all([
      db
        .from("encore_operations_cases")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id")
        .limit(100),
      db
        .from("encore_case_events")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
      db.from("encore_user_blocks").select("*"),
      db.from("encore_operations_policy").select("values").maybeSingle(),
      db
        .from("bookings")
        .select(
          "id,event_type,event_date,status,client_id,artist_id,venue,artists(stage_name,user_id)",
        )
        .order("event_date")
        .limit(100),
      db.rpc("has_role", { _user_id: context.userId, _role: "ops" }),
      db
        .from("encore_case_outcomes")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      db
        .from("artists")
        .select("id,stage_name,category")
        .eq("published", true)
        .not("user_id", "is", null)
        .order("stage_name")
        .limit(200),
    ]);
    if (
      cases.error ||
      events.error ||
      blocks.error ||
      policy.error ||
      bookings.error ||
      roles.error ||
      outcomes.error ||
      artists.error
    )
      throw new Error("Event support could not load.");
    const reviews = await db
      .from("encore_risk_reviews")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (reviews?.error) throw new Error("Reviewed signals unavailable.");
    const [scores, appeals, sanctions] = await Promise.all([
      db.from("encore_account_scores").select("*").limit(200),
      db
        .from("encore_score_appeals")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      db
        .from("encore_account_sanctions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);
    if (scores.error || appeals.error || sanctions.error)
      throw new Error("Account reviews unavailable.");
    return {
      userId: context.userId,
      isOps: Boolean(roles.data),
      cases: cases.data,
      events: events.data,
      blocks: blocks.data,
      policy: policy.data?.values ?? {},
      bookings: bookings.data,
      reviews: reviews?.data ?? [],
      outcomes: outcomes.data ?? [],
      replacementArtists: artists.data ?? [],
      scores: scores.data,
      appeals: appeals.data,
      sanctions: sanctions.data,
    };
  });
export const governanceAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(governanceSchema)
  .handler(async ({ context, data }) => {
    const r = await context.supabase.rpc("encore_governance", {
      _action: data.action,
      _data: data.data as Json,
    });
    if (r.error)
      throw new Error(
        "Review not saved. Check the evidence, approval policy and your account permissions.",
      );
    return r.data;
  });
export const draftSupportReply = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ caseId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "ops" });
    if (!role.data) throw new Error("Operations access required.");
    const r = await context.supabase
      .from("encore_operations_cases")
      .select("kind,subject,description")
      .eq("id", data.caseId)
      .single();
    if (!r.data) throw new Error("Ticket unavailable.");
    const { enforceRateLimit } = await import("@/lib/rate-limit.server");
    await enforceRateLimit("ai", context.userId);
    const { callNvidia } = await import("@/lib/nvidia.server");
    return callNvidia(
      {
        task: "bookings",
        prompt:
          "Draft a compassionate support reply to this Encore ticket. Do not promise refunds, cover, penalties, SLA times, or perform actions. Policies are pending. Draft only.",
        context: scrubSupportContext(JSON.stringify(r.data)),
      },
      process.env["NVIDIA_API_KEY"],
    );
  });
export const caseEvidencePack = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ caseId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const c = await context.supabase
      .from("encore_operations_cases")
      .select("*")
      .eq("id", data.caseId)
      .single();
    if (c.error || !c.data) throw new Error("Case unavailable.");
    const events = await context.supabase
      .from("encore_case_events")
      .select("*")
      .eq("case_id", data.caseId)
      .order("created_at");
    if (events.error) throw new Error("Evidence unavailable.");
    const logged = await context.supabase.rpc("encore_operations_action", {
      _action: "evidence",
      _data: { caseId: data.caseId, note: "Evidence pack inspected and exported" },
    });
    if (logged.error) throw new Error("Evidence inspection could not be recorded.");
    if (!c.data.booking_id)
      return {
        case: c.data,
        events: events.data,
        booking: null,
        contracts: [],
        disputes: [],
        evidence: [],
        timeline: [],
      };
    const id = c.data.booking_id;
    const [booking, contracts, disputes, timeline] = await Promise.all([
      context.supabase
        .from("bookings")
        .select("id,event_type,event_date,status,venue,pricing_snapshot")
        .eq("id", id)
        .single(),
      context.supabase
        .from("contracts")
        .select("id,current_version,review_status")
        .eq("booking_id", id),
      context.supabase.from("disputes").select("*").eq("booking_id", id),
      context.supabase.from("encore_event_day_updates").select("*").eq("booking_id", id),
    ]);
    if (booking.error || contracts.error || disputes.error || timeline.error)
      throw new Error("Booking evidence unavailable.");
    const contractIds = contracts.data.map((c) => c.id);
    const [versions, signatures] = contractIds.length
      ? await Promise.all([
          context.supabase.from("contract_versions").select("*").in("contract_id", contractIds),
          context.supabase
            .from("contract_signatures")
            .select("id,contract_id,version,user_id,typed_name,consent,signed_at,ip_source")
            .in("contract_id", contractIds),
        ])
      : [
          { data: [], error: null },
          { data: [], error: null },
        ];
    if (versions.error || signatures.error) throw new Error("Contract evidence unavailable.");
    const ids = disputes.data.map((d) => d.id);
    const evidence = ids.length
      ? await context.supabase
          .from("dispute_evidence")
          .select("id,dispute_id,user_id,notes,created_at")
          .in("dispute_id", ids)
      : null;
    if (evidence?.error) throw new Error("Dispute evidence unavailable.");
    return {
      case: c.data,
      events: events.data,
      booking: booking.data,
      contracts: contracts.data,
      disputes: disputes.data,
      evidence: evidence?.data ?? [],
      timeline: timeline.data,
      versions: versions.data,
      signatures: signatures.data,
    };
  });
export const executeOperationsCase = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ caseId: z.string().uuid(), note: z.string().trim().min(5).max(4000) }))
  .handler(async ({ context, data }) => {
    const result = await context.supabase.rpc("encore_operations_execute", {
      _case: data.caseId,
      _note: data.note,
    });
    if (result.error)
      throw new Error(
        "Change not applied: approved policy, both-party consent, signing-ready legal terms, and available artist time are required. Payments remain inactive.",
      );
    return result.data;
  });
