import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { signupConsentSchema } from "./schemas";

export const getLegalVersions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const r = await context.supabase
      .from("legal_document_versions")
      .select("slug,version")
      .eq("draft", false);
    if (r.error) throw new Error("Legal documents could not load. Please try again.");
    return r.data;
  });
export const acceptLegalDocuments = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.record(z.string().max(40), z.string().max(100)))
  .handler(async ({ context, data }) => {
    const r = await context.supabase.rpc("encore_accept_legal", { _versions: data });
    if (r.error)
      throw new Error("Documents changed or could not be saved. Please review and try again.");
    return { ok: true };
  });
const authSchema = z.object({
  mode: z.enum(["signin", "signup", "magic", "forgot"]),
  email: z.string().email().max(254),
  password: z.string().max(128).optional(),
  displayName: z.string().max(100).optional(),
  accountType: z.enum(["client", "artist"]).optional(),
  legalAcknowledged: z.boolean().optional(),
  privacyAcknowledged: z.boolean().optional(),
  artistAcknowledged: z.boolean().optional(),
  origin: z.string().url().max(500),
});
export const authenticateEncore = createServerFn({ method: "POST" })
  .inputValidator(authSchema)
  .handler(async ({ data }) => {
    const { enforceRateLimit } = await import("../rate-limit.server");
    await enforceRateLimit("auth");
    const { getRequest } = await import("@tanstack/react-start/server");
    const origin = new URL(getRequest().url).origin;
    // Redirect destinations are derived from the verified request, not user input.
    if (new URL(data.origin).origin !== origin)
      throw new Error("Please sign in from this Encore page.");
    const { publicCatalogClient } = await import("./public-catalog.server");
    const db = publicCatalogClient();
    if (data.mode === "signup") {
      const input = signupConsentSchema.parse(data);
      const versions = await db.from("legal_document_versions").select("slug,version");
      if (versions.error || versions.data.length !== 5)
        throw new Error("Legal documents are temporarily unavailable.");
      const r = await db.auth.signUp({
        email: input.email,
        password: input.password,
        options: {
          emailRedirectTo: origin,
          data: {
            display_name: input.displayName,
            account_type: input.accountType,
            legal_acknowledged: true,
            privacy_acknowledged: true,
            artist_acknowledged: input.artistAcknowledged,
            legal_versions: Object.fromEntries(versions.data.map((v) => [v.slug, v.version])),
          },
        },
      });
      if (r.error)
        throw new Error("Your account could not be created. Check your details or try signing in.");
      return { session: r.data.session };
    }
    if (data.mode === "signin") {
      const r = await db.auth.signInWithPassword({
        email: data.email,
        password: data.password || "",
      });
      if (r.error)
        throw new Error("Email or password was not accepted. Please check your details.");
      return { session: r.data.session };
    }
    const r =
      data.mode === "magic"
        ? await db.auth.signInWithOtp({
            email: data.email,
            options: { shouldCreateUser: false, emailRedirectTo: `${origin}/auth` },
          })
        : await db.auth.resetPasswordForEmail(data.email, {
            redirectTo: `${origin}/reset-password`,
          });
    if (r.error)
      throw new Error("The email request could not be completed. Please try again later.");
    return { session: null };
  });
export const demoEnabled = createServerFn({ method: "GET" }).handler(async () => {
  return {
    enabled: Boolean(process.env["ENCORE_DEMO_EMAIL"] && process.env["ENCORE_DEMO_PASSWORD"]),
  };
});
export const enterEncoreDemo = createServerFn({ method: "POST" }).handler(async () => {
  const email = process.env["ENCORE_DEMO_EMAIL"];
  const password = process.env["ENCORE_DEMO_PASSWORD"];
  if (!email || !password) throw new Error("Demo preview is not enabled.");
  const { enforceRateLimit } = await import("../rate-limit.server");
  await enforceRateLimit("auth");
  const { publicCatalogClient } = await import("./public-catalog.server");
  const r = await publicCatalogClient().auth.signInWithPassword({ email, password });
  if (r.error || !r.data.session) throw new Error("Demo preview is temporarily unavailable.");
  return { session: r.data.session };
});
export const getOpsHealth = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const check = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "ops",
    });
    if (check.error || !check.data) throw new Error("Only ops may open health monitoring.");
    const [events, jobs] = await Promise.all([
      context.supabase
        .from("encore_health_events")
        .select("id,event,status,created_at")
        .order("created_at", { ascending: false })
        .limit(100),
      context.supabase
        .from("contracts")
        .select("id,brief_lease_until,brief_error,attorney_brief")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);
    if (events.error || jobs.error) throw new Error("Health monitoring could not load.");
    return {
      events: events.data,
      jobs: jobs.data.map((j) => ({
        id: j.id,
        status: j.attorney_brief
          ? "ready"
          : j.brief_error
            ? "failed"
            : j.brief_lease_until && new Date(j.brief_lease_until).getTime() > Date.now()
              ? "running"
              : j.brief_lease_until
                ? "lease expired"
                : "not started",
      })),
    };
  });
