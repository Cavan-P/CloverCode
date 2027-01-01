/**
 * Documentation tabs and which one suits a project.
 * @module lib/documentationSections
 */
import { getJsRenderer } from './JSCodeBuilder.js';

export const documentationSections = [
  { id: 'processingjs', label: 'ProcessingJS', available: true },
  { id: 'p5js', label: 'p5.js' },
  { id: 'ctx2d', label: 'Canvas 2D' },
  { id: 'web-development', label: 'Web Development (HTML / CSS / JS)' },
  { id: 'glsl', label: 'GLSL / Shaders' },
  { id: 'wat', label: 'WebAssembly / WAT', available: true },
  { id: 'cpp', label: 'C++', available: true },
  { id: 'python', label: 'Python', available: true },
  { id: 'ruby', label: 'Ruby', available: true },
];

const SECTION_STORAGE_KEY = 'clovercode:documentation-section';

/**
 * Last viewed section in this browser session, defaulting to `processingjs`.
 * @returns {string}
 */
export function readDocumentationSection() {
  try {
    const saved = globalThis.sessionStorage?.getItem(SECTION_STORAGE_KEY);
    if (documentationSections.some((section) => section.id === saved))
      return saved;
  } catch {
    // storage may be blocked
  }
  return 'processingjs';
}

/**
 * Saves the viewed section. Unknown IDs are ignored.
 * @param {string} id
 */
export function rememberDocumentationSection(id) {
  if (!documentationSections.some((section) => section.id === id)) return;
  try {
    globalThis.sessionStorage?.setItem(SECTION_STORAGE_KEY, id);
  } catch {
    // storage may be blocked
  }
}

/**
 * Picks the section that matches a project and the open file.
 * @param {Object} project
 * @param {Object} [options] `renderer` and `activeFileName`.
 * @returns {string} Section ID.
 */
export function getDocumentationSection(
  project,
  { renderer, activeFileName } = {},
) {
  const code = project?.code;
  const type = String(project?.type ?? project?.language ?? '').toLowerCase();
  if (type === 'shader' || type === 'glsl' || code?.kind === 'shader')
    return 'glsl';
  if (type === 'cpp' || code?.kind === 'cpp') return 'cpp';
  if (type === 'python' || code?.kind === 'python') return 'python';
  if (type === 'ruby' || code?.kind === 'ruby') return 'ruby';
  if (type === 'wat' || code?.kind === 'wat') {
    return /\.wat$/i.test(activeFileName ?? '') ? 'wat' : 'web-development';
  }
  const source = typeof code === 'string' ? code : (code?.source ?? '');
  const isWrapped =
    code?.format === 'single' &&
    /processing\.js|runPJS\(Program\)/.test(source);
  const isJs =
    ['js', 'pjs', 'processingjs', 'p5', 'p5js', 'ctx2d'].includes(type) ||
    code?.format === 'pjs' ||
    isWrapped;
  if (isJs) {
    const selected = renderer ?? code?.renderer ?? project?.renderer;
    if (selected)
      return selected === 'pjs'
        ? 'processingjs'
        : selected === 'ctx2d'
          ? 'ctx2d'
          : 'p5js';
    if (isWrapped || type === 'pjs' || type === 'processingjs')
      return 'processingjs';
    const r = getJsRenderer(source);
    return r === 'pjs' ? 'processingjs' : r === 'ctx2d' ? 'ctx2d' : 'p5js';
  }
  return 'web-development';
}
