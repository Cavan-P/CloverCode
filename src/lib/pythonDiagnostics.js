/** Reads Python tracebacks. @module lib/pythonDiagnostics */

// Drops Pyodide's own frames, which are noise to the person.
export function cleanTraceback(error) {
  const start = error.search(/^ {2}File "(?!\/lib\/)/m);
  return start < 0
    ? error.trim()
    : `Traceback (most recent call last):\n${error.slice(start).trim()}`;
}

// The deepest line of the given file named in the traceback, or null.
export function errorLine(error, fileName) {
  const found = [...error.matchAll(/File "([^"]+)", line (\d+)/g)].filter(
    (match) => match[1].split('/').pop() === fileName,
  );
  return found.length ? Number(found.at(-1)[2]) : null;
}

export function pythonDiagnostics(error, fileName, doc) {
  const number = errorLine(error, fileName);
  if (!number || number > doc.lines) return [];
  const { from, to } = doc.line(number);
  const message = error.trim().split('\n').at(-1);
  return [{ from, to, severity: 'error', message }];
}
