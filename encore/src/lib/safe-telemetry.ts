export function safeErrorCode(error: unknown): string {
  if (error instanceof Error)
    return ["TypeError", "RangeError", "SyntaxError", "AbortError"].includes(error.name)
      ? error.name
      : "ApplicationError";
  return "UnknownError";
}
export function logServerEvent(
  event: "request_failed" | "ssr_failed" | "ai_failed",
  status?: number,
) {
  void persistHealthEvent(event, status);
  console.error(
    JSON.stringify({
      event,
      ...(status !== undefined ? { status } : {}),
      at: new Date().toISOString(),
    }),
  );
}
async function persistHealthEvent(
  event: "request_failed" | "ssr_failed" | "ai_failed",
  status?: number,
) {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("encore_health_events").insert({ event, status: status ?? null });
  } catch {
    /* Diagnostics must never break the request. */
  }
}
