/**
 * Source of the worker that runs Python (Pyodide). It is a string because it is
 * started inside a sandboxed iframe, away from the site's origin and storage.
 * @module lib/pythonWorker
 */
export const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v314.0.3/full/';

// Runs before user code: plt.show() sends each figure to the page as a PNG.
export const PYTHON_SETUP = `
import base64, io, os, sys

def _send_figures(*args, **kwargs):
    plt = sys.modules.get("matplotlib.pyplot")
    if plt is None:
        return
    for number in plt.get_fignums():
        buffer = io.BytesIO()
        plt.figure(number).savefig(buffer, format="png", bbox_inches="tight")
        _emit_image(base64.b64encode(buffer.getvalue()).decode())
    plt.close("all")

def _prepare():
    os.environ["MPLBACKEND"] = "Agg"
    root = os.getcwd()
    if root not in sys.path:
        sys.path.insert(0, root)
    # Forget the project's own modules, so edits apply on the next run.
    for name, module in list(sys.modules.items()):
        if (getattr(module, "__file__", None) or "").startswith(root + "/"):
            del sys.modules[name]
    if "matplotlib.pyplot" in sys.modules:
        sys.modules["matplotlib.pyplot"].close("all")
`;

export const WORKER_SOURCE = `
import { loadPyodide } from '${PYODIDE_URL}pyodide.mjs';

// Not part of Pyodide's own packages, so installed from PyPI when imported.
const EXTRAS = { seaborn: 'seaborn', plotly: 'plotly' };
const LIMIT = 200000;
let ready;
let printed = 0;
let answer = null;
const events = [];

const post = (type, value) => self.postMessage({ type, value });

function stream() {
  const decoder = new TextDecoder();
  return {
    write(bytes) {
      if (printed < LIMIT) {
        const text = decoder.decode(bytes, { stream: true });
        printed += text.length;
        post('output', text);
        if (printed >= LIMIT) post('output', '\\n[Output limit reached]\\n');
      }
      return bytes.length;
    },
  };
}

self.onmessage = async ({ data }) => {
  // Keys, clicks and typed answers arrive while a program is running.
  if (data.event) return void (events.length < 200 && events.push(data.event));
  if ('reply' in data) return void answer?.(data.reply);
  const { files, entry, stdin, setup, graphics, turtle } = data;
  events.length = 0;
  try {
    post('status', 'loading');
    ready ??= loadPyodide();
    const py = await ready;
    printed = 0;
    py.setStdout(stream());
    py.setStderr(stream());
    const lines = stdin ? stdin.split('\\n') : [];
    py.setStdin({ stdin: () => lines.shift() });
    for (const { name, content } of files) py.FS.writeFile(name, content);

    // A project's own turtle.py wins over ours.
    if (!files.some((file) => file.name === 'turtle.py'))
      py.FS.writeFile('turtle.py', turtle);

    post('status', 'packages');
    const code = files.find((file) => file.name === entry)?.content ?? '';
    const sources = files
      .filter((file) => file.name.endsWith('.py'))
      .map((file) => file.content)
      .join('\\n');
    // A syntax error is reported by the run itself, not here.
    await py.loadPackagesFromImports(sources).catch(() => {});
    const extras = Object.keys(EXTRAS).filter((name) =>
      new RegExp('^\\\\s*(import|from)\\\\s+' + name + '\\\\b', 'm').test(sources),
    );
    if (extras.length) {
      await py.loadPackage('micropip');
      await py.pyimport('micropip').install(extras.map((name) => EXTRAS[name]));
    }

    if (extras.includes('plotly')) await py.loadPackage('numpy');

    const globals = py.toPy({ __name__: '__main__' });
    const tools = py.toPy({
      _emit_image: (png) => post('image', png),
      _emit: (type, value) => post(type, value),
      _ask: () => new Promise((resolve) => ((answer = resolve), post('input'))),
      _pause: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
      _events: () => JSON.stringify(events.splice(0)),
    });
    py.runPython(setup, { globals: tools });
    py.runPython(graphics, { globals: tools });
    py.runPython('_prepare()', { globals: tools });
    py.runPython('_live_input()', { globals: tools });
    if (extras.includes('plotly'))
      py.runPython('import plotly.io; plotly.io.show = _show_plotly', { globals: tools });
    if (sources.includes('pygame')) {
      await py.loadPackage('pygame-ce');
      py.runPython('_patch_pygame()', { globals: tools });
    }
    // Agg's show() does nothing, so replace it once matplotlib is loaded.
    if (/matplotlib|seaborn/.test(sources)) {
      await py.loadPackage('matplotlib');
      py.runPython(
        'import matplotlib.pyplot as plt; plt.show = _send_figures',
        { globals: tools },
      );
    }

    post('status', 'running');
    try {
      await py.runPythonAsync(code, { globals, filename: entry });
    } finally {
      if (sources.includes('pygame'))
        py.runPython('_send_frame(True)', { globals: tools });
      py.runPython('_finish()', { globals: tools });
      globals.destroy();
      tools.destroy();
    }
    post('done', 'ok');
  } catch (error) {
    post('error', String(error.message ?? error));
  }
};
`;
