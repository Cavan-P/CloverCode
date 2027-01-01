import { contentRequest } from './content-api';
import { supabase } from './supabase';

export const HELP_PAGE_SIZE = 20;
export const HELP_LANGUAGES = {
  pjs: 'ProcessingJS',
  p5: 'p5.js',
  ctx2d: 'Canvas 2D',
  web: 'Web Development',
  js: 'JavaScript / unspecified renderer',
  cpp: 'C++',
  wat: 'WebAssembly',
  shader: 'GLSL / Shaders',
};

export function helpFilters(params) {
  return {
    tab: 'help',
    status: ['unanswered', 'answered', 'solved'].includes(params.get('status'))
      ? params.get('status')
      : '',
    language: Object.hasOwn(HELP_LANGUAGES, params.get('language'))
      ? params.get('language')
      : '',
    order: params.get('order') === 'oldest' ? 'oldest' : 'newest',
  };
}

/** Fetch only one page of public threads; hydrate bodies only for that page. */
export async function loadHelpThreads(
  { tab, status, language, order, page = 0 },
  session,
  signal,
) {
  let query = supabase
    .from('help_threads')
    .select(
      // Select available thread columns so pending optional migrations cannot
      // prevent reading requests. Disambiguate author from the closing user.
      '*,projects!inner(title,is_published),profiles!help_threads_author_id_fkey(username,avatar_url)',
      { count: 'exact' },
    )
    .eq('category', tab)
    .eq('projects.is_published', true)
    .order('created_at', { ascending: order === 'oldest' })
    .order('id', { ascending: order === 'oldest' })
    .range(page * HELP_PAGE_SIZE, (page + 1) * HELP_PAGE_SIZE - 1);
  if (language) query = query.eq('language', language);
  if (status === 'solved') query = query.eq('solved', true);
  if (status === 'unanswered')
    query = query.eq('answered', false).eq('solved', false);
  if (status === 'answered')
    query = query.eq('answered', true).eq('solved', false);
  const { data, count, error } = await query.abortSignal(signal);
  if (error) throw new Error(error.message);
  const rows = data ?? [];
  const old = rows.length
    ? await supabase
        .from('project_comments')
        .select('id,body')
        .in(
          'id',
          rows.map((row) => row.id),
        )
        .abortSignal(signal)
    : { data: [] };
  if (old.error) throw new Error(old.error.message);
  const bodies = new Map((old.data ?? []).map((row) => [row.id, row.body]));
  const hydrated = await Promise.all(
    rows.map(async (row) => {
      if (bodies.has(row.id))
        return {
          ...row,
          category: tab,
          body: bodies.get(row.id),
          source: 'legacy',
        };
      try {
        const response = await contentRequest(
          `/api/v2/comments/${encodeURIComponent(row.id)}`,
          { session, signal },
        );
        const comment = response.comment ?? response;
        return { ...row, category: tab, body: comment.body, source: 'v2' };
      } catch (error) {
        if (signal?.aborted) throw error;
        return { ...row, category: tab, source: 'v2', bodyError: true };
      }
    }),
  );
  return {
    rows: hydrated,
    count: count ?? rows.length,
    hasMore:
      count == null
        ? rows.length === HELP_PAGE_SIZE
        : (page + 1) * HELP_PAGE_SIZE < count,
  };
}
