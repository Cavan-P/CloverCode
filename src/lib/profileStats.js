import { withCurrentVoteCounts } from './content-api';

/** Public program votes only, including V2 additions rather than the viewer's voting activity. */
export async function loadReceivedVotes(client, userId, signal) {
  let total = 0;
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await client
      .from('projects')
      .select('id,vote_count,is_published')
      .eq('author_id', userId)
      .eq('is_published', true)
      .order('id', { ascending: true })
      .range(offset, offset + 99)
      .abortSignal(signal);
    if (error) throw new Error(error.message);
    const rows = await withCurrentVoteCounts(data ?? [], { signal });
    total += rows.reduce((sum, row) => sum + Number(row.vote_count || 0), 0);
    if ((data?.length ?? 0) < 100) return total;
  }
}
