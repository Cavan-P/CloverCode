/**
 * Preview for Ruby projects.  Printed text goes to the console.
 * @module components/CodeEditor/RubyOutput.jsx
 */

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';

import { CANVAS_SIZE, drawFrame } from '../../lib/cppGraphics';

import { cleanError, errorLine } from '../../lib/rubyDiagnostics';
import { RUBY_ENTRY } from '../../lib/rubyProject';
import { createPortal } from 'react-dom';
import { createRubyRunner } from '../../lib/rubyRunner';

import '../../styles/python-output.css';
import '../../styles/cpp-output.css';

const STATUS = {
  loading: 'Loading Ruby…',
  running: 'Running…',
  ok: 'Finished.  Printed text is in the console.',
  stopped: 'Stopped',
  error: 'Stopped with an error.  See the console.',
};

const RESOLUTION = 2;
const RubyOutput = forwardRef(function RubyOutput(
  { files, controls, onConsole, onDiagnostics },
  ref,
) {
  const runner = useRef(null);
  const latest = useRef(0);
  const canvas = useRef(null);
  const drawn = useRef(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('Press Run to start your program.');

  useEffect(() => () => runner.current?.dispose(), []);

  async function run() {
    const id = ++latest.current;

    runner.current ??= createRubyRunner();
    setBusy(true);
    onConsole([], true);

    onDiagnostics('');

    const context = canvas.current.getContext('2d');
    context.setTransform(RESOLUTION, 0, 0, RESOLUTION, 0, 0);
    context.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    drawn.current = false;

    let partial = '';
    const log = (lines, level = 'log') =>
      onConsole(lines.map((text) => ({ level, text })));

    const result = await runner.current.run(files, {
      onStatus: (step) => setStatus(STATUS[step]),
      onFrame: (commands) => {
        drawn.current = true;
        drawFrame(context, commands);
      },
      onOutput: (chunk) => {
        const lines = (partial + chunk).split('\n');
        partial = lines.pop();

        if (lines.length) log(lines);
      },
    });

    if (id !== latest.current) return;
    if (partial) log([partial]);
    if (result.error) {
      const text = cleanError(result.error);
      const line = errorLine(text, RUBY_ENTRY);
      onConsole([{ level: 'error', text, line }]);
      onDiagnostics(text);
    }

    setBusy(false);
    setStatus(STATUS[result.status]);
  }

  function captureThumbnail() {
    return drawn.current ? canvas.current.toDataURL('image/png') : null;
  }

  useImperativeHandle(ref, () => ({ run, captureThumbnail }));

  return (
    <div className="python-output">
      {controls &&
        createPortal(
          <button
            type="button"
            className="shader-control-button"
            onClick={busy ? () => runner.current.stop() : run}
          >
            {busy ? 'Stop' : 'Run'}
          </button>,
          controls,
        )}

      <p role="status">{status}</p>

      <div className="cpp-screen">
        <canvas
          ref={canvas}
          width={CANVAS_SIZE * RESOLUTION}
          height={CANVAS_SIZE * RESOLUTION}
          aria-label="Program graphics"
        />
      </div>
    </div>
  );
});

export default RubyOutput;
