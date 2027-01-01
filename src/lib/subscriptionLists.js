/** Bounded compatibility paging across Supabase and V2, without fetching whole lists. */
export const SUBSCRIPTION_PAGE_SIZE = 20;
export const initialSubscriptionCursor = () => ({
  legacyOffset: 0,
  legacyDone: false,
  v2Cursor: null,
  v2Done: false,
});

export async function loadSubscriptionPage({
  client,
  request,
  path,
  userId,
  tab,
  search = '',
  cursor = initialSubscriptionCursor(),
  session,
  signal,
}) {
  const subscribers = tab === 'subscribers';
  const relation = subscribers ? 'subscriber_id' : 'profile_id';
  const ownerColumn = subscribers ? 'profile_id' : 'subscriber_id';
  const term = search.trim();
  let legacyQuery;
  if (!cursor.legacyDone) {
    legacyQuery = client
      .from('profile_subscriptions')
      .select(
        `created_at,${relation},profile:profiles!profile_subscriptions_${relation}_fkey!inner(id,username,avatar_url)`,
      )
      .eq(ownerColumn, userId)
      .order('created_at', { ascending: false })
      .order(relation, { ascending: true })
      .range(
        cursor.legacyOffset,
        cursor.legacyOffset + SUBSCRIPTION_PAGE_SIZE - 1,
      );
    if (term)
      legacyQuery = legacyQuery.ilike(
        'profile.username',
        `%${term.replace(/[\\%_]/g, '\\$&')}%`,
      );
    legacyQuery = legacyQuery.abortSignal(signal);
  }
  const params = new URLSearchParams({ limit: String(SUBSCRIPTION_PAGE_SIZE) });
  if (cursor.v2Cursor) params.set('cursor', cursor.v2Cursor);
  const [legacy, fresh] = await Promise.all([
    legacyQuery ?? { data: [] },
    cursor.v2Done
      ? { items: [], nextCursor: null }
      : request(`${path}?${params}`, { session, signal }),
  ]);
  if (legacy.error) throw new Error(legacy.error.message);
  if (!Array.isArray(fresh?.items))
    throw new Error('Could not read the subscription list. Please retry.');
  if (fresh.nextCursor && fresh.nextCursor === cursor.v2Cursor)
    throw new Error('The subscription list did not advance. Please retry.');
  const ids = [
    ...new Set(
      fresh.items
        .map((row) => (subscribers ? row.userId : row.profileId))
        .filter(Boolean),
    ),
  ];
  const profiles = ids.length
    ? await client
        .from('profiles')
        .select('id,username,avatar_url')
        .in('id', ids)
        .abortSignal(signal)
    : { data: [] };
  if (profiles.error) throw new Error(profiles.error.message);
  const byId = new Map();
  for (const row of legacy.data ?? []) {
    const profile = Array.isArray(row.profile) ? row.profile[0] : row.profile;
    if (profile?.id) byId.set(profile.id, { ...profile, source: 'legacy' });
  }
  for (const profile of profiles.data ?? []) {
    if (!term || profile.username?.toLowerCase().includes(term.toLowerCase()))
      byId.set(profile.id, {
        ...profile,
        source: byId.has(profile.id) ? 'legacy' : 'v2',
      });
  }
  const next = {
    legacyOffset: cursor.legacyOffset + (legacy.data?.length ?? 0),
    legacyDone:
      cursor.legacyDone || (legacy.data?.length ?? 0) < SUBSCRIPTION_PAGE_SIZE,
    v2Cursor: fresh.nextCursor ?? null,
    v2Done: cursor.v2Done || !fresh.nextCursor,
  };
  return {
    rows: [...byId.values()],
    cursor: next,
    hasMore: !next.legacyDone || !next.v2Done,
  };
}

export function mergeSubscriptionRows(previous, incoming) {
  const rows = new Map(previous.map((row) => [row.id, row]));
  for (const row of incoming) {
    const existing = rows.get(row.id);
    rows.set(row.id, {
      ...row,
      source: existing?.source === 'legacy' ? 'legacy' : row.source,
    });
  }
  return [...rows.values()];
}
