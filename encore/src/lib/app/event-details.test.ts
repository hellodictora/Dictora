import { describe, expect, it } from "vitest";
import {
  acknowledgeAttention,
  applyOperations,
  emptyOperations,
  eventDetailsView,
  usableAddress,
  withAttentionRevisions,
} from "./event-details";

const performance = {
  confirmed: true,
  service: "Ceremony strings",
  venueName: "The Roosevelt, New Orleans",
  dateLabel: "Saturday, June 12, 2027",
  performanceLabel: "6:00 PM–8:00 PM Central Time",
  performanceStart: "18:00",
  timeZone: "America/Chicago",
  notificationsConfigured: false,
  viewer: "artist" as const,
};

describe("confirmed event details", () => {
  it("keeps the quartet performance on the agreement and sends directions to the service entrance", () => {
    expect(usableAddress("The Roosevelt, New Orleans")).toBe(false);
    const operations = {
      ...emptyOperations(),
      address: "130 Roosevelt Way, New Orleans, LA 70112",
      entrance: "Service entrance, 619 University Place, New Orleans, LA",
      parking: "Valet stays on Roosevelt Way.",
      contactName: "Jordan Hale",
      contactPhone: "504-555-0148",
      schedule: [{ kind: "load-in" as const, time: "16:30" }],
    };
    const artist = eventDetailsView({ ...performance, operations });
    expect(artist?.nextLabel).toBe("Load-in");
    expect(artist?.nextTime).toBe("4:30 PM");
    expect(artist?.arrivalNeeded).toBe(true);
    expect(artist?.arrivalAction).toBe(false);
    expect(artist?.directionsHref).toContain("619%20University%20Place");
    expect(artist?.directionsHref).not.toContain("Roosevelt");
    expect(artist?.entranceDiffers).toBe(true);
    expect(artist?.schedule.map((item) => item.label)).toEqual([
      "Arrival",
      "Load-in",
      "Performance",
      "Soundcheck",
      "Ceremony cue",
      "Wrap-up",
    ]);
    expect(artist?.schedule.find((item) => item.kind === "performance")).toMatchObject({
      time: "6:00 PM–8:00 PM Central Time",
      by: "Agreement",
    });
    const organizer = eventDetailsView({ ...performance, operations, viewer: "guest" });
    expect(organizer?.arrivalAction).toBe(true);
    expect(eventDetailsView({ ...performance, operations, confirmed: false })).toBeNull();
  });

  it("uses a photographer schedule and refuses the other role’s notes", () => {
    const view = eventDetailsView({
      ...performance,
      service: "Photo & video",
      operations: emptyOperations(),
      performanceStart: "18:00",
    });
    expect(view?.schedule.map((item) => item.label)).toEqual([
      "Arrival",
      "Performance",
      "Portrait session",
      "Reception start",
      "Wrap-up",
    ]);
    expect(view?.schedule.some((item) => item.label === "Soundcheck")).toBe(false);
    const blocked = applyOperations("Ceremony strings", emptyOperations(), "artist", {
      entrance: "Side door",
    });
    expect(blocked.error).toBe("The organizer adds the entrance, parking, and day-of contact.");
    const time = applyOperations("Ceremony strings", emptyOperations(), "artist", {
      times: [{ kind: "performance", time: "19:00" }],
    });
    expect(time.error).toBe("This time is not part of this service.");
    const opened = withAttentionRevisions(
      emptyOperations(),
      { ...emptyOperations(), entrance: "Entrance B" },
      "2026-11-29T22:00:00.000Z",
    );
    const changed = withAttentionRevisions(
      opened,
      { ...opened, entrance: "Entrance C" },
      "2026-11-29T22:05:00.000Z",
    );
    const stale = acknowledgeAttention(changed, opened.revisions[0]!.id, "2026-11-29T22:06:00.000Z");
    expect(stale.applied).toBe(false);
    expect(stale.operations.entrance).toBe("Entrance C");
    expect(stale.operations.revisions.every((item) => item.acknowledgedAt == null)).toBe(true);
    const current = acknowledgeAttention(changed, changed.revisions.at(-1)!.id, "2026-11-29T22:07:00.000Z");
    expect(current.applied).toBe(true);
    expect(current.operations.revisions.at(-1)?.acknowledgedAt).toBe("2026-11-29T22:07:00.000Z");
    const seen = eventDetailsView({
      ...performance,
      operations: changed,
      timeZone: "America/Chicago",
      notificationsConfigured: false,
    });
    expect(seen?.attention[0]).toMatchObject({
      next: "Entrance C",
      status: "Awaiting acknowledgment",
      action: "Acknowledge entrance change.",
    });
    expect(seen?.notice).toBe("This update is on the booking. Notifications are not connected.");
    expect(seen?.attention[0]?.localTime).toContain("2026");
    const saved = applyOperations("Ceremony strings", emptyOperations(), "artist", {
      setupNeeds: "Four chairs and stands.",
      times: [{ kind: "load-in", time: "16:30" }],
    });
    expect(saved.error).toBeNull();
    expect(saved.operations.setupNeeds).toBe("Four chairs and stands.");
    expect(saved.operations.schedule).toEqual([{ kind: "load-in", time: "16:30" }]);
  });
});
