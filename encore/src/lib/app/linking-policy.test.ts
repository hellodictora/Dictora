import { expect, it } from "vitest";
import { requireLinkSession } from "./linking-policy";
const good = {
  userId: "user-one",
  verifiedUserId: "user-one",
  emailVerified: true,
  reauthenticatedUserId: "user-one",
  reauthenticatedAt: 1000,
};
it("allows only the verified re-authenticated current identity", () =>
  expect(requireLinkSession(good, 2000)).toEqual({ userId: "user-one", autoMergeByEmail: false }));
it("rejects an unverified session", () =>
  expect(() => requireLinkSession({ ...good, emailVerified: false }, 2000)).toThrow("verified"));
it("rejects reauthentication for another identity even when emails might match", () =>
  expect(() => requireLinkSession({ ...good, reauthenticatedUserId: "user-two" }, 2000)).toThrow(
    "Re-authenticate",
  ));
it("rejects missing reauthentication", () =>
  expect(() => requireLinkSession({ ...good, reauthenticatedAt: null }, 2000)).toThrow());
it("rejects expired reauthentication", () =>
  expect(() => requireLinkSession(good, 302000)).toThrow());
it("rejects future reauthentication timestamps", () =>
  expect(() => requireLinkSession(good, 500)).toThrow());
