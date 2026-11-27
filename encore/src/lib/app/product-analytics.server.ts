export async function sendProductEvent(
  screen: "search" | "artist_profile",
  userId: string,
) {
  const key = process.env["POSTHOG_API_KEY"];
  if (!key) return;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(userId));
  const distinctId = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  await fetch("https://eu.i.posthog.com/capture/", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      api_key: key,
      event: screen,
      distinct_id: distinctId,
      properties: { screen, $lib: "encore", $process_person_profile: false },
    }),
  });
}
