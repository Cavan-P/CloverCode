/**
 * Run and Stop, program input, and output for C++ projects.
 * @module components/CodeEditor/CppOutput
 */
import { useEffect, useRef, useState } from 'react';
import { createCppRunner } from '../../lib/cppRunner';
import { CANVAS_SIZE, drawFrame } from '../../lib/cppGraphics';
import '../../styles/cpp-output.css';

const ENDINGS = {
  stopped: 'Stopped.',
  timeout: 'Time limit reached. Is there an endless loop?',
  'compile-error': 'Compile failed.',
  failed: 'Could not run the program.',
};

/**
 * @param {Object} props `files` of the project, as `{ name, content }`.
 * @function CppOutput
 * @memberof module:components/CodeEditor/CppOutput~
 */
export default function CppOutput({ files, onDiagnostics }) {
  const runner = useRef(null);
  const canvas = useRef(null);
  const [drawn, setDrawn] = useState(false);
  const [stdin, setStdin] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('Press Run to compile your program.');
  const [diagnostics, setDiagnostics] = useState('');
  const [output, setOutput] = useState('');

  useEffect(() => () => runner.current?.dispose(), []);

  function sendMouse(event, down) {
    const box = event.currentTarget.getBoundingClientRect();
    runner.current?.mouse({
      x: ((event.clientX - box.left) / box.width) * CANVAS_SIZE,
      y: ((event.clientY - box.top) / box.height) * CANVAS_SIZE,
      down,
    });
  }

  async function run() {
    runner.current ??= createCppRunner();
    setBusy(true);
    setDiagnostics('');
    onDiagnostics?.('');
    setOutput('');
    setDrawn(false);
    canvas.current.getContext('2d').clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Shown in batches, so a fast-printing loop doesn't freeze the page.
    let text = '';
    let timer = null;
    const flush = () => {
      timer = null;
      setOutput(text);
    };

    const result = await runner.current.run(files, {
      stdin,
      onStatus: (step) =>
        setStatus(step === 'running' ? 'Running…' : 'Compiling…'),
      onProgress: (progress) =>
        setStatus(
          progress < 1
            ? `Downloading compiler… ${Math.floor(progress * 100)}%`
            : 'Compiling…',
        ),
      onFrame: (commands) => {
        setDrawn(true);
        drawFrame(canvas.current.getContext('2d'), commands);
      },
      onOutput: (_, chunk) => {
        text += chunk;
        timer ??= setTimeout(flush, 100);
      },
    });

    clearTimeout(timer);
    flush();
    setBusy(false);
    setDiagnostics(
      [result.diagnostics, result.error].filter(Boolean).join('\n'),
    );
    onDiagnostics?.(result.diagnostics);
    setStatus(
      ENDINGS[result.status] ?? `Finished with exit code ${result.exitCode}.`,
    );
  }

  return (
    <div className="cpp-output">
      <div className="cpp-controls">
        <button
          type="button"
          onClick={busy ? () => runner.current.stop() : run}
        >
          {busy ? 'Stop' : 'Run'}
        </button>
        <span role="status">{status}</span>
      </div>
      <label>
        Input for std::cin (enter it before you run)
        <textarea
          rows="3"
          value={stdin}
          spellCheck="false"
          onChange={(event) => setStdin(event.target.value)}
        />
      </label>
      {diagnostics && (
        <pre className="cpp-diagnostics" aria-label="Compiler messages">
          {diagnostics}
        </pre>
      )}
      <canvas
        ref={canvas}
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        hidden={!drawn}
        aria-label="Program graphics"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          sendMouse(event, true);
        }}
        onPointerMove={(event) => sendMouse(event, event.buttons > 0)}
        onPointerUp={(event) => sendMouse(event, false)}
        onPointerCancel={(event) => sendMouse(event, false)}
      />
      <pre aria-label="Program output">{output}</pre>
    </div>
  );
}
