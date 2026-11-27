import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { logServerEvent } from "./lib/safe-telemetry";
import { secureResponse } from "./lib/security-headers";
import * as Sentry from "@sentry/cloudflare";
import { scrubMonitoringEvent } from "./lib/app/telemetry";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  consumeLastCapturedError();
  logServerEvent("ssr_failed", 500);
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

const encoreServer = {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const handler = await getServerEntry();
      const response = await normalizeCatastrophicSsrResponse(
        await handler.fetch(request, env, ctx),
      );
      return await secureHtmlResponse(response, request);
    } catch (error) {
      logServerEvent("ssr_failed", 500);
      return await secureHtmlResponse(
        new Response(renderErrorPage(), {
          status: 500,
          headers: { "content-type": "text/html; charset=utf-8" },
        }),
        request,
      );
    }
  },
};
export default Sentry.withSentry(
  () => ({
    dsn: process.env["SENTRY_DSN"],
    enabled: Boolean(process.env["SENTRY_DSN"]),
    defaultIntegrations: false,
    beforeSend: scrubMonitoringEvent,
  }),
  encoreServer,
);

async function secureHtmlResponse(response: Response, request: Request) {
  if (
    !(response.headers.get("content-type") || "").includes("text/html") ||
    new URL(request.url).pathname.startsWith("/encore/")
  )
    return secureResponse(response, request);
  const nonce = crypto.randomUUID().replaceAll("-", "");
  const html = (await response.text()).replace(/<script(?=[\s>])/gi, `<script nonce="${nonce}"`);
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("etag");
  return secureResponse(
    new Response(html, { status: response.status, statusText: response.statusText, headers }),
    request,
    nonce,
  );
}
