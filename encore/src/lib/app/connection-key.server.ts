function secretKey() {
  const value = process.env["APP_USER_CONNECTION_KEY_SECRET"];
  if (!value) throw new Error("Connect in settings.");
  const bytes = Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
  if (bytes.length !== 32) throw new Error("Connection configuration unavailable.");
  return crypto.subtle.importKey("raw", bytes, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}
export async function encryptConnectionKey(value: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      await secretKey(),
      new TextEncoder().encode(value),
    ),
  );
  const out = new Uint8Array(iv.length + encrypted.length);
  out.set(iv);
  out.set(encrypted, 12);
  return btoa(String.fromCharCode(...out));
}
export async function decryptConnectionKey(value: string) {
  const data = Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(
    await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: data.slice(0, 12) },
      await secretKey(),
      data.slice(12),
    ),
  );
}
export async function getUserConnection(userId: string, connectorId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const r = await supabaseAdmin
    .from("app_user_connections")
    .select("connection_key_ciphertext")
    .eq("user_id", userId)
    .eq("connector_id", connectorId)
    .maybeSingle();
  if (r.error) throw new Error("Connection unavailable.");
  return r.data ? decryptConnectionKey(r.data.connection_key_ciphertext) : null;
}
