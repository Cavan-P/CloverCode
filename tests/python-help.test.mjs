import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { projectLanguage, recordPost } from '../src/lib/communityIndex.js';

test('Python help uses Python rather than the multifile web fallback', async () => {
  assert.equal(
    projectLanguage({ kind: 'python', format: 'multifile' }, 'python'),
    'python',
  );
  assert.equal(
    projectLanguage({ _code_storage: 'spektor' }, 'python'),
    'python',
  );
  assert.equal(projectLanguage(null, 'python'), 'python');
  const rows = [];
  const client = {
    from: (table) => ({
      upsert: async (row) => {
        rows.push([table, row]);
        return { error: null };
      },
    }),
  };
  await recordPost(
    client,
    {
      id: 'project',
      type: 'python',
      code: { format: 'multifile', kind: 'python' },
    },
    null,
    { id: 'request', category: 'help', createdAt: '2026-12-30T12:00:00Z' },
    'author',
  );
  assert.equal(
    rows.find(([table]) => table === 'help_threads')[1].language,
    'python',
  );
});

test('other Help renderers retain their specific tags', () => {
  assert.equal(projectLanguage({ format: 'multifile' }, 'html'), 'web');
  for (const renderer of ['pjs', 'p5', 'ctx2d'])
    assert.equal(projectLanguage({ renderer }, 'js'), renderer);
  for (const kind of ['cpp', 'wat', 'shader'])
    assert.equal(projectLanguage({ kind, format: 'multifile' }), kind);
});

test('migration versions are unique and the final Help constraint retains Python', async () => {
  const dir = new URL('../supabase/migrations/', import.meta.url);
  const names = (await readdir(dir)).filter((name) =>
    /^\d+_.*\.sql$/.test(name),
  );
  const versions = names.map((name) => name.split('_')[0]);
  assert.equal(new Set(versions).size, versions.length);
  const sql = await readFile(
    new URL('20261231040000_help_language_filters.sql', dir),
    'utf8',
  );
  assert.match(sql, /'shader', 'python'/);
  assert.match(
    sql,
    /when p_code->>'kind' in \('cpp', 'wat', 'shader', 'python'\)/,
  );
});
