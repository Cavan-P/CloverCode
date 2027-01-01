import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lastHelpReply } from '../src/lib/helpReplies.js';

test('closed label follows chronological time, not tree display order', () => {
  const nested = { id: 'nested', created_at: '2026-12-30T12:00:00Z' };
  const replies = [
    { id: 'first', created_at: '2026-12-30T10:00:00Z', replies: [nested] },
    { id: 'second', created_at: '2026-12-30T11:00:00Z' },
  ];
  assert.equal(lastHelpReply(replies), nested);
  assert.equal(lastHelpReply([]), null);
});

test('equal timestamps use a stable ID tie-breaker', () => {
  assert.equal(
    lastHelpReply([
      { id: 'a', created_at: 'same' },
      { id: 'b', created_at: 'same' },
    ]).id,
    'b',
  );
});
