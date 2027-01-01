import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';
import { PROGRAM_PAGE_SIZE } from './programPagination';

/** Hydrate only the visible, sorted slice of a profile's lightweight project index. */
export default function useProfileProgramCards(index, active = true) {
  const [limit, setLimit] = useState(PROGRAM_PAGE_SIZE);
  const [cards, setCards] = useState(() => new Map());
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const moreRef = useRef(null);
  const selected = index.slice(0, limit);
  const missing = selected
    .filter((project) => !cards.has(project.id))
    .map((project) => project.id)
    .join(',');
  const loading =
    Boolean(missing) &&
    !(result?.ids === missing && result?.attempt === attempt);
  const error =
    result?.ids === missing && result?.attempt === attempt ? result.error : '';
  const loadMore = useCallback(() => {
    if (!active || loading) return;
    if (error) setAttempt((value) => value + 1);
    else setLimit((value) => value + PROGRAM_PAGE_SIZE);
  }, [active, loading, error]);

  useEffect(() => {
    if (!active || !missing) return;
    const controller = new AbortController();
    async function load() {
      const { data, error } = await supabase
        .from('projects')
        .select(
          'id,title,tags,canvas_width,canvas_height,thumbnail:code->>thumbnail',
        )
        .in('id', missing.split(','))
        .abortSignal(controller.signal);
      if (error) throw new Error(error.message);
      if (controller.signal.aborted) return;
      const byId = new Map(
        (data ?? []).map((project) => [project.id, project]),
      );
      setCards((current) => {
        const next = new Map(current);
        for (const id of missing.split(',')) next.set(id, byId.get(id) ?? null);
        return next;
      });
      setResult({ ids: missing, attempt, error: '' });
    }
    void load().catch((error) => {
      if (!controller.signal.aborted)
        setResult({ ids: missing, attempt, error: error.message });
    });
    return () => controller.abort();
  }, [active, missing, attempt]);

  useEffect(() => {
    if (
      !active ||
      loading ||
      error ||
      limit >= index.length ||
      !moreRef.current ||
      typeof IntersectionObserver === 'undefined'
    )
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          loadMore();
        }
      },
      { rootMargin: '300px' },
    );
    observer.observe(moreRef.current);
    return () => observer.disconnect();
  }, [active, loading, error, limit, index.length, loadMore]);

  return {
    projects: selected
      .filter((project) => cards.get(project.id))
      .map((project) => ({ ...cards.get(project.id), ...project })),
    pending: selected.filter((project) => !cards.has(project.id)).length,
    loading,
    error,
    moreRef,
    loadMore,
    hasMore: limit < index.length,
  };
}
