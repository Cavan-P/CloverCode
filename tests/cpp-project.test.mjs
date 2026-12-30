import test from 'node:test';
import assert from 'node:assert/strict';
import { compileCpp } from '../src/lib/cppCompiler.js';
import { runWasi } from '../src/lib/runWasi.js';
import { DEFAULT_CPP_FILES } from '../src/lib/cppProject.js';

test('the starter program compiles without warnings and reads input', async () => {
  const result = await compileCpp(DEFAULT_CPP_FILES);
  assert.ok(result.ok, result.diagnostics);
  assert.equal(result.diagnostics, '');
  assert.equal(
    (await runWasi(result.wasm, { stdin: 'Ada\n' })).stdout,
    'Hello, Ada!\n',
  );
});
