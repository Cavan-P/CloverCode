/**
 * Runs one program. A new one is made for every run, so it can be killed.
 * @module workers/cppRun
 */
import { runWasi } from '../lib/runWasi';

const mouse = { x: 0, y: 0, down: false };

self.onmessage = async ({ data }) => {
  if (data.type === 'mouse') {
    Object.assign(mouse, data.mouse);
    return;
  }
  const result = await runWasi(data.wasm, {
    stdin: data.stdin,
    mouse,
    onOutput: (stream, text) =>
      self.postMessage({ type: 'output', stream, text }),
    onFrame: (commands) => self.postMessage({ type: 'frame', commands }),
    onTick: () => self.postMessage({ type: 'tick' }),
  });
  self.postMessage({ type: 'done', result });
};
