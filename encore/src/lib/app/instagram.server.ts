import { z } from "zod";
import { encryptConnectionKey, getUserConnection } from "./connection-key.server";
type Config = { clientId: string; secret: string; redirect: string };
type Fetch = typeof fetch;
export function instagramAuthorization(config: Config, state: string) {
  const url = new URL("https://www.instagram.com/oauth/authorize");
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirect,
    response_type: "code",
    scope: "instagram_business_basic",
    state,
  }).toString();
  return url.href;
}
export async function exchangeInstagram(config: Config, code: string, request: Fetch = fetch) {
  const short = await request("https://api.instagram.com/oauth/access_token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.secret,
      grant_type: "authorization_code",
      redirect_uri: config.redirect,
      code,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!short.ok) throw new Error("Instagram authorization unavailable.");
  const result = z
    .object({ access_token: z.string().min(1), user_id: z.union([z.string(), z.number()]) })
    .parse(await short.json());
  const url = new URL("https://graph.instagram.com/access_token");
  url.search = new URLSearchParams({
    grant_type: "ig_exchange_token",
    client_secret: config.secret,
    access_token: result.access_token,
  }).toString();
  const long = await request(url, { signal: AbortSignal.timeout(15000) });
  if (!long.ok) throw new Error("Instagram connection unavailable.");
  const token = z
    .object({ access_token: z.string().min(1), expires_in: z.number().positive() })
    .parse(await long.json());
  return { ...token, providerId: String(result.user_id) };
}
export async function refreshInstagram(token: string, request: Fetch = fetch) {
  const url = new URL("https://graph.instagram.com/refresh_access_token");
  url.search = new URLSearchParams({
    grant_type: "ig_refresh_token",
    access_token: token,
  }).toString();
  const r = await request(url, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error("Reconnect Instagram to renew access.");
  return z
    .object({ access_token: z.string().min(1), expires_in: z.number().positive() })
    .parse(await r.json());
}
export async function instagramMedia(token: string, cursor?: string, request: Fetch = fetch) {
  const url = new URL("https://graph.instagram.com/v22.0/me/media");
  url.search = new URLSearchParams({
    fields: "id,caption,permalink,media_type",
    limit: "20",
    ...(cursor ? { after: cursor } : {}),
  }).toString();
  const r = await request(url, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error("Instagram media unavailable. Reconnect if access has expired.");
  const b = z
    .object({
      data: z
        .array(
          z.object({
            id: z.string().regex(/^\d{1,100}$/),
            caption: z.string().optional(),
            permalink: z.string().url(),
            media_type: z.string(),
          }),
        )
        .max(20),
      paging: z
        .object({
          cursors: z.object({ after: z.string().optional() }).optional(),
          next: z.string().optional(),
        })
        .optional(),
    })
    .parse(await r.json());
  const media = b.data.map((m) => {
    const u = new URL(m.permalink);
    if (
      u.protocol !== "https:" ||
      !["www.instagram.com", "instagram.com"].includes(u.hostname) ||
      u.username ||
      u.password
    )
      throw new Error("Invalid Instagram link.");
    return { id: m.id, title: (m.caption || "Instagram performance").slice(0, 1000), url: u.href };
  });
  return { media, cursor: b.paging?.next ? (b.paging.cursors?.after ?? null) : null };
}
export async function instagramToken(userId: string) {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  let token = await getUserConnection(userId, "instagram");
  if (!token) return null;
  const r = await db
    .from("app_user_connections")
    .select("provider_expires_at")
    .eq("user_id", userId)
    .eq("connector_id", "instagram")
    .single();
  if (r.error) throw new Error("Instagram unavailable.");
  if (
    r.data.provider_expires_at &&
    Date.parse(r.data.provider_expires_at) < Date.now() + 7 * 86400000
  ) {
    const refreshed = await refreshInstagram(token);
    token = refreshed.access_token;
    const saved = await db
      .from("app_user_connections")
      .update({
        connection_key_ciphertext: await encryptConnectionKey(token),
        provider_expires_at: new Date(Date.now() + refreshed.expires_in * 1000).toISOString(),
      })
      .eq("user_id", userId)
      .eq("connector_id", "instagram");
    if (saved.error) throw new Error("Instagram refresh could not save.");
  }
  return token;
}
export async function hashOAuthState(state: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(state));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}
