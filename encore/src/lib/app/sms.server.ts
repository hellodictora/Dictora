/** Outbound use must be supplied a verified user's fixed notification, never arbitrary recipient/body input. */
export async function sendBookingSms(userId: string, notificationId: string) {
  const apiKey = process.env["TWILIO_API_KEY"];
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const sender = process.env["TWILIO_SMS_FROM"];
  if (!apiKey || !lovableKey || !sender) return { status: "setup_needed" as const };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [phone, prefs, notification] = await Promise.all([
    supabaseAdmin
      .from("encore_phone_contacts")
      .select("phone_e164,verified_at,stopped_at")
      .eq("user_id", userId)
      .maybeSingle(),
    supabaseAdmin
      .from("integration_preferences")
      .select("sms_opt_in")
      .eq("user_id", userId)
      .maybeSingle(),
    supabaseAdmin
      .from("notifications")
      .select("id,kind")
      .eq("id", notificationId)
      .eq("user_id", userId)
      .maybeSingle(),
  ]);
  if (phone.error || prefs.error || notification.error)
    throw new Error("SMS preferences unavailable.");
  if (
    !phone.data?.verified_at ||
    phone.data.stopped_at ||
    !prefs.data?.sms_opt_in ||
    !notification.data ||
    !["bookings", "contracts", "disputes"].includes(notification.data.kind)
  )
    return { status: "suppressed" as const };
  const claim = await supabaseAdmin
    .from("encore_sms_delivery")
    .insert({ notification_id: notificationId, user_id: userId, status: "sending" });
  if (claim.error?.code === "23505") return { status: "already_processed" as const };
  if (claim.error) throw new Error("SMS delivery status unavailable.");
  let r: Response;
  try {
    r = await fetch("https://connector-gateway.lovable.dev/twilio/Messages.json", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        "X-Connection-Api-Key": apiKey,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        To: phone.data.phone_e164,
        From: sender,
        Body: "Encore: Your booking has an update. Open Encore to view it. Reply STOP to opt out.",
      }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    await supabaseAdmin
      .from("encore_sms_delivery")
      .update({ status: "unknown" })
      .eq("notification_id", notificationId);
    return { status: "unknown" as const };
  }
  await supabaseAdmin
    .from("encore_sms_delivery")
    .update({ status: r.ok ? "sent" : "failed" })
    .eq("notification_id", notificationId);
  if (!r.ok) throw new Error(`SMS delivery failed (${r.status}).`);
  return { status: "sent" as const };
}
