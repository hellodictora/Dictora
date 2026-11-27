import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { preferenceSchema, defaultPreferences, articleSchema, isPublicArticle } from "./phase-four";
import type { Json } from "@/integrations/supabase/types";
export const getNotificationCenter = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      offset: z.number().int().min(0).max(100000).default(0),
      cursor: z
        .object({ time: z.string().datetime({ offset: true }), id: z.string().uuid() })
        .optional(),
    }),
  )
  .handler(async ({ context, data }) => {
    const { supabasePublicConfigured } = await import("./sample-catalog");
    if (!supabasePublicConfigured()) {
      const { defaultPreferences } = await import("./phase-four");
      return {
        items: [],
        next: null,
        unread: 0,
        preferences: defaultPreferences(),
        emailStatus: "deferred_domain" as const,
        isEditor: false,
      };
    }
    const db = context.supabase;
    let page = db
      .from("notifications")
      .select("*")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });
    if (data.cursor)
      page = page.or(
        `created_at.lt.${data.cursor.time},and(created_at.eq.${data.cursor.time},id.lt.${data.cursor.id})`,
      );
    const [items, count, prefs, editor] = await Promise.all([
      page.limit(51),
      db
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", context.userId)
        .is("read_at", null),
      db
        .from("notification_preferences")
        .select("settings")
        .eq("user_id", context.userId)
        .maybeSingle(),
      db.rpc("encore_is_editor", { _user: context.userId }),
    ]);
    if (items.error || count.error || prefs.error) throw new Error("Notifications could not load.");
    const parsed = preferenceSchema.safeParse(prefs.data?.settings);
    return {
      items: (items.data || []).slice(0, 50),
      next:
        items.data && items.data.length > 50
          ? { time: items.data[49]?.created_at ?? "", id: items.data[49]?.id ?? "" }
          : null,
      unread: count.count || 0,
      preferences: parsed.success ? parsed.data : defaultPreferences(),
      emailStatus: "deferred_domain" as const,
      isEditor: editor.data === true,
    };
  });
export const markNotificationRead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid().optional() }))
  .handler(async ({ context, data }) => {
    let q = context.supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", context.userId)
      .is("read_at", null);
    if (data.id) q = q.eq("id", data.id);
    const r = await q;
    if (r.error) throw new Error("Read status could not update.");
    return { ok: true };
  });
export const saveNotificationPreferences = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(preferenceSchema)
  .handler(async ({ context, data }) => {
    const r = await context.supabase.from("notification_preferences").upsert({
      user_id: context.userId,
      settings: data as Json,
      updated_at: new Date().toISOString(),
    });
    if (r.error) throw new Error("Preferences could not save.");
    return { ok: true };
  });
export const getNotificationEmailPreview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const r = await context.supabase
      .from("notifications")
      .select("title,body,href,kind")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .single();
    if (!r.data) throw new Error("Notification unavailable.");
    const { renderEventEmail } = await import("../email-templates/encore-event");
    return { html: await renderEventEmail(r.data), status: "deferred_domain" as const };
  });
export const getJournalWorkspace = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const permission = await context.supabase.rpc("encore_is_editor", { _user: context.userId });
    if (permission.error || !permission.data)
      throw new Error("Journal author access is required. Ask Encore ops.");
    const { allQueryRows } = await import("./pagination.server");
    const [articles, artists, authors, roles, profiles] = await Promise.all([
      allQueryRows(
        context.supabase
          .from("journal_articles")
          .select("*")
          .order("updated_at", { ascending: false })
          .order("id"),
      ),
      allQueryRows(
        context.supabase
          .from("artists")
          .select("id,slug,stage_name")
          .eq("published", true)
          .order("stage_name")
          .order("id"),
      ),
      allQueryRows(context.supabase.from("editorial_authors").select("user_id").order("user_id")),
      context.supabase.from("user_roles").select("role").eq("user_id", context.userId),
      allQueryRows(context.supabase.from("profiles").select("id,display_name").order("id")),
    ]);
    if (articles.error || artists.error || authors.error || roles.error || profiles.error)
      throw new Error("Journal workspace could not load.");
    return {
      articles: articles.data || [],
      artists: artists.data || [],
      authors: authors.data || [],
      profiles: profiles.data || [],
      ops: roles.data?.some((r) => r.role === "ops") || false,
    };
  });
export const saveJournalArticle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(articleSchema)
  .handler(async ({ context, data }) => {
    const permission = await context.supabase.rpc("encore_is_editor", { _user: context.userId });
    if (permission.error || !permission.data) throw new Error("Journal author access required.");
    const { id, ...values } = data;
    const payload = { ...values, content: values.content as Json };
    const r = id
      ? await context.supabase
          .from("journal_articles")
          .update(payload)
          .eq("id", id)
          .select()
          .single()
      : await context.supabase
          .from("journal_articles")
          .insert({ ...payload, author_id: context.userId })
          .select()
          .single();
    if (r.error)
      throw new Error("Article could not save. Check the publication details and try again.");
    return r.data;
  });
export const deleteJournalArticle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const r = await context.supabase.from("journal_articles").delete().eq("id", data.id);
    if (r.error) throw new Error("Article could not be deleted.");
    return { ok: true };
  });
export const grantJournalAuthor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ userId: z.string().uuid(), enabled: z.boolean() }))
  .handler(async ({ context, data }) => {
    const r = await context.supabase.rpc("encore_grant_editor", {
      _user: data.userId,
      _enabled: data.enabled,
    });
    if (r.error) throw new Error("Ops access is required to change authors.");
    return { ok: true };
  });
export const getPublicJournal = createServerFn({ method: "GET" }).handler(async () => {
  const { supabasePublicConfigured } = await import("./sample-catalog");
  if (!supabasePublicConfigured()) return [];
  const { enforceRateLimit } = await import("../rate-limit.server");
  await enforceRateLimit("anonymous");
  const { publicCatalogClient } = await import("./public-catalog.server");
  const db = publicCatalogClient();
  const { collectSitemapRows } = await import("../sitemap-pagination");
  const rows = await collectSitemapRows(
    async (offset, limit) =>
      await db
        .from("journal_articles")
        .select(
          "id,slug,title,excerpt,content_type,publish_at,updated_at,author_name,cover_path,cover_alt,status,example,artist_id,content,artists(slug,stage_name)",
        )
        .in("status", ["published", "scheduled"])
        .eq("example", false)
        .lte("publish_at", new Date().toISOString())
        .order("id")
        .range(offset, offset + limit - 1),
  );
  const { resolveJournalCovers } = await import("./journal-media.server");
  return resolveJournalCovers(
    db,
    rows.filter((a) => isPublicArticle(a)),
  );
});
