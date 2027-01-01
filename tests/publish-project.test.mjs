import assert from 'node:assert/strict';
import { test } from 'node:test';
import { publishProject, publicationDraft } from '../src/lib/publishProject.js';

test('only an author of a saved program can quick-publish', async () => {
  for (const [project, user] of [
    [{ id: 'p', author_id: 'owner' }, 'other'],
    [{ author_id: 'owner', newly_made: true }, 'owner'],
    [{ id: 'p', author_id: 'owner' }, null],
  ]) {
    await assert.rejects(publishProject({}, project, user), /Only the author/);
  }
});

test('quick-publish updates visibility only, scopes author and returns saved metadata', async () => {
  const calls = [];
  const saved = {
    id: 'p',
    title: 'Saved title',
    is_published: true,
    is_hidden: false,
  };
  const query = {};
  for (const method of ['update', 'eq', 'select'])
    query[method] = (...args) => {
      calls.push([method, ...args]);
      return query;
    };
  query.maybeSingle = async () => ({ data: saved, error: null });
  const result = await publishProject(
    {
      from: (table) => {
        assert.equal(table, 'projects');
        return query;
      },
    },
    { id: 'p', title: 'Unsaved editor title', author_id: 'owner' },
    'owner',
  );
  assert.equal(result, saved);
  assert.deepEqual(calls[0], [
    'update',
    { is_published: true, is_hidden: false },
  ]);
  assert.ok(
    calls.some(
      (call) =>
        call[0] === 'eq' && call[1] === 'author_id' && call[2] === 'owner',
    ),
  );
});

test('publish errors and rejected updates are not reported as success', async () => {
  for (const response of [
    { data: null },
    { error: { message: 'Denied' } },
    { data: { is_published: false } },
  ]) {
    const query = {
      update: () => query,
      eq: () => query,
      select: () => query,
      maybeSingle: async () => response,
    };
    await assert.rejects(
      publishProject(
        { from: () => query },
        { id: 'p', author_id: 'owner' },
        'owner',
      ),
    );
  }
});

test('announcement draft includes saved name and link and respects the 500 character limit', () => {
  assert.equal(
    publicationDraft(
      { id: 'p', title: 'My program' },
      'https://clovercode.org',
    ),
    'New Program: My program - https://clovercode.org/project/p',
  );
  const long = publicationDraft(
    { id: 'p', title: 'A'.repeat(900) },
    'https://clovercode.org',
  );
  assert.equal(long.length, 500);
  assert.ok(long.endsWith('https://clovercode.org/project/p'));
});
