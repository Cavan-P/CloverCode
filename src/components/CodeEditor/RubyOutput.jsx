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

import { cleanError, errorLine } from '../../lib/rubyDiagnostics';
import { RUBY_ENTRY } from '../../lib/rubyProject';
import { createPortal } from 'react-dom';
import { createRubyRunner } from '../../lib/rubyRunner';
import '../../styles/python-output.css';

const STATUS = {
  loading: 'Loading Ruby…',
  running: 'Running…',
  ok: 'Finished.  Printed text is in the console.',
  stopped: 'Stopped',
  error: 'Stopped with an error.  See the console.',
};

const RubyOutput = forwardRef(function RubyOutput(
  { files, controls, onConsole, onDiagnostics },
  ref,
) {
  const runner = useRef(null);
  const latest = useRef(0);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('Press Run to start your program.');

  useEffect(() => () => runner.current?.dispose(), []);

  async function run() {
    const id = ++latest.current;

    runner.current ??= createRubyRunner();
    setBusy(true);
    onConsole([], true);

    onDiagnostics('');

    let partial = '';
    const log = (lines, level = 'log') =>
      onConsole(lines.map((text) => ({ level, text })));

    const result = await runner.current.run(files, {
      onStatus: (step) => setStatus(STATUS[step]),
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

  useImperativeHandle(ref, () => ({ run }));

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
    </div>
  );
});

export default RubyOutput;
