import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

import source from '../src/lib/multiplayer.js';

function sandbox() {
  let time = 0,
    request;
  const sent = [];
  const port = { postMessage: (msg) => sent.push(msg), close() {} };
  const context = {
    performance: { now: () => time },
    MessageChannel: class {
      port1 = port;
      port2 = {};
    },
    window: {
      parent: {
        postMessage: (msg) => {
          request = msg;
        },
      },
    },
    setTimeout: () => 0,
    clearTimeout() {},
    console,
  };
  runInNewContext(source, context);
  return {
    api: context.Clover.multiplayer,
    request: () => request,
    sent,
    tick: (ms) => {
      time += ms;
    },
    receive: (data) => port.onmessage({ data }),
  };
}
const joined = {
  type: 'joined',
  id: 'me',
  roomId: 'r',
  host: 'me',
  capacity: 12,
};

test('no join until requested, public and private requests carry no identity', () => {
  const s = sandbox();
  assert.equal(s.request(), undefined);
  s.api.join();
  assert.equal(
    JSON.stringify(s.request()),
    '{"type":"clover:join","mode":"public"}',
  );
  s.api.create();
  assert.equal(s.request().mode, 'private');
  s.api.join(' 1234567890abcdef ');
  assert.equal(s.request().code, '1234567890ABCDEF');
  assert.equal(s.request().mode, 'invite');
});

test('coalesces early updates and renders local coordinates immediately', () => {
  const s = sandbox();
  const room = s.api.join();
  room.update({ x: 1 });
  room.update({ x: 2 });
  assert.equal(s.sent.length, 0);
  s.receive(joined);
  assert.equal(s.sent.length, 1);
  assert.equal(s.sent[0].data.x, 2);
  s.receive({
    type: 'state',
    host: 'me',
    players: { me: {}, other: { x: 0 } },
  });
  s.tick(50);
  s.receive({
    type: 'state',
    host: 'me',
    players: { me: { x: 1 }, other: { x: 10, vx: 100 } },
  });
  room.update({ x: 80 });
  s.tick(25);
  assert.equal(room.getPlayers().me.x, 80);
  assert.equal(room.getPlayers().other.x, 5);
  s.tick(1000);
  assert.equal(room.getPlayers().other.x, 17.5);
  room.prediction = false;
  assert.equal(room.getPlayers().other.x, 10);
});

test('events, host migration, unsubscribe, validation and shutdown', () => {
  const s = sandbox();
  const room = s.api.join();
  const changes = [];
  const unsubscribe = room.onJoin((id) => changes.push(id));
  room.onLeave((id) => changes.push('-' + id));
  room.onEvent((name, data, from) => changes.push([name, data.x, from]));
  s.receive(joined);
  s.receive({ type: 'state', host: 'me', players: { me: {}, bob: {} } });
  assert.equal(room.isHost, true);
  unsubscribe();
  s.receive({ type: 'state', host: 'alice', players: { me: {}, alice: {} } });
  s.receive({ type: 'event', name: 'jump', from: 'alice', data: { x: 9 } });
  assert.equal(room.isHost, false);
  assert.deepEqual(changes, ['me', 'bob', '-bob', ['jump', 9, 'alice']]);
  for (const invalid of [
    { name: 'hello' },
    { x: Infinity },
    { x: [1] },
    { x: 1e8 },
    { constructor: 1 },
  ])
    assert.throws(() => room.update(invalid));
  assert.throws(() => room.send('illegal name'));
  room.leave();
  assert.equal(s.sent.at(-1).type, 'leave');
  assert.equal(room.connected, false);
  assert.equal(room.update({ x: 1 }), false);
});
