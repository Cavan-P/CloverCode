/** Latest chronological descendant, independent of the reply tree's display order. */
export function lastHelpReply(replies) {
  let latest = null;
  for (const reply of replies ?? []) {
    if (
      !latest ||
      reply.created_at > latest.created_at ||
      (reply.created_at === latest.created_at && reply.id > latest.id)
    )
      latest = reply;
    const child = lastHelpReply(reply.replies);
    if (
      child &&
      (!latest ||
        child.created_at > latest.created_at ||
        (child.created_at === latest.created_at && child.id > latest.id))
    )
      latest = child;
  }
  return latest;
}
