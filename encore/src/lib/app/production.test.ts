import { describe, it, expect } from "vitest";
import { signupConsentSchema } from "./schemas";
import { getLegalPage, legalPages } from "./legal";
import { secureResponse } from "../security-headers";
import { exceedsRequestLimit } from "../request-size";
describe("Production safeguards", () => {
  const base = {
    email: "test@example.com",
    password: "a-long-test-password",
    displayName: "Test",
    accountType: "client",
    legalAcknowledged: true,
    privacyAcknowledged: true,
    artistAcknowledged: false,
  };
  it("requires terms acknowledgement at signup", () => {
    expect(signupConsentSchema.safeParse({ ...base, legalAcknowledged: false }).success).toBe(
      false,
    );
    expect(signupConsentSchema.safeParse(base).success).toBe(true);
  });
  it("requires privacy acknowledgement at signup", () => {
    expect(signupConsentSchema.safeParse({ ...base, privacyAcknowledged: false }).success).toBe(
      false,
    );
  });
  it("requires artist agreement acknowledgement for artists", () => {
    expect(signupConsentSchema.safeParse({ ...base, accountType: "artist" }).success).toBe(false);
    expect(
      signupConsentSchema.safeParse({ ...base, accountType: "artist", artistAcknowledged: true })
        .success,
    ).toBe(true);
  });
  it("provides all five requested legal templates", () => {
    expect(Object.keys(legalPages)).toEqual([
      "terms",
      "privacy",
      "artist-agreement",
      "cancellation",
      "cookies",
    ]);
    expect(getLegalPage("unknown")).toBeUndefined();
  });
  it("allows the local dev socket only on localhost outside production", () => {
    const pub = secureResponse(new Response("ok"), new Request("https://example.com/app"));
    expect(pub.headers.get("content-security-policy")).not.toContain("localhost");
    const local = secureResponse(new Response("ok"), new Request("http://127.0.0.1:8080/app"));
    expect(local.headers.get("content-security-policy")).toContain("ws://localhost:8080");
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      const deployed = secureResponse(new Response("ok"), new Request("http://127.0.0.1:8080/app"));
      expect(deployed.headers.get("content-security-policy")).not.toContain("localhost");
    } finally {
      process.env.NODE_ENV = previous;
    }
  });
  it("prevents shared caching of account HTML and MIME sniffing", () => {
    const r = secureResponse(new Response("ok"), new Request("https://example.com/app"));
    expect(r.headers.get("cache-control")).toBe("private, no-store");
    expect(r.headers.get("x-content-type-options")).toBe("nosniff");
  });
  it("preserves an explicitly public sitemap cache", () => {
    const r = secureResponse(
      new Response("xml", { headers: { "cache-control": "public, max-age=3600" } }),
      new Request("https://example.com/sitemap.xml"),
    );
    expect(r.headers.get("cache-control")).toBe("public, max-age=3600");
  });
  it("blocks inline app script handlers and authorizes a per-response nonce", () => {
    const r = secureResponse(
      new Response("html"),
      new Request("https://example.com/app"),
      "nonce-test",
    );
    const csp = r.headers.get("content-security-policy") || "";
    expect(csp).toContain("script-src 'nonce-nonce-test' 'strict-dynamic' 'self'");
    expect(csp).toContain("script-src-attr 'none'");
  });
  it("preserves the archive script exception only under its own path", () => {
    const r = secureResponse(
      new Response("html"),
      new Request("https://example.com/encore/mobile.dc.html"),
    );
    expect(r.headers.get("content-security-policy")).toContain(
      "script-src 'self' 'unsafe-inline' https://unpkg.com",
    );
  });
  it("rejects oversized request bodies even without a content-length header", async () => {
    expect(
      await exceedsRequestLimit(
        new Request("https://example.com", { method: "POST", body: "12345" }),
        4,
      ),
    ).toBe(true);
    expect(
      await exceedsRequestLimit(
        new Request("https://example.com", { method: "POST", body: "1234" }),
        4,
      ),
    ).toBe(false);
  });
});
