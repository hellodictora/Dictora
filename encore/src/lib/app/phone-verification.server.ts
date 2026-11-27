export async function twilioVerify(phone: string, code?: string) {
  const apiKey = process.env["TWILIO_API_KEY"];
  const workspace = process.env["LOVABLE_API_KEY"];
  const service = process.env["TWILIO_VERIFY_SERVICE_SID"];
  if (!apiKey || !workspace || !service) return { status: "setup_needed" as const };
  if (!/^VA[a-fA-F0-9]{32}$/.test(service))
    throw new Error("Phone verification setup is unavailable.");
  const r = await fetch(
    `https://connector-gateway.lovable.dev/twilio/verify/v2/Services/${service}/${code ? "VerificationCheck" : "Verifications"}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${workspace}`,
        "X-Connection-Api-Key": apiKey,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams(code ? { To: phone, Code: code } : { To: phone, Channel: "sms" }),
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!r.ok) throw new Error(`Phone verification unavailable (${r.status}).`);
  const body = (await r.json()) as { status?: string; to?: string };
  if (code && body.status === "approved" && body.to === phone)
    return { status: "verified" as const };
  return { status: code ? ("invalid_code" as const) : ("code_sent" as const) };
}
