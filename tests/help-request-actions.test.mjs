import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setHelpRequestClosed } from '../src/lib/helpRequestActions.js';

test('closing requires a nonblank reason before posting or closing', async () => {
  for (const reason of ['', ' \n\t ', 'a'.repeat(5001)]) {
    await assert.rejects(setHelpRequestClosed({}, 'thread', true, reason));
  }
});

test('closing posts the reason then uses the existing solved action', async () => {
  const calls = [];
  const client = {
    async rpc(name, args) {
      calls.push([name, args]);
      return { error: null };
    },
  };
  const updated = await setHelpRequestClosed(
    client,
    'thread',
    true,
    ' Fixed! ',
    {
      postReason: async (body) => calls.push(['reply', body]),
    },
  );
  assert.deepEqual(calls, [
    ['reply', 'Fixed!'],
    ['set_help_thread_solved', { p_thread: 'thread', p_solved: true }],
  ]);
  assert.deepEqual(updated, { id: 'thread', solved: true });
});

test('reopening requires a response and opens before posting it', async () => {
  const calls = [];
  const client = {
    async rpc(name, args) {
      calls.push('open');
      assert.equal(name, 'set_help_thread_solved');
      assert.deepEqual(args, { p_thread: 'thread', p_solved: false });
      return { error: null };
    },
  };
  assert.equal(
    (
      await setHelpRequestClosed(client, 'thread', false, 'Still need help', {
        postReason: async (body) => {
          assert.equal(body, 'Still need help');
          calls.push('reply');
        },
      })
    ).solved,
    false,
  );
  assert.deepEqual(calls, ['open', 'reply']);
  await assert.rejects(setHelpRequestClosed({}, 'thread', false, ' '));
});

test('failed reopening reply attempts to restore the closed state', async () => {
  const states = [];
  const client = {
    async rpc(name, args) {
      states.push(args.p_solved);
      return { error: null };
    },
  };
  await assert.rejects(
    setHelpRequestClosed(client, 'thread', false, 'Need more help', {
      postReason: async () => {
        throw new Error('Could not post');
      },
    }),
    /Could not post/,
  );
  assert.deepEqual(states, [false, true]);
});

test('failed reason posting never closes the request', async () => {
  await assert.rejects(
    setHelpRequestClosed({}, 'thread', true, 'Fixed', {
      postReason: async () => {
        throw new Error('Cannot post');
      },
    }),
    /Cannot post/,
  );
});

test('retrying a failed close does not repost the reason', async () => {
  let posted = false,
    replies = 0,
    attempts = 0;
  const client = {
    async rpc() {
      return { error: ++attempts === 1 ? { message: 'Try again' } : null };
    },
  };
  const options = () => ({
    reasonPosted: posted,
    postReason: async () => {
      replies++;
    },
    onReasonPosted: () => {
      posted = true;
    },
  });
  await assert.rejects(
    setHelpRequestClosed(client, 'thread', true, 'Fixed', options()),
    /Try again/,
  );
  await setHelpRequestClosed(client, 'thread', true, 'Fixed', options());
  assert.equal(replies, 1);
  assert.equal(attempts, 2);
});
