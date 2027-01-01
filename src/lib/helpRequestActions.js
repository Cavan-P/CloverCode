/** Closing is separate from posting an answer; the database enforces ownership too. */
export async function setHelpRequestClosed(
  client,
  threadId,
  closed,
  reason = '',
  { postReason, reasonPosted = false, onReasonPosted } = {},
) {
  const trimmed = reason.trim();
  if (!trimmed)
    throw new Error(
      'Write a response before closing or reopening this request.',
    );
  if (trimmed.length > 5000)
    throw new Error('Keep your response under 5,000 characters.');
  if (!closed) {
    const { error } = await client.rpc('set_help_thread_solved', {
      p_thread: threadId,
      p_solved: false,
    });
    if (error) throw new Error(error.message);
    try {
      await postReason(trimmed);
    } catch (postError) {
      const { error: rollbackError } = await client.rpc(
        'set_help_thread_solved',
        {
          p_thread: threadId,
          p_solved: true,
        },
      );
      if (rollbackError)
        throw new Error(
          `The request was reopened, but your response could not be posted and closing it again failed. Refresh before retrying. ${postError.message}`,
          { cause: postError },
        );
      throw postError;
    }
    return { id: threadId, solved: false };
  }
  if (closed && !reasonPosted) {
    await postReason(trimmed);
    onReasonPosted?.();
  }
  const { error } = await client.rpc('set_help_thread_solved', {
    p_thread: threadId,
    p_solved: closed,
  });
  if (error) throw new Error(error.message);
  return { id: threadId, solved: closed };
}
