import test from 'node:test';
import assert from 'node:assert/strict';
import { compileCpp } from '../src/lib/cppCompiler.js';
import { runWasi } from '../src/lib/runWasi.js';
import { DEFAULT_CPP_FILES } from '../src/lib/cppProject.js';

test('the starter ball compiles cleanly and can be dragged', async () => {
  const result = await compileCpp(DEFAULT_CPP_FILES);
  assert.ok(result.ok, result.diagnostics);
  assert.equal(result.diagnostics, '');

  // Grab the ball where it starts, drag it to the middle, and hold it there.
  const mouse = { x: 200, y: 80, down: false };
  const positions = [];
  let frames = 0;
  await runWasi(result.wasm, {
    mouse,
    onFrame: (commands) => positions.push(commands.at(-1).slice(1, 3)),
    onTick: () => {
      frames += 1;
      if (frames === 1) Object.assign(mouse, { x: 203, y: 83, down: true });
      if (frames === 3) Object.assign(mouse, { x: 100, y: 200 });
      if (frames === 8) throw new Error('enough');
    },
  });
  // The highlight sits up and left of the ball, which keeps the grab offset.
  const [x, y] = positions.at(-1);
  assert.ok(Math.abs(x - 86) < 15 && Math.abs(y - 185) < 15, `${x}, ${y}`);
});
