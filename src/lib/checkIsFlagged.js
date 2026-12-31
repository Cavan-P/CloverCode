import { useEffect, useState } from 'react';
import { useAuth } from '../lib/AuthContext';
import { supabase } from '../lib/supabase';
import { contentRequest } from '../lib/content-api';

export default (target, targetType) => {
  const [hasFlagged, setHasFlagged] = useState(false);

  const { session } = useAuth();
  useEffect(() => {
    if (!session?.user.id || !target.id) return;

    (async () => {
      const data = Promise.all([
        supabase
          .from('reports')
          .select('target_id')
          .eq('target_id', target?.id)
          .eq('target_type', targetType)
          .eq('reporter_id', session.user.id),
        contentRequest(`/api/v2/me/reports`, { method: 'GET' }),
      ]).then(([legacy, fresh]) => {
        [
          ...legacy,
          ...fresh.filter(
            (row) =>
              row.targetId === target.id && row.reporterId === session.user.id,
          ),
        ];
      });
      console.log(data);
      setHasFlagged(data.length > 0);
    })();
  }, [session, target, targetType]);

  return hasFlagged;
};
