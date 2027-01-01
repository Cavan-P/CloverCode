import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  loadSubscriptionPage,
  mergeSubscriptionRows,
} from '../src/lib/subscriptionLists.js';

function fixture({
  legacy = [],
  fresh = [],
  profiles = [],
  nextCursor = null,
  legacyError = null,
} = {}) {
  const calls = [];
  const client = {
    from(table) {
      const q = {};
      for (const method of [
        'select',
        'eq',
        'order',
        'range',
        'ilike',
        'in',
        'abortSignal',
      ])
        q[method] = (...args) => {
          calls.push([table, method, ...args]);
          return q;
        };
      q.then = (resolve) =>
        Promise.resolve(
          table === 'profiles'
            ? { data: profiles }
            : { data: legacy, error: legacyError },
        ).then(resolve);
      return q;
    },
  };
  return {
    calls,
    client,
    request: async (...args) => {
      calls.push(['v2', ...args]);
      return { items: fresh, nextCursor };
    },
    path: '/api/v2/me/subscriptions',
    userId: 'me',
    tab: 'subscriptions',
  };
}

test('initial reads are bounded and merge duplicates conservatively', async () => {
  const f = fixture({
    legacy: [{ profile: { id: 'a', username: 'Alpha' } }],
    fresh: [{ profileId: 'a' }, { profileId: 'b' }],
    profiles: [
      { id: 'a', username: 'Alpha' },
      { id: 'b', username: 'Beta' },
    ],
  });
  const page = await loadSubscriptionPage(f);
  assert.deepEqual(
    page.rows.map((r) => [r.id, r.source]),
    [
      ['a', 'legacy'],
      ['b', 'v2'],
    ],
  );
  assert.ok(f.calls.some((c) => c[1] === 'range' && c[2] === 0 && c[3] === 19));
  assert.ok(f.calls.some((c) => c[0] === 'v2' && c[1].endsWith('?limit=20')));
  assert.equal(page.hasMore, false);
});

test('search filters legacy on the server and V2 hydrated usernames literally', async () => {
  const f = fixture({
    fresh: [{ userId: 'a' }, { userId: 'b' }],
    profiles: [
      { id: 'a', username: 'A_%' },
      { id: 'b', username: 'Other' },
    ],
    nextCursor: 'next',
  });
  const page = await loadSubscriptionPage({
    ...f,
    tab: 'subscribers',
    search: '_%',
  });
  assert.equal(page.rows.length, 1);
  assert.ok(f.calls.some((c) => c[1] === 'ilike' && c[3] === '%\\_\\%%'));
  assert.ok(f.calls.some((c) => c[1] === 'eq' && c[2] === 'profile_id'));
  assert.equal(page.hasMore, true);
});

test('next page uses independent cursors and skips completed sources', async () => {
  const f = fixture();
  await loadSubscriptionPage({
    ...f,
    cursor: {
      legacyOffset: 20,
      legacyDone: true,
      v2Cursor: 'a+b',
      v2Done: false,
    },
  });
  assert.ok(!f.calls.some((c) => c[0] === 'profile_subscriptions'));
  assert.ok(
    f.calls.some((c) => c[0] === 'v2' && c[1].includes('cursor=a%2Bb')),
  );
});

test('source failures reject without silently dropping a source', async () => {
  await assert.rejects(
    loadSubscriptionPage(fixture({ legacyError: { message: 'Offline' } })),
    /Offline/,
  );
});

test('full legacy pages advance offsets without eager reads', async () => {
  const f = fixture({
    legacy: Array.from({ length: 20 }, (_, index) => ({
      profile: { id: String(index) },
    })),
  });
  const page = await loadSubscriptionPage(f);
  assert.equal(page.cursor.legacyOffset, 20);
  assert.equal(page.cursor.legacyDone, false);
  assert.equal(page.cursor.v2Done, true);
  assert.equal(page.hasMore, true);
  assert.equal(f.calls.filter((call) => call[0] === 'v2').length, 1);
});

test('repeated V2 cursor fails instead of endlessly rereading the same page', async () => {
  const f = fixture({ nextCursor: 'same' });
  await assert.rejects(
    loadSubscriptionPage({
      ...f,
      cursor: {
        legacyOffset: 0,
        legacyDone: true,
        v2Cursor: 'same',
        v2Done: false,
      },
    }),
    /did not advance/,
  );
});

test('merge deduplicates across pages and preserves read-only legacy records', () => {
  assert.deepEqual(
    mergeSubscriptionRows(
      [{ id: 'a', source: 'legacy' }],
      [
        { id: 'a', source: 'v2' },
        { id: 'b', source: 'v2' },
      ],
    ),
    [
      { id: 'a', source: 'legacy' },
      { id: 'b', source: 'v2' },
    ],
  );
});
