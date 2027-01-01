import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';
import { getDocumentationSection } from '../src/lib/documentationSections.js';

test('Python programs select Python docs even for data files and stored code', () => {
  assert.equal(
    getDocumentationSection({ type: 'python' }, { activeFileName: 'data.csv' }),
    'python',
  );
  assert.equal(
    getDocumentationSection({ code: { kind: 'python', format: 'multifile' } }),
    'python',
  );
  assert.equal(
    getDocumentationSection({
      type: 'python',
      code: { _code_storage: 'spektor' },
    }),
    'python',
  );
});

test('Python docs share the documentation layout, external references, and Clover notes', async () => {
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true, entries: [] },
  });
  try {
    const { default: PythonDocumentation } = await vite.ssrLoadModule(
      '/src/components/PythonDocumentation.jsx',
    );
    const html = renderToString(
      createElement(MemoryRouter, null, createElement(PythonDocumentation)),
    );
    for (const text of [
      'processing-docs',
      'docs-header',
      'docs-official-links',
      'docs-custom-entry',
      'docs-code-block',
      'CloverCode features',
      'Program input',
      'main.py',
      'pygame-ce',
      'Plotly',
      'JavaScript Promise Integration',
    ])
      assert.ok(html.includes(text), text);
    assert.match(html, /href="\/new\/python"/);
    assert.match(html, /href="https:\/\/docs\.python\.org\/3\/tutorial\/"/);
    assert.equal(
      (html.match(/target="_blank" rel="noopener noreferrer"/g) ?? []).length,
      6,
    );
  } finally {
    await vite.close();
  }
});
