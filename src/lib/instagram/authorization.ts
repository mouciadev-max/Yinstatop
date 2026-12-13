export function canStartInstagramFlow(role: string | null | undefined): boolean {
  // Instagram authorization only links analytics to an existing Yinstatop Creator.
  return role === "CREATOR";
}

/** Every flow is pinned to the authenticated Creator who started the link. */
export function canCompleteInstagramFlow(input: { role: string | null | undefined; userId: string | null | undefined; boundUserId: string | null | undefined }): boolean {
  return Boolean(input.boundUserId && input.role === "CREATOR" && input.userId === input.boundUserId);
}
