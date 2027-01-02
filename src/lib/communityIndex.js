/**
 * Records storage-server comments and votes in Supabase, for the help page and profile stats.
 * Every function is best effort: a failure never blocks posting or voting.
 * @module lib/communityIndex
 */
const isThread = (row) => ['help', 'questions'].includes(row.category);

export function projectLanguage(code, type) {
  if (['cpp', 'wat', 'shader', 'python', 'ruby'].includes(code?.kind))
    return code.kind;
  if (['cpp', 'wat', 'shader', 'python', 'ruby'].includes(type)) return type;
  if (['pjs', 'p5', 'ctx2d'].includes(code?.renderer)) return code.renderer;
  if (code?.format === 'multifile' || type === 'html') return 'web';
  const source = typeof code === 'string' ? code : code?.source || '';
  if (/processing\.js|runPJS\(Program|^\/\/\/renderer:pjs/m.test(source))
    return 'pjs';
  if (/^\/\/\/renderer:ctx2d/m.test(source)) return 'ctx2d';
  return type === 'js' || code?.format === 'pjs'
    ? 'p5'
    : code?.format === 'single'
      ? 'js'
      : null;
}

async function quietly(work) {
  try {
    const result = await work();
    if (result?.error) console.warn('Community index:', result.error.message);
  } catch (error) {
    console.warn('Community index:', error);
  }
}

export function recordActivity(client, userId, kind, targetId) {
  return quietly(() =>
    client
      .from('user_activity')
      .upsert(
        { user_id: userId, kind, target_id: targetId },
        { onConflict: 'user_id,kind,target_id', ignoreDuplicates: true },
      ),
  );
}

function indexThread(client, project, row, userId) {
  return quietly(() =>
    client.from('help_threads').upsert(
      {
        id: row.id,
        project_id: project.id,
        author_id: userId,
        category: row.category,
        language: projectLanguage(project.code, project.type),
        created_at: row.createdAt ?? row.created_at,
      },
      { onConflict: 'id', ignoreDuplicates: true },
    ),
  );
}

/** Call after posting. `created` is the storage server's comment, absent for older replies. */
export async function recordPost(client, project, parent, created, userId) {
  if (!created?.id) return;
  await recordActivity(client, userId, 'comment', created.id);
  if (!parent) {
    if (isThread(created)) await indexThread(client, project, created, userId);
  } else if (isThread(parent) && parent.author_id !== userId) {
    const thread = parent.parent_id ?? parent.id;
    await recordActivity(client, userId, 'answer', thread);
    await quietly(() =>
      client.rpc('mark_help_thread_answered', { p_thread: thread }),
    );
  }
}

/**
 * Catches up threads from before the index existed: authors add their own, and anyone else
 * viewing an answered thread reports it as answered.
 */
export async function syncThreads(client, project, comments, userId) {
  for (const row of comments) {
    if (row.source !== 'v2' || row.parent_id || !isThread(row)) continue;
    if (row.author_id === userId)
      await indexThread(client, project, row, userId);
    else if (
      comments.some(
        (r) => r.parent_id === row.id && r.author_id !== row.author_id,
      )
    )
      await quietly(() =>
        client.rpc('mark_help_thread_answered', { p_thread: row.id }),
      );
  }
}

export function removeThread(client, commentId) {
  return quietly(() =>
    client.from('help_threads').delete().eq('id', commentId),
  );
}
