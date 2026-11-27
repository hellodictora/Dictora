import { verifyMetaDeletion } from "./provider-protocols.server";

type DeleteData = (providerId: string, confirmation: string) => Promise<void>;
export async function instagramDeletionRequest(
  request: Request,
  secret: string | undefined,
  deleteData: DeleteData,
) {
  const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
  if (!secret) return new Response("Instagram setup pending", { status: 503, headers });
  if (Number(request.headers.get("content-length") || 0) > 10000)
    return new Response(null, { status: 413, headers });
  const text = await request.text();
  if (text.length > 10000) return new Response(null, { status: 413, headers });
  let providerId: string;
  try {
    providerId = await verifyMetaDeletion(
      new URLSearchParams(text).get("signed_request") || "",
      secret,
    );
  } catch {
    return new Response(null, { status: 403, headers });
  }
  const confirmation = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  try {
    await deleteData(providerId, confirmation);
  } catch {
    return new Response("Deletion temporarily unavailable", { status: 503, headers });
  }
  const url = new URL("/api/public/instagram-deletion", request.url);
  url.searchParams.set("code", confirmation);
  return Response.json({ url: url.href, confirmation_code: confirmation }, { headers });
}
