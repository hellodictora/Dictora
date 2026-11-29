import { describe, expect, it } from "vitest";
import { durationParts, moneyLabel, priceUnitKey } from "./marketplace";
import { playableKind, rosterImage } from "./roster-media";

describe("display prices and durations", () => {
  it("omits cents on whole dollars and keeps fractional prices", () => {
    expect(moneyLabel(1100)).toBe("$1,100");
    expect(moneyLabel(18)).toBe("$18");
    expect(moneyLabel(18.5)).toBe("$18.50");
    expect(moneyLabel(0.5)).toBe("$0.50");
  });
  it("uses a singular hour and keeps the supplied unit", () => {
    expect(durationParts(1)).toEqual({ count: 1, unit: "hour" });
    expect(durationParts(2)).toEqual({ count: 2, unit: "hours" });
    expect(durationParts(1.5)).toEqual({ count: 1.5, unit: "hours" });
    expect(priceUnitKey("guest")).toBe("per guest");
    expect(priceUnitKey("event")).toBe("per event");
    expect(priceUnitKey(null)).toBe("");
  });
});

describe("roster images", () => {
  it("uses the quartet's own instrument drawing", () => {
    expect(rosterImage("quartet", "music")).toEqual({
      src: "/encore/assets/photos/te-quartet.svg",
      crop: "group",
      fallback: false,
    });
  });
  it("gives a record without usable media one category mark", () => {
    expect(rosterImage("officiant", "weddings")).toEqual({
      src: "/encore/assets/fallbacks/weddings.svg",
      crop: "mark",
      fallback: true,
    });
  });
  it("does not treat a shared stock photo as the artist's media", () => {
    expect(rosterImage("cardshark", "magic").fallback).toBe(true);
    expect(rosterImage("cardshark", "magic").src).toBe("/encore/assets/fallbacks/magic.svg");
  });
  it("plays only audio and video files", () => {
    expect(playableKind("/encore/assets/audio/harbor-ceremony.wav")).toBe("audio");
    expect(playableKind("/encore/assets/photos/te-quartet.svg")).toBeNull();
    expect(playableKind("/encore/assets/media/lights.jpg")).toBeNull();
  });
});
