/**
 * Runs one program. A new one is made for every run, so it can be killed.
 * @module workers/cppRun
 */
import { runWasi } from '../lib/runWasi';

self.onmessage = async ({ data }) => {
  const result = await runWasi(data.wasm, {
    stdin: data.stdin,
    onOutput: (stream, text) =>
      self.postMessage({ type: 'output', stream, text }),
    onFrame: (commands) => self.postMessage({ type: 'frame', commands }),
  });
  self.postMessage({ type: 'done', result });
};
