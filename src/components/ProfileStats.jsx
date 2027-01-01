/**
 * Activity counts shown on a profile.
 * @module components/ProfileStats
 */
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { loadReceivedVotes } from '../lib/profileStats';

const LABELS = {
  programs: 'Programs',
  votes_received: 'Votes received',
  comments: 'Comments',
  answered: 'Questions answered',
};

export default function ProfileStats({ userId }) {
  const [result, setResult] = useState(null);
  const [votes, setVotes] = useState(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    supabase
      .rpc('get_profile_stats', { p_user: userId })
      .then(({ data, error }) => {
        if (active) setResult({ userId, data: error ? {} : (data ?? {}) });
      })
      .catch(() => {
        if (active) setResult({ userId, data: {} });
      });
    loadReceivedVotes(supabase, userId, controller.signal)
      .then((count) => {
        if (active) setVotes({ userId, count });
      })
      .catch(() => {
        if (active) setVotes({ userId, count: null });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [userId]);

  const stats = result?.userId === userId ? result.data : {};
  return (
    <dl
      className="profile-stats-list"
      aria-label="Profile statistics"
      aria-busy={result?.userId !== userId || votes?.userId !== userId}
    >
      {Object.entries(LABELS).map(([key, label]) => (
        <div key={key}>
          <dt>{label}</dt>
          <dd>
            {(
              key === 'votes_received'
                ? votes?.userId !== userId
                : result?.userId !== userId
            ) ? (
              <span
                className="profile-stat-skeleton loading"
                role="status"
                aria-label={`Loading ${label.toLowerCase()}`}
              />
            ) : key === 'votes_received' ? (
              votes?.userId === userId && votes.count !== null ? (
                votes.count.toLocaleString()
              ) : (
                '—'
              )
            ) : stats[key] == null ? (
              '—'
            ) : (
              Number(stats[key]).toLocaleString()
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
