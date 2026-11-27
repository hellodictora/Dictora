import { describe, it, expect } from "vitest";
import {
  slaState,
  weightedSignal,
  tipAllocation,
  operationSchema,
  caseKinds,
  configuredWeights,
  scrubSupportContext,
  supportClocks,
  activeReviews,
} from "./operations";
describe("Pending event policies", () => {
  it("stops response and resolution clocks independently", () => {
    expect(
      supportClocks(
        "2026-11-07T12:00:00Z",
        "2026-11-07T12:10:00Z",
        null,
        15,
        60,
        Date.parse("2026-11-07T13:01:00Z"),
      ),
    ).toEqual({
      response: { state: "answered", due: null },
      resolution: { state: "overdue", due: Date.parse("2026-11-07T13:00:00Z") },
    });
  });
  it("uses corrections instead of counting both reviewed adjustments", () => {
    expect(
      activeReviews([
        { id: "first", supersedes: null },
        { id: "correction", supersedes: "first" },
      ]),
    ).toEqual([{ id: "correction", supersedes: "first" }]);
  });
  it("ignores unconfigured or malformed signal weights", () => {
    expect(configuredWeights(null)).toBeNull();
    expect(configuredWeights("not json")).toBeNull();
    expect(configuredWeights('{"late":3}')).toEqual({ late: 3 });
  });
  it("removes contact and links from support AI context", () =>
    expect(
      scrubSupportContext("Contact person@example.com +1 (555) 123-4567 https://example.com"),
    ).toBe("Contact [email removed] [phone removed] [link removed]"));
  it("leaves SLA unset rather than inventing a deadline", () =>
    expect(slaState("2026-11-07T12:00:00Z", null, 0)).toEqual({ state: "pending", due: null }));
  it("uses the configured SLA minutes", () =>
    expect(slaState("2026-11-07T12:00:00Z", 30, Date.parse("2026-11-07T12:31:00Z")).state).toBe(
      "overdue",
    ));
  it("does not fabricate risk or reliability scores", () =>
    expect(weightedSignal({ late: 2 }, null)).toBeNull());
  it("uses explicit weights only", () => expect(weightedSignal({ late: 2 }, { late: 3 })).toBe(6));
  it("gives 100% of a tip to the artist with zero Encore fee and inactive payment", () =>
    expect(tipAllocation(25)).toEqual({ artist: 25, encoreFee: 0, activation: "stripe_pending" }));
  it.each(caseKinds)("accepts a bounded %s case", (kind) =>
    expect(
      operationSchema.safeParse({
        action: "open",
        data: { kind, subject: "Event help", description: "Artist event follow-up" },
      }).success,
    ).toBe(true),
  );
  it("rejects excessive incident text", () =>
    expect(
      operationSchema.safeParse({
        action: "open",
        data: { kind: "damage", subject: "Incident", description: "x".repeat(4001) },
      }).success,
    ).toBe(false));
});
