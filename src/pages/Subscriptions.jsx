/** Compact, searchable subscription lists with bounded compatibility paging. */
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ProfileAvatar from '../components/ProfileAvatar';
import { useAuth } from '../lib/AuthContext';
import { supabase } from '../lib/supabase';
import { contentId, contentRequest } from '../lib/content-api';
import {
  initialSubscriptionCursor,
  loadSubscriptionPage,
  mergeSubscriptionRows,
} from '../lib/subscriptionLists';

const tabs = [
  { id: 'subscriptions', label: 'Subscriptions' },
  { id: 'subscribers', label: 'Subscribers' },
];

export default function Subscriptions() {
  const { id } = useParams();
  const { session, loading: authLoading } = useAuth();
  const userId = session?.user.id;
  const [tab, setTab] = useState('subscriptions');
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [actionError, setActionError] = useState('');
  const [pendingId, setPendingId] = useState('');
  const [requestPage, setRequestPage] = useState(null);
  const moreRef = useRef(null);
  const pendingRef = useRef(false);
  const access = Boolean(userId && userId === id);
  const key = JSON.stringify([id, userId, tab, term]);
  const rows = result?.key === key ? result.rows : [];
  const error = result?.key === key ? result.error : '';
  const cursor = requestPage?.key === key ? requestPage.cursor : null;
  const requestKey = JSON.stringify([key, cursor, attempt]);
  const loading = access && result?.requestKey !== requestKey;
  const hasMore = result?.key === key && result.hasMore;
  const debouncing = search.trim() !== term;

  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!access) return;
    const controller = new AbortController();
    const path =
      tab === 'subscriptions'
        ? '/api/v2/me/subscriptions'
        : `/api/v2/profiles/${contentId(userId)}/subscribers`;
    loadSubscriptionPage({
      client: supabase,
      request: contentRequest,
      path,
      userId,
      tab,
      search: term,
      cursor: cursor ?? initialSubscriptionCursor(),
      session,
      signal: controller.signal,
    })
      .then((data) => {
        if (controller.signal.aborted) return;
        setResult((current) => ({
          ...data,
          key,
          requestKey,
          error: '',
          rows: mergeSubscriptionRows(
            cursor && current?.key === key ? current.rows : [],
            data.rows,
          ),
        }));
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setResult((current) => ({
          ...(current?.key === key ? current : {}),
          key,
          requestKey,
          rows: current?.key === key ? current.rows : [],
          error: error.message,
        }));
      });
    return () => controller.abort();
  }, [access, key, requestKey, tab, userId, term, cursor, session]);

  useEffect(() => {
    if (
      loading ||
      error ||
      debouncing ||
      !hasMore ||
      !moreRef.current ||
      typeof IntersectionObserver === 'undefined'
    )
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          setRequestPage({ key, cursor: result.cursor });
        }
      },
      { rootMargin: '200px' },
    );
    observer.observe(moreRef.current);
    return () => observer.disconnect();
  }, [loading, error, debouncing, hasMore, key, result]);

  async function unsubscribe(profileId) {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPendingId(profileId);
    setActionError('');
    try {
      const row = rows.find((row) => row.id === profileId);
      if (!row || row.source !== 'v2')
        throw new Error('Older subscriptions are temporarily read-only.');
      await contentRequest(
        `/api/v2/profiles/${contentId(profileId)}/subscription`,
        { method: 'DELETE', session },
      );
      setResult((current) =>
        current?.key === key
          ? {
              ...current,
              rows: current.rows.filter((row) => row.id !== profileId),
            }
          : current,
      );
    } catch (error) {
      setActionError(error.message);
    } finally {
      pendingRef.current = false;
      setPendingId('');
    }
  }

  const label = tabs.find((item) => item.id === tab).label;
  return (
    <main className="subscriptions-page">
      <section className="subscriptions-body">
        <div
          className="subscription-main-tabs"
          role="tablist"
          aria-label="Subscriptions and subscribers"
        >
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`sub-page-tab-${item.id}`}
              className={`sub-page-main-tab${tab === item.id ? ' is-active' : ''}`}
              aria-selected={tab === item.id}
              aria-controls="sub-page-tab-content"
              onClick={() => {
                setTab(item.id);
                setSearch('');
                setTerm('');
                setActionError('');
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
        <h1>Your {label}</h1>
        {access && (
          <div className="subscription-search">
            <label htmlFor="subscription-search">
              Search {tab} by username
            </label>
            <input
              id="subscription-search"
              type="search"
              value={search}
              maxLength={100}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by username…"
            />
            {search && (
              <button
                type="button"
                className="subscription-clear"
                onClick={() => {
                  setSearch('');
                  setTerm('');
                }}
              >
                Clear search
              </button>
            )}
          </div>
        )}
        <div
          id="sub-page-tab-content"
          className="subscription-results"
          role="tabpanel"
          aria-labelledby={`sub-page-tab-${tab}`}
          aria-busy={loading || debouncing}
        >
          {authLoading ? (
            <p role="status">Loading account…</p>
          ) : !session ? (
            <p>Log in to see your {tab}.</p>
          ) : !access ? (
            <p>
              You can only view your own {tab}.{' '}
              <Link to={`/subscriptions/${userId}`}>Go to yours</Link>
            </p>
          ) : (
            <>
              {actionError && (
                <p className="state-error" role="alert">
                  {actionError}
                </p>
              )}
              <ul className="subscription-list">
                {rows.map((row) => (
                  <li className="subscription-row" key={row.id}>
                    <Link
                      className="subscription-profile"
                      to={`/profile/${row.id}`}
                    >
                      <ProfileAvatar avatarUrl={row.avatar_url} size="small" />
                      <span>{row.username || 'New creator'}</span>
                    </Link>
                    {tab === 'subscriptions' &&
                      (row.source === 'legacy' ? (
                        <span
                          className="subscription-saved"
                          title="Older subscriptions are temporarily read-only"
                        >
                          Saved
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="button-secondary subscription-unsubscribe"
                          disabled={Boolean(pendingId)}
                          onClick={() => void unsubscribe(row.id)}
                        >
                          {pendingId === row.id ? 'Removing…' : 'Unsubscribe'}
                        </button>
                      ))}
                  </li>
                ))}
              </ul>
              {(loading || debouncing) && (
                <div
                  className="subscription-loading"
                  role="status"
                  aria-label={`Loading ${tab}`}
                >
                  {[0, 1, 2].map((index) => (
                    <div
                      className="subscription-row-skeleton loading"
                      aria-hidden="true"
                      key={index}
                    />
                  ))}
                </div>
              )}
              {error && (
                <p className="state-error" role="alert">
                  Could not load {tab}: {error}{' '}
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={() => setAttempt((value) => value + 1)}
                  >
                    Retry
                  </button>
                </p>
              )}
              {!loading && !debouncing && !error && !rows.length && (
                <p className="subscription-empty">
                  {term
                    ? hasMore
                      ? 'No matches in the records checked yet. More records will be searched as you scroll.'
                      : 'No matching usernames.'
                    : tab === 'subscriptions'
                      ? 'You haven’t subscribed to anyone yet.'
                      : 'You don’t have any subscribers yet.'}
                </p>
              )}
              <div className="subscription-more" ref={moreRef}>
                {!loading && !debouncing && !error && hasMore && (
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={() =>
                      setRequestPage({ key, cursor: result.cursor })
                    }
                  >
                    {term ? 'Search more records' : 'Load more'}
                  </button>
                )}
                {!loading &&
                  !debouncing &&
                  !error &&
                  !hasMore &&
                  rows.length > 0 && (
                    <span>
                      All {term ? 'matching ' : ''}
                      {tab} loaded.
                    </span>
                  )}
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
