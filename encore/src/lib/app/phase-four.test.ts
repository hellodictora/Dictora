import { describe, it, expect } from "vitest";
import {
  isPublicArticle,
  articleSchema,
  defaultPreferences,
  journalNodeSchema,
  safeNotificationHref,
} from "./phase-four";
describe("Phase 4 rules", () => {
  it("draft examples never become public even with a passed date", () => {
    expect(
      isPublicArticle(
        { status: "published", publish_at: "2026-01-01T00:00:00Z", example: true },
        Date.parse("2026-10-30"),
      ),
    ).toBe(false);
  });
  it("scheduled content is private before its publication date", () => {
    expect(
      isPublicArticle(
        { status: "scheduled", publish_at: "2026-11-01T00:00:00Z", example: false },
        Date.parse("2026-10-30"),
      ),
    ).toBe(false);
    expect(
      isPublicArticle(
        { status: "scheduled", publish_at: "2026-11-01T00:00:00Z", example: false },
        Date.parse("2026-11-02"),
      ),
    ).toBe(true);
  });
  it("email is off by default while every in-app category is enabled", () => {
    const p = defaultPreferences();
    expect(Object.keys(p)).toHaveLength(6);
    for (const item of Object.values(p)) expect(item).toEqual({ inApp: true, email: false });
  });
  it("article links reject executable content", () => {
    expect(
      journalNodeSchema.safeParse({
        type: "text",
        text: "unsafe",
        marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
      }).success,
    ).toBe(false);
  });
  it("spotlight publication requires a real artist id", () => {
    expect(
      articleSchema.safeParse({
        title: "Reviewed spotlight",
        slug: "spotlight",
        excerpt: "A reviewed spotlight excerpt.",
        content: { type: "doc", content: [] },
        content_type: "artist-spotlight",
        status: "published",
        publish_at: "2026-10-30T00:00:00Z",
        cover_path: null,
        cover_alt: "",
        artist_id: null,
      }).success,
    ).toBe(false);
  });
  it("notification destinations remain in Encore", () => {
    expect(safeNotificationHref("https://evil.example")).toBe("/app/notifications");
    expect(safeNotificationHref("/app/bookings")).toBe("/app/bookings");
  });
});
