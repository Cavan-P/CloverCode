import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanTraceback, errorLine } from '../src/lib/pythonDiagnostics.js';

test('hides internal frames and finds the line', () => {
  const text = cleanTraceback(
    'Traceback (most recent call last):\n  File "/lib/x/_base.py", line 5, in run\n  File "main.py", line 2, in <module>\nNameError: a\n',
  );
  assert.ok(!text.includes('_base.py'));
  assert.equal(errorLine(text, 'main.py'), 2);
});
