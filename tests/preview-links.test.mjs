import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import { previewLinkScript } from '../src/lib/previewLinkScript.js';

test('external page links open outside the sandbox on a normal click', () => {
  let handleClick;
  let opened;
  const document = {
    addEventListener(type, listener) {
      assert.equal(type, 'click');
      handleClick = listener;
    },
  };
  const window = {
    open(...args) {
      opened = args;
    },
  };
  runInNewContext(previewLinkScript, { document, window });

  const link = {
    href: 'https://example.com/page',
    getAttribute(name) {
      return name === 'href' ? 'https://example.com/page' : null;
    },
    hasAttribute() {
      return false;
    },
  };
  let prevented = false;
  handleClick({
    button: 0,
    target: { closest: () => link },
    preventDefault() {
      prevented = true;
    },
  });

  assert.equal(prevented, true);
  assert.deepEqual(opened, ['https://example.com/page', '_blank', 'noopener']);
});

test('local links and links with their own target keep native preview behavior', () => {
  let handleClick;
  let opened;
  const document = {
    addEventListener(_type, listener) {
      handleClick = listener;
    },
  };
  const window = {
    open(...args) {
      opened = args;
    },
  };
  runInNewContext(previewLinkScript, { document, window });

  const click = (href, target) => {
    let prevented = false;
    const link = {
      href,
      getAttribute(name) {
        if (name === 'href') return href;
        if (name === 'target') return target;
        return null;
      },
      hasAttribute() {
        return false;
      },
    };
    handleClick({
      button: 0,
      target: { closest: () => link },
      preventDefault() {
        prevented = true;
      },
    });
    return prevented;
  };

  assert.equal(click('about.html'), false);
  assert.equal(click('https://example.com/page', '_blank'), false);
  assert.equal(opened, undefined);
});

test('fragment links update the preview hash and scroll to the anchor', () => {
  let handleClick;
  let scrolledTo;
  let scrollPosition;
  const destination = {
    scrollIntoView() {
      scrolledTo = true;
    },
  };
  const document = {
    addEventListener(_type, listener) {
      handleClick = listener;
    },
    getElementById(id) {
      return id === 'section name' ? destination : null;
    },
    getElementsByName() {
      return [];
    },
  };
  const window = {
    location: { hash: '' },
    scrollTo(x, y) {
      scrollPosition = [x, y];
    },
  };
  runInNewContext(previewLinkScript, { document, window, decodeURIComponent });

  const link = {
    getAttribute(name) {
      return name === 'href' ? '#section%20name' : null;
    },
    hasAttribute() {
      return false;
    },
  };
  let prevented = false;
  handleClick({
    button: 0,
    target: { closest: () => link },
    preventDefault() {
      prevented = true;
    },
  });

  assert.equal(prevented, true);
  assert.equal(window.location.hash, 'section name');
  assert.equal(scrolledTo, true);
  assert.equal(scrollPosition, undefined);
});

test('empty fragments scroll the preview back to the top', () => {
  let handleClick;
  let scrollPosition;
  const document = {
    addEventListener(_type, listener) {
      handleClick = listener;
    },
  };
  const window = {
    location: { hash: '' },
    scrollTo(x, y) {
      scrollPosition = [x, y];
    },
  };
  runInNewContext(previewLinkScript, { document, window, decodeURIComponent });

  const link = {
    getAttribute(name) {
      return name === 'href' ? '#' : null;
    },
    hasAttribute() {
      return false;
    },
  };
  let prevented = false;
  handleClick({
    button: 0,
    target: { closest: () => link },
    preventDefault() {
      prevented = true;
    },
  });

  assert.equal(prevented, true);
  assert.deepEqual(scrollPosition, [0, 0]);
});
