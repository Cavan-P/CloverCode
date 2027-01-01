/**
 * reads Ruby error messages
 *
 * @module lib/rubyDiagnositcs
 */

//Drops color codes and the lines about our own loader
export function cleanError(error) {
  return (
    error
      //eslint-disable-next-line no-control-regex
      .replace(/\u001b\[[\d;]*m/g, '')
      .replace(/^eval:\d+:in 'Kernel#load': /, '')
      .split('\n')
      .filter((line) => !/^(eval:\d+|-e):in /.test(line))
      .map((line) =>
        line.replace(/^\//, '').replace(":in '<top (required)>'", ''),
      )
      .join('\n')
      .trim()
  );
}

//The first line of the given file named in the error, or null
export function errorLine(error, fileName) {
  for (const [, file, number] of error.matchAll(/^([\w-]+\.rb):(\d+)/gm)) {
    if (file === fileName) return Number(number);
  }

  return null;
}

export function rubyDiagnostics(error, fileName, doc) {
  const number = errorLine(error, fileName);

  if (!number || number > doc.lines) return [];

  const { from, to } = doc.line(number);
  const message = error
    .split('\n')[0]
    .replace(/^[\w-]+\.rb:\d+(:in '[^']*')?: /, '');

  return [{ from, to, severity: 'error', message }];
}
