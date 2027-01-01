/**
 * Runs Python projects in a sandboxed iframe. The interpreter stays loaded
 * between runs. Stop removes the iframe, which also ends endless loops.
 * @module lib/pythonRunner
 */
import { PYTHON_SETUP, WORKER_SOURCE } from './pythonWorker.js';
import { GRAPHICS_SETUP, TURTLE_SOURCE } from './pythonGraphics.js';
import { PYTHON_ENTRY } from './pythonProject.js';

// Relays messages between the page and the worker.
function sandboxHtml() {
  const source = JSON.stringify(WORKER_SOURCE).replace(/</g, '\\u003c');
  return `<script>
// A data: URL, because a sandboxed page cannot start a module worker from a blob:.
const url = 'data:text/javascript;charset=utf-8,' + encodeURIComponent(${source});
const worker = new Worker(url, { type: 'module' });
worker.onmessage = (event) => parent.postMessage(event.data, '*');
worker.onerror = () => parent.postMessage({ type: 'error', value: 'Could not start Python.' }, '*');
onmessage = (event) => { if (event.source === parent) worker.postMessage(event.data); };
</script>`;
}

export function createPythonRunner({ page = window } = {}) {
  let frame = null;
  let loaded = null;
  let finish = null;
  let handlers = {};

  function onMessage({ source, data }) {
    if (!frame || source !== frame.contentWindow) return;
    const { type, value } = data ?? {};
    if (type === 'output') handlers.onOutput?.(String(value));
    else if (type === 'image')
      handlers.onImage?.(`data:image/png;base64,${value}`);
    else if (type === 'frame')
      handlers.onFrame?.(`data:image/png;base64,${value}`);
    else if (type === 'svg')
      handlers.onImage?.(
        `data:image/svg+xml;charset=utf-8,${encodeURIComponent(value)}`,
      );
    else if (type === 'html') handlers.onHtml?.(String(value));
    else if (type === 'input') handlers.onInput?.();
    else if (type === 'status') handlers.onStatus?.(value);
    else if (type === 'done') finish?.({ status: 'ok' });
    else if (type === 'error')
      finish?.({ status: 'error', error: String(value) });
  }
  page.addEventListener('message', onMessage);

  function reset() {
    frame?.remove();
    frame = loaded = null;
  }

  function stop() {
    reset();
    finish?.({ status: 'stopped' });
  }

  return {
    stop,
    send(message) {
      if (finish) frame?.contentWindow.postMessage(message, '*');
    },
    dispose() {
      stop();
      page.removeEventListener('message', onMessage);
    },
    async run(files, { entry = PYTHON_ENTRY, stdin = '', ...callbacks } = {}) {
      if (finish) stop();
      handlers = callbacks;
      const result = new Promise((resolve) => {
        finish = (value) => {
          finish = null;
          resolve(value);
        };
      });
      if (!frame) {
        frame = page.document.createElement('iframe');
        frame.setAttribute('sandbox', 'allow-scripts');
        frame.hidden = true;
        frame.srcdoc = sandboxHtml();
        const created = frame;
        loaded = new Promise((resolve) => (created.onload = resolve));
        page.document.body.append(frame);
      }
      const current = frame;
      loaded.then(() => {
        if (frame === current)
          current.contentWindow.postMessage(
            {
              files,
              entry,
              stdin,
              setup: PYTHON_SETUP,
              graphics: GRAPHICS_SETUP,
              turtle: TURTLE_SOURCE,
            },
            '*',
          );
      });
      return result;
    },
  };
}
