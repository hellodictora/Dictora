/** Identity linking is never inferred from email equality or a freshly refreshed token. */
export function requireLinkSession(
  input: {
    userId: string;
    verifiedUserId: string | null;
    emailVerified: boolean;
    reauthenticatedUserId: string | null;
    reauthenticatedAt: number | null;
  },
  now = Date.now(),
) {
  if (!input.userId || input.verifiedUserId !== input.userId || !input.emailVerified)
    throw new Error("A verified session is required.");
  if (
    input.reauthenticatedUserId !== input.userId ||
    input.reauthenticatedAt === null ||
    input.reauthenticatedAt > now ||
    now - input.reauthenticatedAt > 300000
  )
    throw new Error("Re-authenticate before linking.");
  return { userId: input.userId, autoMergeByEmail: false as const };
}
