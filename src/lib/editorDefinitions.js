/**
 * shift + click a function call to jump to definition
 *
 * @module lib/editorDefinitions
 */

import { ensureSyntaxTree, syntaxTree, language } from '@codemirror/language';
import { Prec, StateEffect, StateField } from '@codemirror/state';
import { Decoration, EditorView, ViewPlugin } from '@codemirror/view';
import { findRubyDefinition } from './rubyDefinitions.js';

const calls = ['CallExpression', 'NewExpression'];
const members = ['MemberExpression', 'FieldExpression', 'ScopedIdentifier'];
const functions = [
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunction',
  'MethodDeclaration',
  'Property',
];
const blocks = [...functions, 'Block', 'ForStatement', 'CatchClause'];
const owners = ['ClassBody', 'ObjectExpression', ...functions];

const watDefinition = /\(\s*func\s+$/;
const watExport = /\(\s*export\s*"[^"]*"\s*\(\s*func\s+$/;
const watUse = /[\s(._](call|func|start)\s+$/;
const watElements = /\(\s*elem\s([^()]|\([^()]*\))*$/;

/**
 * @param {Object} node Syntax node
 * @param {string[]} names Node types
 * @returns {Object} Closest parent of one of the node types, or null
 */
function closest(node, names) {
  let parent = node.parent;

  while (parent && !names.includes(parent.name)) parent = parent.parent;

  return parent;
}

/**
 * @param {Object} node Syntax node of a name
 * @returns {Object} The full name
 */
function calledExpression(node) {
  let called = node;
  while (
    members.includes(called.parent?.name) &&
    called.parent.lastChild.from === called.from
  ) {
    called = called.parent;
  }

  return called;
}

/**
 * @param {Object} node syntax node of a definition's name
 * @returns {boolean} Whether it names a function or just a variable
 */
function isFunction(node) {
  const { name, parent, nextSibling } = node;

  return (
    !/(Variable|Property)Definition$/.test(name) ||
    parent.name === 'ClassDeclaration' ||
    nextSibling?.name === 'ParamList' ||
    functions.includes(nextSibling?.nextSibling?.name)
  );
}

/**
 * @param {Object} node Syntax node
 * @param {boolean} isMember `thing.name` instead of `name`
 * @returns {Object} Where the definition can be used, or null
 */
function definitionScope(node, isMember) {
  const { name, parent } = node;

  //cpp and glsl
  if (/^(Field)?Identifier(Definition)?$/.test(name)) {
    const holder = parent.name === 'ScopedIdentifier' ? parent.parent : parent;
    const isFunction =
      holder.name === 'FunctionDeclarator' &&
      closest(holder, ['FunctionDefinition', 'ParameterList', 'Declaration'])
        ?.name === 'FunctionDefinition';

    return isFunction ? { scope: null } : null;
  }

  //Python
  if (
    name === 'VariableName' &&
    /^(Function|Class)Definition$/.test(parent.name)
  ) {
    const holder = closest(parent, ['FunctionDefinition', 'ClassDefinition']);
    const isMethod = holder?.name === 'ClassDefinition';

    return isMethod === isMember ? { scope: holder } : null;
  }

  //JS
  if (isMember) {
    const isAssigned =
      name === 'PropertyName' &&
      parent.parent?.name === 'AssignmentExpression' &&
      parent.parent.firstChild.from === parent.from &&
      functions.includes(parent.parent.lastChild.name);

    if (!isAssigned && !/^(Private)?PropertyDefinition$/.test(name)) {
      return null;
    }

    return { scope: closest(parent, owners) };
  }

  if (name !== 'VariableDefinition') return null;
  if (/^(Function|Class)Declaration$/.test(parent.name)) {
    return { scope: closest(parent, blocks) };
  }

  const isVar =
    closest(node, ['VariableDeclaration', ...blocks])?.firstChild?.name ===
    'var';

  return { scope: closest(node, isVar ? functions : blocks) };
}

/**
 * WASM is just tokens, so check the text before a name looking for 'call', 'func', 'start'
 * @param {Object} state Editor state
 * @param {Object} tree Syntax tree
 * @param {Object} node Syntax node of a name
 * @returns {Object} the call and definition ranges, or null
 */
function findWatDefinition(state, tree, node) {
  const textBefore = (from) => state.sliceDoc(Math.max(0, from - 500), from);
  const isDefinition = (text) =>
    watDefinition.test(text) && !watExport.test(text);

  const before = textBefore(node.from);

  if (isDefinition(before)) return null;
  if (!watUse.test(before) && !watElements.test(before)) return null;

  const name = state.sliceDoc(node.from, node.to);
  let definition = null;

  tree.iterate({
    enter({ name: type, from, to }) {
      if (
        !definition &&
        type === 'variableName' &&
        state.sliceDoc(from, to) === name &&
        isDefinition(textBefore(from))
      ) {
        definition = { from, to };
      }
    },
  });

  return definition && { call: { from: node.from, to: node.to }, definition };
}

/**
 * @param {Object} state Editor state
 * @param {number} position
 * @returns {Object} The call and definition ranges, or null
 */
export function findDefinition(state, position) {
  const tree =
    ensureSyntaxTree(state, state.doc.length, 100) ?? syntaxTree(state);

  const node = [1, -1]
    .map((side) => tree.resolveInner(position, side))
    .find((found) => /(Name|Identifier)$/.test(found.name));

  if (node && state.facet(language)?.name === 'ruby') {
    return findRubyDefinition(state, tree, node);
  }

  if (node?.name === 'variableName') {
    return findWatDefinition(state, tree, node);
  }

  const called = node && calledExpression(node);
  if (!called) return null;

  const name = state.sliceDoc(node.from, node.to);
  const isMember = called.name === 'MemberExpression';
  const found = [];

  tree.iterate({
    enter({ from, to, node: other }) {
      if (to - from !== name.length || state.sliceDoc(from, to) !== name) {
        return;
      }

      const definition = definitionScope(other, isMember);
      if (definition)
        found.push({ from, to, node: other, scope: definition.scope });
    },
  });

  let definition;

  //'self' and 'this' are pretty much the same
  const owner = called.firstChild;
  const isSelf =
    owner?.name === 'this' ||
    (owner &&
      state.sliceDoc(owner.from, owner.to) === 'self' &&
      closest(node, ['ClassDefinition']));

  if (isMember && !isSelf) {
    definition = found.length === 1 ? found[0] : null;
  } else {
    const size = ({ scope }) => (scope ? scope.to - scope.from : Infinity);
    definition = found
      .filter(
        ({ scope }) =>
          !scope || (scope.from <= node.from && scope.to >= node.to),
      )
      .reduce(
        (best, next) => (best && size(best) <= size(next) ? best : next),
        null,
      );
  }

  if (!definition || definition.from === node.from) return null;

  const isCall = calls.includes(called.parent?.name);
  if (
    !isCall &&
    (node.name === 'FieldIdentifier' || !isFunction(definition.node))
  )
    return null;

  return {
    call: { from: node.from, to: node.to },
    definition: { from: definition.from, to: definition.to },
  };
}

const setLink = StateEffect.define();
const linkMark = Decoration.mark({ class: 'cm-definitionLink' });

const linkField = StateField.define({
  create: () => Decoration.none,
  update(link, transaction) {
    let next = transaction.docChanged ? Decoration.none : link;

    for (const effect of transaction.effects) {
      if (!effect.is(setLink)) continue;

      next = effect.value
        ? Decoration.set(linkMark.range(effect.value.from, effect.value.to))
        : Decoration.none;
    }

    return next;
  },
  provide: (field) => EditorView.decorations.from(field),
});

const linkPlugin = ViewPlugin.fromClass(
  class {
    constructor(view) {
      this.view = view;
      this.mouse = null;

      this.onKey = (event) => {
        if (event.key === 'Shift') this.show(event.type === 'keydown');
      };

      this.onBlur = () => this.show(false);

      window.addEventListener('keydown', this.onKey);
      window.addEventListener('keyup', this.onKey);
      window.addEventListener('blur', this.onBlur);
    }

    show(shift) {
      const { state } = this.view;
      const position =
        shift && this.mouse ? this.view.posAtCoords(this.mouse) : null;
      const call =
        position === null ? null : findDefinition(state, position)?.call;
      const current = state.field(linkField).iter();

      if (call ? current.value && current.from === call.from : !current.value)
        return;

      this.view.dispatch({ effects: setLink.of(call ?? null) });
    }

    destroy() {
      window.removeEventListener('keydown', this.onKey);
      window.removeEventListener('keyup', this.onKey);
      window.removeEventListener('blur', this.onBlur);
    }
  },
  {
    eventHandlers: {
      mousemove(event) {
        this.mouse = { x: event.clientX, y: event.clientY };
        this.show(event.shiftKey && event.buttons === 0);
      },
      mouseleave() {
        this.mouse = null;
        this.show(false);
      },
      mousedown(event, view) {
        if (!event.shiftKey || event.button !== 0) return false;

        const position = view.posAtCoords({
          x: event.clientX,
          y: event.clientY,
        });

        const link =
          position === null ? null : findDefinition(view.state, position);

        if (!link) return false;

        const { from, to } = link.definition;

        event.preventDefault();
        view.focus();
        view.dispatch({
          selection: { anchor: from, head: to },
          effects: [
            setLink.of(null),
            EditorView.scrollIntoView(from, { y: 'center' }),
          ],
        });

        return true;
      },
    },
  },
);

const linkTheme = EditorView.baseTheme({
  '.cm-definitionLink, .cm-definitionLink *': {
    textDecoration: 'underline',
    cursor: 'pointer',
  },
});

export const editorDefinitions = [
  linkField,
  Prec.highest(linkPlugin),
  linkTheme,
];
