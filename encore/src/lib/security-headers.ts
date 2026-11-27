export function secureResponse(response: Response, request: Request, nonce?: string) {
  const headers = new Headers(response.headers);
  const url = new URL(request.url);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=()");
  if (url.protocol === "https:")
    headers.set("Strict-Transport-Security", "max-age=31536000");
  const archive = url.pathname.startsWith("/encore/");
  const localDevSocket =
    process.env.NODE_ENV !== "production" &&
    (url.hostname === "localhost" || url.hostname === "127.0.0.1")
      ? " ws://localhost:8080"
      : "";
  const scripts = archive
    ? "'self' 'unsafe-inline' https://unpkg.com"
    : nonce
      ? `'nonce-${nonce}' 'strict-dynamic' 'self'`
      : "'self'";
  headers.set(
    "Content-Security-Policy",
    `default-src 'self'; script-src ${scripts}; script-src-attr ${archive ? "'unsafe-inline'" : "'none'"}; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; media-src 'self' blob: https:; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.lovable.app wss://*.lovable.app https://*.lovable.dev wss://*.lovable.dev https://api.maptiler.com https://tiles.openfreemap.org https://unpkg.com https://us.i.posthog.com https://eu.i.posthog.com https://*.ingest.sentry.io https://*.ingest.us.sentry.io https://*.ingest.de.sentry.io${localDevSocket}; worker-src 'self' blob:; frame-src 'self' https://www.youtube-nocookie.com https://open.spotify.com https://player.vimeo.com https://w.soundcloud.com https://*.lovable.app https://*.lovable.dev; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self' https://*.lovable.app https://*.lovable.dev https://lovable.dev`,
  );
  // Never shared-cache HTML that can carry account state or function replies.
  if (!headers.has("Cache-Control")) headers.set("Cache-Control", "private, no-store");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
