/**
 * Code folding for Ruby.
 * Uses indentation
 *
 * @module lib/rubyFolding
 */

import { foldService } from '@codemirror/language';

const indentOf = (text) => text.search(/\S/);

export const rubyFolding = foldService.of((state, lineStart) => {
  const first = state.doc.lineAt(lineStart);
  const indent = indentOf(first.text);

  if (indent < 0) return null;

  let last = null;

  for (let number = first.number + 1; number <= state.doc.lines; number++) {
    const line = state.doc.line(number);
    const lineIndent = indentOf(line.text);

    if (lineIndent < 0) continue;
    if (lineIndent <= indent) break;

    last = line;
  }

  return last && { from: first.to, to: last.to };
});
