/**
 * Community help: recent help requests and questions across all programs.
 * @module pages/Help
 */
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';
import { contentRequest } from '../lib/content-api';
import timeAgo from '../lib/timeAgo';

const PAGE = 20;
const LANGUAGES = {
  pjs: 'Processing.js',
  web: 'HTML / CSS / JS',
  js: 'JavaScript',
  cpp: 'C++',
  python: 'Python',
  wat: 'WebAssembly',
  shader: 'Shaders',
};

async function loadThreads({ tab, status, language, order, limit }, session) {
  let query = supabase
    .from('help_threads')
    .select(
      'id,project_id,author_id,language,answered,solved,created_at,projects!inner(title,is_published),profiles(username)',
      { count: 'exact' },
    )
    .eq('category', tab)
    .eq('projects.is_published', true)
    .order('created_at', { ascending: order === 'oldest' })
    .range(0, limit - 1);
  if (language) query = query.eq('language', language);
  if (status === 'solved') query = query.eq('solved', true);
  if (status === 'unanswered')
    query = query.eq('answered', false).eq('solved', false);
  if (status === 'answered') query = query.eq('answered', true);
  const { data, count, error } = await query;
  if (error) throw new Error(error.message);

  const older = data.length
    ? await supabase
        .from('project_comments')
        .select('id,body')
        .in(
          'id',
          data.map((row) => row.id),
        )
    : { data: [] };
  const bodies = new Map((older.data ?? []).map((row) => [row.id, row.body]));
  await Promise.all(
    data
      .filter((row) => !bodies.has(row.id))
      .map((row) =>
        contentRequest(`/api/v2/comments/${encodeURIComponent(row.id)}`, {
          session,
        })
          .then((comment) => bodies.set(row.id, comment.body))
          .catch(() => {}),
      ),
  );
  return {
    count,
    rows: data.map((row) => ({ ...row, body: bodies.get(row.id) })),
  };
}

export default function Help() {
  const { session } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'questions' ? 'questions' : 'help';
  const status = params.get('status') ?? '';
  const language = params.get('language') ?? '';
  const order = params.get('order') ?? 'newest';
  const filterKey = `${tab}:${status}:${language}:${order}`;
  const [page, setPage] = useState({ key: '', limit: PAGE });
  const limit = page.key === filterKey ? page.limit : PAGE;
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState({ key: '', rows: [], count: 0 });
  const loading = result.key !== filterKey;

  useEffect(() => {
    let active = true;
    loadThreads({ tab, status, language, order, limit }, session)
      .then((data) => active && setResult({ key: filterKey, ...data }))
      .catch(
        (error) =>
          active &&
          setResult({
            key: filterKey,
            rows: [],
            count: 0,
            error: error.message,
          }),
      );
    return () => {
      active = false;
    };
  }, [tab, status, language, order, limit, session, filterKey, refresh]);

  function setFilter(name, value) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set(name, value);
      else next.delete(name);
      return next;
    });
  }

  async function toggleSolved(row) {
    const { error } = await supabase.rpc('set_help_thread_solved', {
      p_thread: row.id,
      p_solved: !row.solved,
    });
    if (error) window.alert(error.message);
    else setRefresh((value) => value + 1);
  }

  return (
    <main className="help-page">
      <h1>Community help</h1>
      <div className="help-tabs" role="group" aria-label="Type">
        {[
          ['help', 'Help requests'],
          ['questions', 'Questions'],
        ].map(([value, label]) => (
          <button
            type="button"
            key={value}
            aria-pressed={tab === value}
            onClick={() => setFilter('tab', value)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="help-filters">
        <select
          aria-label="Status"
          value={status}
          onChange={(e) => setFilter('status', e.target.value)}
        >
          <option value="">Any status</option>
          <option value="unanswered">Unanswered</option>
          <option value="answered">Answered</option>
          <option value="solved">Solved</option>
        </select>
        <select
          aria-label="Language"
          value={language}
          onChange={(e) => setFilter('language', e.target.value)}
        >
          <option value="">All languages</option>
          {Object.entries(LANGUAGES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-label="Order"
          value={order}
          onChange={(e) => setFilter('order', e.target.value)}
        >
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
        </select>
      </div>
      {loading && <p role="status">Loading…</p>}
      {!loading && result.error && <p role="alert">{result.error}</p>}
      {!loading && !result.error && !result.rows.length && (
        <p>Nothing matches these filters.</p>
      )}
      {!loading && (
        <ul className="help-list">
          {result.rows.map((row) => (
            <li key={row.id}>
              <Link to={`/project/${row.project_id}?comment=${row.id}`}>
                {row.projects.title}
              </Link>
              <p>{row.body ?? 'Open the program to read this post.'}</p>
              <small>
                {row.profiles?.username} · {timeAgo(row.created_at)}
                {row.language && ` · ${LANGUAGES[row.language]}`} ·{' '}
                {row.solved
                  ? 'Solved'
                  : row.answered
                    ? 'Answered'
                    : 'Unanswered'}
              </small>
              {session?.user.id === row.author_id && (
                <button type="button" onClick={() => toggleSolved(row)}>
                  {row.solved ? 'Reopen' : 'Mark solved'}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!loading && result.rows.length < result.count && (
        <button
          type="button"
          onClick={() => setPage({ key: filterKey, limit: limit + PAGE })}
        >
          Load more
        </button>
      )}
    </main>
  );
}
