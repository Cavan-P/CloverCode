import test from 'node:test';
import assert from 'node:assert/strict';
import { createPythonRunner } from '../src/lib/pythonRunner.js';
import { WORKER_SOURCE } from '../src/lib/pythonWorker.js';

function fakePage() {
  let listener;
  const frames = [];
  return {
    frames,
    send: (data, source = frames.at(-1).contentWindow) =>
      listener({ source, data }),
    addEventListener: (_, fn) => (listener = fn),
    removeEventListener() {},
    document: {
      createElement() {
        const frame = {
          contentWindow: { postMessage() {} },
          setAttribute() {},
          remove() {},
        };
        frames.push(frame);
        return frame;
      },
      body: { append() {} },
    },
  };
}

test('worker source is valid JavaScript', () => {
  new Function(WORKER_SOURCE.replace(/^\s*import .*$/m, ''));
});

test('streams output, ignores strangers, reuses the frame and stops', async () => {
  const page = fakePage();
  const runner = createPythonRunner({ page });
  let output = '';
  const first = runner.run([], { onOutput: (text) => (output += text) });
  page.send({ type: 'output', value: 'hi' });
  page.send({ type: 'output', value: 'no' }, {});
  page.send({ type: 'done' });
  assert.deepEqual(await first, { status: 'ok' });
  assert.equal(output, 'hi');

  const second = runner.run([]);
  assert.equal(page.frames.length, 1);
  runner.stop();
  assert.deepEqual(await second, { status: 'stopped' });
});

test('worker splits lines and detects extra packages', () => {
  assert.ok(WORKER_SOURCE.includes(String.raw`split('\n')`));
  assert.ok(WORKER_SOURCE.includes(String.raw`join('\n')`));
  assert.ok(
    WORKER_SOURCE.includes(String.raw`'^\\s*(import|from)\\s+' + name + '\\b'`),
  );
});
