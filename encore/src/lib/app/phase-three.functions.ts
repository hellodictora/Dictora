import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import type { Json } from "@/integrations/supabase/types";
import { trustedSignatureIP } from "./signature-provenance";
import { phaseThreeSchemas } from "./phase-three";
export const phaseThreeAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const base = z
      .object({
        action: z.enum([
          "remove_document",
          "market_intervene",
          "application",
          "document",
          "claim",
          "claim_decide",
          "application_decide",
          "availability",
          "policy",
          "template",
          "assign",
          "review_contract",
          "sign",
          "dispute",
          "evidence",
          "dispute_resolve",
          "flag",
          "moderate",
          "vip",
          "intervene",
        ]),
        payload: z.unknown(),
      })
      .parse(input);
    return { action: base.action, payload: phaseThreeSchemas[base.action].parse(base.payload) };
  })
  .handler(async ({ context, data }) => {
    const payload = data.payload;
    if (data.action === "sign") {
      const signed = phaseThreeSchemas.sign.parse(payload);
      const c = await context.supabase.from("contracts").select("id").eq("id", signed.id).single();
      if (!c.data) throw new Error("Contract unavailable.");
      const ip = trustedSignatureIP(getRequestHeader("cf-connecting-ip"));
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const r = await supabaseAdmin.rpc("encore_sign_verified", {
        _contract: signed.id,
        _version: signed.version,
        _actor: context.userId,
        _name: signed.typedName,
        _ip: ip.ip,
        _source: ip.source,
      });
      if (r.error) throw new Error(r.error.message);
      return r.data;
    }
    const result =
      data.action === "availability"
        ? await context.supabase.rpc("encore_calendar_edit", { _data: payload as Json })
        : await context.supabase.rpc(
            ["application", "remove_document", "market_intervene"].includes(data.action)
              ? "encore_finish_action"
              : "encore_phase_three",
            { _action: data.action, _data: payload as Json },
          );
    if (result.error) throw new Error(result.error.message);
    return result.data;
  });
export const getPhaseThree = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const { allQueryRows } = await import("./pagination.server");
    const [
      applications,
      claims,
      documents,
      rules,
      policy,
      contracts,
      versions,
      signatures,
      disputes,
      evidence,
      flags,
      metrics,
    ] = await Promise.all([
      allQueryRows(db.from("artist_applications").select("*").order("id")),
      allQueryRows(db.from("listing_claims").select("*,artists(stage_name)").order("id")),
      allQueryRows(db.from("artist_documents").select("*").order("id")),
      allQueryRows(db.from("availability_rules").select("*").order("id")),
      db
        .from("pricing_policy")
        .select(
          "id,fee_percent,flat_fee,tax_percent,attorney_fee,deposit_percent,travel_rule,cancellation,rider,liability,confirmed,updated_at",
        )
        .maybeSingle(),
      allQueryRows(db.from("contracts").select("*").order("id")),
      allQueryRows(db.from("contract_versions").select("*").order("contract_id").order("version")),
      allQueryRows(db.from("contract_signatures").select("*").order("id")),
      allQueryRows(db.from("disputes").select("*").order("id")),
      allQueryRows(db.from("dispute_evidence").select("*").order("id")),
      allQueryRows(db.from("content_flags").select("*").order("id")),
      allQueryRows(
        db
          .from("artist_metrics")
          .select("artist_id,created_at")
          .order("created_at", { ascending: false })
          .order("id"),
      ),
    ]);
    if (
      [
        applications,
        claims,
        documents,
        rules,
        policy,
        contracts,
        versions,
        signatures,
        disputes,
        evidence,
        flags,
        metrics,
      ].some((r) => r.error)
    )
      throw new Error("Your workspace could not load. Please try again.");
    const owned = await db.from("artists").select("id").eq("user_id", context.userId).maybeSingle();
    const counts = owned.data
      ? await db.rpc("encore_profile_counts", { _artist: owned.data.id })
      : null;
    const analytics =
      counts && !counts.error
        ? z
            .object({ views: z.number(), saves: z.number(), requests: z.number() })
            .parse(counts.data)
        : null;
    const advanced = await db.rpc("encore_pro_analytics");
    if (advanced.error) throw new Error("Artist analytics could not load.");
    return {
      analytics,
      advancedAnalytics: advanced.data,
      userId: context.userId,
      applications: applications.data || [],
      claims: claims.data || [],
      documents: documents.data || [],
      rules: rules.data || [],
      policy: policy.data,
      contracts: contracts.data || [],
      versions: versions.data || [],
      signatures: signatures.data || [],
      disputes: disputes.data || [],
      evidence: evidence.data || [],
      flags: flags.data || [],
      metrics: metrics.data || [],
    };
  });
export const getPhaseOps = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const check = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "ops",
    });
    if (check.error || !check.data) throw new Error("Only ops may open this console.");
    const db = context.supabase;
    const { allQueryRows } = await import("./pagination.server");
    const [audit, roles, templates, profiles, artists, vip] = await Promise.all([
      allQueryRows(
        db.from("audit_log").select("*").order("created_at", { ascending: false }).order("id"),
      ),
      allQueryRows(db.from("user_roles").select("*").order("user_id").order("role")),
      allQueryRows(
        db
          .from("contract_templates")
          .select("*")
          .order("version", { ascending: false })
          .order("id"),
      ),
      allQueryRows(db.from("profiles").select("id,display_name").order("id")),
      allQueryRows(
        db
          .from("artists")
          .select("id,slug,stage_name,user_id,category,response_minutes")
          .order("id"),
      ),
      allQueryRows(db.from("vip_memberships").select("*").order("id")),
    ]);
    if ([audit, roles, templates, profiles, artists, vip].some((r) => r.error))
      throw new Error("Operations could not load.");
    return {
      audit: audit.data || [],
      roles: roles.data || [],
      templates: templates.data || [],
      profiles: profiles.data || [],
      artists: artists.data || [],
      vip: vip.data || [],
    };
  });
export const draftAttorneyBrief = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { enforceRateLimit } = await import("../rate-limit.server");
    await enforceRateLimit("ai", context.userId);
    const c = await context.supabase.from("contracts").select("*").eq("id", data.id).single();
    if (c.error || !c.data) throw new Error("Contract unavailable.");
    const ops = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "ops" });
    if (!ops.data && c.data.attorney_id !== context.userId)
      throw new Error("Only assigned counsel or ops may prepare a brief.");
    const v = await context.supabase
      .from("contract_versions")
      .select("body")
      .eq("contract_id", data.id)
      .eq("version", c.data.current_version)
      .single();
    if (v.error) throw new Error("Version unavailable.");
    const { callNvidia } = await import("@/lib/nvidia.server");
    const result = await callNvidia(
      {
        task: "attorney",
        prompt: "Prepare a draft attorney review brief for this booking contract.",
        context: v.data.body,
      },
      process.env["NVIDIA_API_KEY"],
    );
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const save = await supabaseAdmin
      .from("contracts")
      .update(
        result.ok
          ? { attorney_brief: result.text, brief_error: null, brief_lease_until: null }
          : { brief_error: result.error || "Draft unavailable", brief_lease_until: null },
      )
      .eq("id", data.id)
      .eq("current_version", c.data.current_version);
    if (save.error) throw new Error("Draft could not be saved.");
    return result;
  });
export const getPrivateFile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ path: z.string().max(500) }))
  .handler(async ({ context, data }) => {
    const ops = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "ops" });
    if (ops.data) {
      const audit = await context.supabase.rpc("encore_finish_action", {
        _action: "file_inspect",
        _data: { path: data.path },
      });
      if (audit.error) throw new Error("Recorded document required.");
    }
    const r = await context.supabase.storage
      .from("encore-private-documents")
      .createSignedUrl(data.path, 300);
    if (r.error) throw new Error("This document is not accessible to your account.");
    return r.data.signedUrl;
  });
export const refreshContract = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const r = await context.supabase.rpc("encore_refresh_contract", { _id: data.id });
    if (r.error) throw new Error(r.error.message);
    return r.data;
  });
export const reassignBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      bookingId: z.string().uuid(),
      artistId: z.string().uuid(),
      notes: z.string().min(5).max(4000),
    }),
  )
  .handler(async ({ context, data }) => {
    const r = await context.supabase.rpc("encore_reassign_booking", {
      _booking: data.bookingId,
      _artist: data.artistId,
      _notes: data.notes,
    });
    if (r.error) throw new Error(r.error.message);
    return r.data;
  });
export const recordArtistView = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data }) => {
    const { supabasePublicConfigured } = await import("./sample-catalog");
    if (!supabasePublicConfigured()) return { ok: false };
    const { enforceRateLimit } = await import("../rate-limit.server");
    await enforceRateLimit("anonymous");
    const ip = trustedSignatureIP(getRequestHeader("cf-connecting-ip"));
    if (ip.source === "unavailable") return { ok: false };
    const hash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(
        `${ip.ip}|${getRequestHeader("user-agent") || ""}|${new Date().toISOString().slice(0, 10)}`,
      ),
    );
    const visitor = Array.from(new Uint8Array(hash), (v) => v.toString(16).padStart(2, "0")).join(
      "",
    );
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const r = await supabaseAdmin.rpc("encore_record_view_throttled", {
      _artist: data.id,
      _visitor: visitor,
    });
    return { ok: !r.error && r.data };
  });
export const getArtistCounts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const r = await context.supabase.rpc("encore_profile_counts", { _artist: data.id });
    if (r.error) throw new Error("Analytics unavailable");
    return z.object({ views: z.number(), saves: z.number(), requests: z.number() }).parse(r.data);
  });
