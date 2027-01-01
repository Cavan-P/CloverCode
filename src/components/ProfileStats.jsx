/**
 * Activity counts shown on a profile.
 * @module components/ProfileStats
 */
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const LABELS = {
  programs: 'Programs',
  votes_given: 'Votes given',
  comments: 'Comments',
  asked: 'Help and questions asked',
  answered: 'Questions answered',
};

export default function ProfileStats({ userId }) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    supabase
      .rpc('get_profile_stats', { p_user: userId })
      .then(({ data, error }) => {
        if (active && !error) setResult({ userId, data });
      });
    return () => {
      active = false;
    };
  }, [userId]);

  if (result?.userId !== userId) return null;
  return (
    <dl className="profile-stats-list">
      {Object.entries(LABELS).map(([key, label]) => (
        <div key={key}>
          <dt>{label}</dt>
          <dd>{result.data[key]}</dd>
        </div>
      ))}
    </dl>
  );
}
