/** Community help feed with filter-aware paging and inline conversations. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import HelpThread from '../components/HelpThread';
import {
  HELP_LANGUAGES,
  HELP_PAGE_SIZE,
  helpFilters,
  loadHelpThreads,
} from '../lib/helpThreads';

export default function Help() {
  const { session } = useAuth();
  const [params, setParams] = useSearchParams();
  const { tab, status, language, order } = helpFilters(params);
  const filterKey = JSON.stringify([
    tab,
    status,
    language,
    order,
    session?.user.id ?? 'guest',
  ]);
  const [request, setRequest] = useState(null);
  const page = request?.key === filterKey ? request.page : 0;
  const attempt = request?.key === filterKey ? request.attempt : 0;
  const requestKey = JSON.stringify([filterKey, page, attempt]);
  const [result, setResult] = useState(null);
  const rows = result?.key === filterKey ? result.rows : [];
  const loading = result?.requestKey !== requestKey;
  const error = !loading && result?.key === filterKey ? result.error : '';
  const hasMore = result?.key === filterKey && result.hasMore;
  const moreRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    loadHelpThreads(
      { tab, status, language, order, page },
      session,
      controller.signal,
    )
      .then((data) => {
        if (controller.signal.aborted) return;
        setResult((current) => {
          const previous =
            page && current?.key === filterKey ? current.rows : [];
          const merged = new Map(previous.map((row) => [row.id, row]));
          for (const row of data.rows) merged.set(row.id, row);
          return {
            ...data,
            rows: [...merged.values()],
            key: filterKey,
            requestKey,
            error: '',
          };
        });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setResult((current) => ({
          key: filterKey,
          requestKey,
          rows: current?.key === filterKey ? current.rows : [],
          count: current?.key === filterKey ? current.count : 0,
          hasMore: true,
          error: error.message,
        }));
      });
    return () => controller.abort();
  }, [
    tab,
    status,
    language,
    order,
    page,
    attempt,
    filterKey,
    requestKey,
    session,
  ]);

  const loadMore = useCallback(() => {
    if (loading) return;
    setRequest({
      key: filterKey,
      page: error ? page : page + 1,
      attempt: attempt + 1,
    });
  }, [loading, filterKey, error, page, attempt, setRequest]);

  useEffect(() => {
    if (
      loading ||
      error ||
      !hasMore ||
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
  }, [loading, error, hasMore, loadMore]);

  function setFilter(name, value) {
    setRequest(null);
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set(name, value);
      else next.delete(name);
      return next;
    });
  }

  function updateThread(id, changes) {
    // A state change may move this request out of the active filter. Reload from
    // page zero so the exact total and subsequent pagination offsets stay valid.
    if (status) {
      setRequest({ key: filterKey, page: 0, attempt: attempt + 1 });
    }
    setResult((current) => {
      if (current?.key !== filterKey) return current;
      return {
        ...current,
        rows: current.rows.map((row) =>
          row.id === id ? { ...row, ...changes } : row,
        ),
      };
    });
  }

  return (
    <main className="help-page">
      <header className="help-hero">
        <h1>Help each other build.</h1>
        <p>Share a fix or help someone get their program working.</p>
      </header>
      <section className="help-toolbar" aria-label="Filter community help">
        <div className="help-filters">
          <label>
            Status
            <select
              aria-label="Status"
              value={status}
              onChange={(event) => setFilter('status', event.target.value)}
            >
              <option value="">Any status</option>
              <option value="unanswered">Needs an answer</option>
              <option value="answered">Answered · open</option>
              <option value="solved">Closed</option>
            </select>
          </label>
          <label>
            Language
            <select
              aria-label="Language"
              value={language}
              onChange={(event) => setFilter('language', event.target.value)}
            >
              <option value="">All languages</option>
              {Object.entries(HELP_LANGUAGES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Sort by
            <select
              aria-label="Order"
              value={order}
              onChange={(event) => setFilter('order', event.target.value)}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </label>
        </div>
        <span className="help-filter-count" role="status" aria-live="polite">
          {result?.key !== filterKey
            ? 'Counting requests…'
            : error
              ? 'Count unavailable'
              : `${result.count?.toLocaleString()} ${result.count === 1 ? 'request' : 'requests'}`}
        </span>
      </section>
      <div className="help-results-heading">
        <h2>Help requests</h2>
        {Boolean(status || language || order !== 'newest') && (
          <button
            type="button"
            onClick={() => {
              setRequest(null);
              setParams({ tab });
            }}
          >
            Clear filters
          </button>
        )}
      </div>
      {rows.length > 0 && (
        <ul className="help-list">
          {rows.map((row) => (
            <li key={`${filterKey}:${row.id}`}>
              <HelpThread
                thread={row}
                session={session}
                onAnswered={(id) => updateThread(id, { answered: true })}
                onSolved={(id, updated) => updateThread(id, updated)}
              />
            </li>
          ))}
        </ul>
      )}
      {loading && (
        <div
          className="help-loading"
          role="status"
          aria-label="Loading help requests"
        >
          {rows.length
            ? 'Loading more requests…'
            : Array.from({ length: Math.min(3, HELP_PAGE_SIZE) }, (_, i) => (
                <div key={i} className="help-placeholder" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
              ))}
        </div>
      )}
      {error && (
        <p className="help-action-error" role="alert">
          {error}
        </p>
      )}
      {!loading && !error && !rows.length && (
        <div className="help-empty">
          <h3>No requests here yet</h3>
          <p>Try a different status or language, or check back later.</p>
        </div>
      )}
      <div className="help-load-more" ref={moreRef}>
        {!loading && (hasMore || error) && (
          <button type="button" className="button-secondary" onClick={loadMore}>
            {error ? 'Retry' : 'Load more requests'}
          </button>
        )}
        {!loading && !error && rows.length > 0 && !hasMore && (
          <span>You’re all caught up.</span>
        )}
      </div>
    </main>
  );
}
