import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import { previewLinkScript } from '../src/lib/previewLinkScript.js';

function clickPreviewLink({ href, target, accepted = true }) {
  let handleClick;
  let prompt;
  let opened;
  let prevented = false;
  const baseURI = 'https://clovercode.org/project/123';
  const url = new URL(href, baseURI);
  const document = {
    baseURI,
    addEventListener(_type, listener) {
      handleClick = listener;
    },
  };
  const window = {
    confirm(message) {
      prompt = message;
      return accepted;
    },
    open(...args) {
      opened = args;
    },
  };
  const link = {
    href: url.href,
    origin: url.origin,
    hostname: url.hostname,
    getAttribute(name) {
      if (name === 'href') return href;
      if (name === 'target') return target;
      return null;
    },
    hasAttribute: () => false,
  };
  runInNewContext(previewLinkScript, { document, window, URL });
  handleClick({
    button: 0,
    target: { closest: () => link },
    preventDefault() {
      prevented = true;
    },
  });
  return { prompt, opened, prevented };
}

test('external page links use the same confirmation as comment links', () => {
  const result = clickPreviewLink({ href: 'https://example.com/page' });
  assert.equal(
    result.prompt,
    "You're leaving this site and going to:\n\nhttps://example.com/page",
  );
  assert.deepEqual(result.opened, [
    'https://example.com/page',
    '_blank',
    'noopener',
  ]);
  assert.equal(result.prevented, true);
});

test('canceling the off-site confirmation prevents navigation', () => {
  const result = clickPreviewLink({
    href: 'https://example.com/page',
    accepted: false,
  });
  assert.equal(
    result.prompt,
    "You're leaving this site and going to:\n\nhttps://example.com/page",
  );
  assert.equal(result.opened, undefined);
  assert.equal(result.prevented, true);
});

test('protocol-relative off-site links use the same confirmation', () => {
  const result = clickPreviewLink({ href: '//example.com/page' });
  assert.equal(
    result.prompt,
    "You're leaving this site and going to:\n\nhttps://example.com/page",
  );
  assert.deepEqual(result.opened, [
    'https://example.com/page',
    '_blank',
    'noopener',
  ]);
});

test('CloverCode links open without an off-site confirmation', () => {
  const result = clickPreviewLink({
    href: 'https://clovercode.org/project/456',
  });
  assert.equal(result.prompt, undefined);
  assert.deepEqual(result.opened, [
    'https://clovercode.org/project/456',
    '_blank',
    'noopener',
  ]);
});

test('off-site links with their own target confirm before native navigation', () => {
  const canceled = clickPreviewLink({
    href: 'https://example.com/page',
    target: '_blank',
    accepted: false,
  });
  assert.equal(
    canceled.prompt,
    "You're leaving this site and going to:\n\nhttps://example.com/page",
  );
  assert.equal(canceled.prevented, true);
  assert.equal(canceled.opened, undefined);

  const accepted = clickPreviewLink({
    href: 'https://example.com/page',
    target: '_blank',
  });
  assert.equal(
    accepted.prompt,
    "You're leaving this site and going to:\n\nhttps://example.com/page",
  );
  assert.equal(accepted.prevented, false);
  assert.equal(accepted.opened, undefined);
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
  assert.equal(click('about.html', '_blank'), false);
  assert.equal(opened, undefined);
});

test('fragment links scroll to the anchor without navigating the sandbox', () => {
  let handleClick;
  let scrollPosition;
  const destination = {
    getBoundingClientRect: () => ({ top: 120 }),
  };
  const document = {
    documentElement: { scrollHeight: 1000 },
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
    scrollY: 40,
    innerHeight: 600,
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
  assert.equal(window.location.hash, '');
  assert.deepEqual(scrollPosition, [0, 160]);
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
