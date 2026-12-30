import test from 'node:test';
import assert from 'node:assert/strict';
import { compileCpp } from '../src/lib/cppCompiler.js';
import { runWasi } from '../src/lib/runWasi.js';

const build = async (source) => {
  const result = await compileCpp([{ name: 'main.cpp', content: source }]);
  assert.ok(result.ok, result.diagnostics);
  return result.wasm;
};

test('compiles and runs the standard library with input', async () => {
  const wasm = await build(`
    #include <iostream>
    #include <string>
    #include <vector>
    int main() {
      std::string name;
      std::cin >> name;
      std::vector<int> v{1, 2, 3};
      std::cout << "Hello " << name << " " << v.size() << std::endl;
    }`);
  const run = await runWasi(wasm, { stdin: 'Clover\n' });
  assert.equal(run.stdout, 'Hello Clover 3\n');
  assert.equal(run.exitCode, 0);
});

test('links several files, including folders', async () => {
  const result = await compileCpp([
    {
      name: 'main.cpp',
      content: '#include "lib/add.h"\nint main() { return add(2, 3); }',
    },
    { name: 'lib/add.h', content: 'int add(int a, int b);' },
    {
      name: 'lib/add.cpp',
      content: '#include "add.h"\nint add(int a, int b) { return a + b; }',
    },
  ]);
  assert.ok(result.ok, result.diagnostics);
  assert.equal((await runWasi(result.wasm)).exitCode, 5);
});

test('reports compile errors with file and line', async () => {
  const result = await compileCpp([
    { name: 'main.cpp', content: 'int main() {\n  oops;\n}' },
  ]);
  assert.equal(result.ok, false);
  assert.match(result.diagnostics, /main\.cpp:2:3: error/);
});

test('stops runaway output', async () => {
  const wasm = await build(
    '#include <cstdio>\nint main() { while (true) puts("spam"); }',
  );
  assert.match((await runWasi(wasm)).error, /Too much output/);
});

test('reports a crash instead of throwing', async () => {
  const wasm = await build('#include <cstdlib>\nint main() { std::abort(); }');
  const run = await runWasi(wasm);
  assert.equal(run.exitCode, 1);
  assert.ok(run.error);
});

test('draws with clover.h', async () => {
  const wasm = await build(`
    #include "clover.h"
    int main() {
      clover::triangle(0, 0, 10, 0, 5, 8, clover::color::red);
    }`);
  const frames = [];
  await runWasi(wasm, { onFrame: (commands) => frames.push(...commands) });
  assert.deepEqual(frames, [['triangle', 0, 0, 10, 0, 5, 8, 0xef4444]]);
});
