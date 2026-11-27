const gateway = "https://connector-gateway.lovable.dev";
function workspaceKey() {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) throw new Error("Connect in settings.");
  return key;
}
export const connectorScopes = {
  tiktok: ["user.info.basic", "video.list"],
  google_calendar: [
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/calendar.events",
  ],
};
export async function startConnector(
  userId: string,
  connectorId: "tiktok" | "google_calendar",
  returnUrl: string,
) {
  const client = process.env[connectorId.toUpperCase() + "_APP_USER_CONNECTOR_CLIENT_API_KEY"];
  if (!client) return { status: "setup_needed" as const };
  const r = await fetch(gateway + "/api/v1/app-users/oauth2/authorize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${workspaceKey()}`,
      "X-Client-Api-Key": client,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      connector_id: connectorId,
      app_user_id: userId,
      return_url: returnUrl,
      credentials_configuration: { scopes: connectorScopes[connectorId] },
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error(`Connection failed (${r.status}).`);
  const b = (await r.json()) as { authorization_url?: string };
  if (!b.authorization_url) throw new Error("Connection unavailable.");
  return { status: "authorize" as const, authorizationUrl: b.authorization_url };
}
export async function callUserConnector(
  userId: string,
  connectorId: "tiktok" | "google_calendar",
  path: string,
  init?: RequestInit,
) {
  const { getUserConnection } = await import("./connection-key.server");
  const key = await getUserConnection(userId, connectorId);
  if (!key) return null;
  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${workspaceKey()}`);
  headers.set("X-Connection-Api-Key", key);
  headers.set("X-Lovable-Required-Scopes", connectorScopes[connectorId].join(" "));
  return fetch(gateway + "/" + connectorId + path, {
    ...init,
    headers,
    signal: AbortSignal.timeout(15000),
  });
}
