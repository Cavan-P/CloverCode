import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';

test('Learn shows the shared video, disabled courses and useful working links', async () => {
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true, entries: [] },
  });
  try {
    const { default: Learn } = await vite.ssrLoadModule('/src/pages/Learn.jsx');
    const html = renderToString(
      createElement(MemoryRouter, null, createElement(Learn)),
    );
    assert.match(html, /Learn Programming/);
    assert.match(html, /youtube-nocookie\.com\/embed\/wNtxEZG00XQ/);
    assert.match(html, /title="Learn programming — introductory video"/);
    assert.match(html, /loading="lazy"/);
    assert.doesNotMatch(html, /autoplay=1/);
    assert.match(html, /Narrated by Isaac Emerald/);
    assert.doesNotMatch(
      html,
      /Watch on YouTube|A little curiosity goes a long way|Your next adventure/,
    );
    assert.equal((html.match(/disabled=""/g) ?? []).length, 7);
    assert.equal((html.match(/\(Coming Soon\)/g) ?? []).length, 7);
    assert.ok(html.includes('Natural Simulations'));
    assert.ok(html.includes('with jQuery'));
    assert.ok(html.includes('collision detection'));
    assert.ok(html.includes('filter and sort records'));
    assert.ok(html.includes('read form inputs'));
    assert.doesNotMatch(html, /Meet the professional/i);
    assert.match(html, /href="\/docs"/);
    assert.match(html, /href="\/browse"/);
  } finally {
    await vite.close();
  }
});

test('app and landing expose Learn, with the video section before Browse', async () => {
  const root = new URL('../', import.meta.url);
  const app = await readFile(new URL('src/App.jsx', root), 'utf8');
  const landing = await readFile(
    new URL('src/components/Landing/Landing.jsx', root),
    'utf8',
  );
  assert.match(app, /<NavLink to="\/learn">Learn<\/NavLink>/);
  assert.match(app, /<NavLink to="\/docs">Docs<\/NavLink>/);
  assert.match(app, /<NavLink to="\/browse" end>\s*Browse\s*<\/NavLink>/);
  assert.ok(
    app.indexOf('<NavLink to="/docs">') < app.indexOf('<NavLink to="/help">'),
  );
  assert.match(app, /<Route path="\/learn" element=\{<Learn \/>\} \/>/);
  assert.ok(
    landing.indexOf('href="#learn"') < landing.indexOf('href="#programs"'),
  );
  assert.ok(landing.indexOf('id="learn"') < landing.indexOf('<HotPrograms />'));
  assert.ok(landing.includes('<LearnVideo />'));
  assert.doesNotMatch(landing, /href=\{siteRouteUrl\('learn'\)\}/);
  assert.match(
    landing,
    /make something of your own\.\s*<br \/>\s*Our programming courses are in the works\./,
  );
  assert.match(landing, /What is <span>Programming\?<\/span>/);
  assert.doesNotMatch(
    landing,
    /Your first step\.|A world of possibilities\.|Start with curiosity/,
  );
});

test('documentation components do not decorate external links with arrows', async () => {
  const directory = new URL('../src/components/', import.meta.url);
  const names = (await readdir(directory)).filter((name) =>
    /Documentation.*\.jsx$/.test(name),
  );
  for (const name of names) {
    const source = await readFile(new URL(name, directory), 'utf8');
    assert.doesNotMatch(source, /↗|&nearr;|&#8599;/, name);
  }
});
