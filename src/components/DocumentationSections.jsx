/**
 * Documentation language tabs.
 * @module components/DocumentationSections
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProcessingDocumentation from './ProcessingDocumentation';
import { documentationSections, readDocumentationSection, rememberDocumentationSection } from '../lib/documentationSections';
import '../styles/documentation.css';

// each library owns its reference and example rendering
const sectionComponents = {
  processingjs: ProcessingDocumentation,
};

/**
 * Tabs are links on the docs pages and buttons when embedded in an editor.
 * @param {Object} props `initialSection`, `sectionId`, `entryId` and optional `showNavigation`.
 * @function DocumentationSections
 * @memberof module:components/DocumentationSections~
 */
export default function DocumentationSections({ initialSection, sectionId, entryId, showNavigation = true }) {
  const [selected, setSelected] = useState(() => initialSection ?? readDocumentationSection());
  const current = sectionId ?? selected;
  const section = documentationSections.find(item => item.id === current);
  const SectionDocumentation = sectionComponents[current];
  useEffect(() => {
    if (sectionId) rememberDocumentationSection(sectionId);
  }, [sectionId]);
  if (!section) return <section className="processing-docs">
    <h1>Documentation section not found</h1><Link to="/docs">Browse documentation</Link>
  </section>;

  if (entryId && SectionDocumentation) return <SectionDocumentation entryId={entryId} />;

  return <div className="documentation-sections">
    <h2>Documentation</h2>
    {showNavigation && <nav className="docs-section-nav" aria-label="Documentation languages">
      {documentationSections.map(item => sectionId ? (
        <Link key={item.id} to={`/docs/${item.id}`} aria-current={current === item.id ? 'page' : undefined}>
          {item.label}
        </Link>
      ) : (
        <button key={item.id} type="button" aria-pressed={current === item.id}
          onClick={() => {
            setSelected(item.id);
            rememberDocumentationSection(item.id);
          }}>{item.label}</button>
      ))}
    </nav>}
    //A lot of the stuff here doesn't make much sense for beginner documentation, so the real beginner stuff should be taught in actual lessons which we have been talking about.
    {SectionDocumentation ? <SectionDocumentation entryId={entryId} /> : current === 'wat' ? (
      <section className="processing-docs" aria-label="WebAssembly / WAT documentation">
        <h2>WebAssembly Text (WAT)</h2>
        <p>Each <code>.wat</code> file compiles to a WebAssembly module in the preview. Call <code>await instantiateWasm(imports)</code> from <code>index.js</code>; exports from <code>main.wat</code> are then available as <code>wasm.main.exportName</code>.</p>
        <p>A shared linear <code>memory</code> is available by default and can be replaced or grown before instantiation. Pass custom host imports by namespace, and import another WAT file using its file name without the <code>.wat</code> extension.</p>
        <p>The JavaScript entry receives <code>ctx</code>, <code>canvas</code>, <code>width</code>, and <code>height</code> for drawing, and runtime diagnostics appear in the Console.</p>
      </section>
    ) : (
      <section className="processing-docs" aria-label={`${section.label} documentation`}>
        <h2>{section.label}</h2>
        <p className="docs-callout">In development</p>
        <p>{section.label} documentation and interactive examples are in development right now.</p>
      </section>
    )}
  </div>;
}