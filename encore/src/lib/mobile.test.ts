import { describe, expect, it } from "vitest";
import { associationDocuments, encoreMobile, mobileLinkPath } from "./mobile-config";
describe("Encore mobile identity and link restrictions", () => {
  it("uses the owner-approved bundle ID and app name", () => {
    expect(encoreMobile.appId).toBe("com.energycirclefirm.encore");
    expect(encoreMobile.appName).toBe("Encore");
  });
  it("only accepts allowed production artist and marketplace links", () => {
    expect(mobileLinkPath(`${encoreMobile.origin}/app/artists/test`)).toBe("/app/artists/test");
    expect(mobileLinkPath(`${encoreMobile.origin}/app/messages?thread=123`)).toBe(
      "/app/messages?thread=123",
    );
    expect(mobileLinkPath("https://evil.example/app/bookings")).toBeNull();
    expect(mobileLinkPath(`${encoreMobile.origin}/app/ops`)).toBeNull();
    expect(mobileLinkPath("javascript:alert(1)")).toBeNull();
  });
  it("does not invent signing identifiers", () => {
    expect(associationDocuments(null, []).apple.applinks.details).toEqual([]);
    expect(associationDocuments(null, []).android).toEqual([]);
  });
  it("rejects invalid signing identifiers", () => {
    expect(associationDocuments("fake", ["not-a-cert"]).android).toEqual([]);
    expect(associationDocuments("fake", []).apple.applinks.details).toEqual([]);
  });
});
