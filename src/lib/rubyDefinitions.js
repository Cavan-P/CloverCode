/**
 * Finds the method, class or module a Ruby name refers to
 * @module lib/rubyDefinitions
 */

const definitionBefore = /\b(def\s+(\w+\.)?|class\s+|module\s+)$/;
const indentOf = (text) => text.search(/\S/);

// Where the class or module around a position starts, or -1.
function ownerOf(state, position) {
  const line = state.doc.lineAt(position);
  let indent = indentOf(line.text);

  for (let number = line.number - 1; number > 0 && indent > 0; number--) {
    const { text, from } = state.doc.line(number);
    const lineIndent = indentOf(text);

    if (lineIndent < 0 || lineIndent >= indent) continue;
    if (/^\s*(class|module)\b/.test(text)) return from;
    indent = lineIndent;
  }

  return -1;
}

export function findRubyDefinition(state, tree, node) {
  const name = state.sliceDoc(node.from, node.to);
  const textBefore = (from) =>
    state.sliceDoc(state.doc.lineAt(from).from, from);

  const before = textBefore(node.from);
  if (definitionBefore.test(before)) return null;

  const found = [];
  tree.iterate({
    enter({ name: type, from, to }) {
      if (
        /Name/.test(type) &&
        state.sliceDoc(from, to) === name &&
        definitionBefore.test(textBefore(from))
      )
        found.push({ from, to });
    },
  });

  const isClass = /^[A-Z]/.test(name);
  const isMember = /\.\s*$/.test(before) && !/\bself\.\s*$/.test(before);
  let definition;

  if (isClass) definition = found[0];
  else if (isMember) definition = found.length === 1 ? found[0] : null;
  else {
    const owner = ownerOf(state, node.from);
    const inside = (place) =>
      found.find(({ from }) => ownerOf(state, from) === place);
    definition = inside(owner) ?? inside(-1);
  }

  return definition
    ? { call: { from: node.from, to: node.to }, definition }
    : null;
}
