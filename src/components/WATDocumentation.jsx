import { Link } from 'react-router-dom';
import '../styles/documentation.css';

const code = (snippet, language = 'wat') => (
  <pre className="docs-code-block" data-language={language}>
    <code>{snippet}</code>
  </pre>
);

// WAT reference for CloverCode WebAssembly and wat projects in general

export default function WATDocumentation() {
  return (
    <article
      className="processing-docs wat-documentation"
      aria-label="WebAssembly / WAT documentation"
    >
      <header className="docs-header">
        <div>
          <h2>WebAssembly Text (WAT)</h2>
        </div>
        <Link to="/new/wat" className="button-secondary">
          New WebAssembly program
        </Link>
      </header>

      <p className="docs-lede">
        WAT is the human-readable text form of WebAssembly. A WAT module
        describes functions, memory, tables, imports, exports, and constants;
        the browser compiles it into fast binary WebAssembly code.
      </p>

      <nav className="wat-docs-toc" aria-label="On this page">
        <strong>Contents:</strong>
        <a href="#wat-project">Project layout</a>
        <a href="#wat-module">Modules</a>
        <a href="#wat-types">Types and values</a>
        <a href="#wat-stack">The value stack</a>
        <a href="#wat-functions">Functions</a>
        <a href="#wat-control-flow">Control flow</a>
        <a href="#wat-memory">Memory</a>
        <a href="#wat-tables">Tables</a>
        <a href="#wat-javascript">Using JavaScript</a>
        <a href="#wat-modules">Multiple WAT files</a>
        <a href="#wat-reference">Quick reference</a>
      </nav>

      <section id="wat-project" className="docs-category wat-doc-section">
        <h3>Project layout</h3>
        <p>
          A CloverCode WebAssembly project contains one JavaScript entry file
          named
          <code> index.js </code> and one or more <code>.wat</code> module
          files. The JavaScript entry instantiates the modules and is able to
          communicate with and run them.
        </p>
        {code(
          `// index.js
const wasm = await instantiateWasm();
console.log(wasm.main.add(19, 23)); // 42

ctx.fillStyle = "#ffffff";
ctx.fillText("WAT is running", width / 2, 50);`,
          'javascript',
        )}
        {code(`;; main.wat
(module
  (func (export "add")
    (param $left i32) (param $right i32)
    (result i32)
    local.get $left
    local.get $right
    i32.add)
)`)}
        <p className="docs-note">
          Module names do not need to match an export name. In JavaScript,
          <code> wasm.main </code> comes from <code>main.wat</code>, while
          <code> wasm.main.add(...) </code> calls its exported <code>add</code>{' '}
          function.
        </p>
      </section>

      <section id="wat-module" className="docs-category wat-doc-section">
        <h3>Modules</h3>
        <p>
          Every WAT program starts with a <code>module</code>. Imports bring
          values from the host javascript or another <code>.wat</code> file into
          the module. Exports make WASM functions, memory, globals, or tables
          available to JavaScript for the purpose of running machine code at
          near-native speeds. This happens because it is able to circumvent the
          engine running javascript itself, effectively allowing you to program
          in any language that can compile to WAT or WAT itself. This is usually
          done in very high performance applications or web ports of desktop
          softwares.
        </p>
        {code(`(module
  (func $double (param $value i32) (result i32)
    local.get $value
    i32.const 2
    i32.mul)
  (export "double" (func $double))
)`)}
        <p className="docs-note">
          This module defines a function $double and exports it to javascript as
          double. This could be called with <code>wasm.main.double(x);</code>
        </p>
        <p>
          Inline names such as <code>$double</code> and <code>$value</code> are
          optional local labels. WAT internally assigns local variables indices
          starting at zero and counting up by order of appearance. You can
          literally just leave off variable names and type in indicies to refer
          to the implied variable definitions, but naming is very highly
          suggested for code legibility. Use <code>export</code> to give
          JavaScript a public name with which to refer to these WAT variables.
        </p>
      </section>

      <section id="wat-types" className="docs-category wat-doc-section">
        <h3>Types and values</h3>
        <div className="wat-doc-table-wrap">
          <table className="wat-doc-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Meaning</th>
                <th>Examples</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <code>i32</code>
                </td>
                <td>32-bit integer</td>
                <td>
                  <code>i32.const 42</code>
                </td>
              </tr>
              <tr>
                <td>
                  <code>i64</code>
                </td>
                <td>64-bit integer</td>
                <td>
                  <code>i64.const 1000000</code>
                </td>
              </tr>
              <tr>
                <td>
                  <code>f32</code>
                </td>
                <td>32-bit floating point</td>
                <td>
                  <code>f32.const 3.5</code>
                </td>
              </tr>
              <tr>
                <td>
                  <code>f64</code>
                </td>
                <td>64-bit floating point</td>
                <td>
                  <code>f64.const 1.25</code>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          A value in WebAssembly always has a type. Instructions use values of a
          matching type: an <code>i32</code> instruction does not operate on an
          <code> f64</code> value without an explicit conversion instruction.
        </p>
        {code(`i32.const 42
f32.const 3.5
f64.const 1.25`)}
        <p>
          Constants push a value onto the operand stack, which is kind of the
          basis of any programming in WAT modules.
        </p>
      </section>

      <section id="wat-stack" className="docs-category wat-doc-section">
        <h3>The Value Stack</h3>
        <p>
          WebAssembly instructions communicate by passing values through a
          last-in, first-out operand stack. Think of the stack as a temporary
          tray of values: instructions can place values on top, and later
          instructions can remove values from that same top position.
        </p>

        <h4>1. Push constants</h4>
        <p>
          <code>i32.const</code> creates an integer value and pushes it onto the
          stack.
        </p>
        {code(`i32.const 19
i32.const 23`)}
        <div
          className="wat-stack-steps"
          aria-label="Stack steps for pushing constants"
        >
          <div>
            <span>
              After <code>i32.const 19</code>
            </span>
            <code>[19]</code>
          </div>
          <div>
            <span>
              After <code>i32.const 23</code>
            </span>
            <code>[19, 23]</code>
          </div>
        </div>

        <h4>2. Consume values and push a result</h4>
        <p>
          <code>i32.add</code> takes the top two values, removes them, and
          pushes their result. The 23 is removed first because it is on top.
        </p>
        {code(`i32.const 19
i32.const 23
i32.add`)}
        <div
          className="wat-stack-steps"
          aria-label="Stack steps for adding values"
        >
          <div>
            <span>
              Before <code>i32.add</code>
            </span>
            <code>[19, 23]</code>
          </div>
          <div>
            <span>
              After <code>i32.add</code>
            </span>
            <code>[42]</code>
          </div>
        </div>
        <p className="docs-note">
          The result remains on the stack. In a function, that final value
          becomes the result declared by <code>(result i32)</code>.
        </p>

        <h4>
          3. Read parameters with <code>local.get</code>
        </h4>
        <p>
          A function parameter is stored separately from the operand stack.
          <code> local.get</code> reads a parameter and pushes a copy of its
          value onto the stack.
        </p>
        {code(`(func (export "sum") (param $a i32) (param $b i32) (result i32)
  local.get $a
  local.get $b
  i32.add)`)}
        <p>
          For a call to <code>sum(19, 23)</code>, the stack changes as follows:
        </p>
        <div
          className="wat-stack-steps"
          aria-label="Stack steps for adding function parameters"
        >
          <div>
            <span>
              After <code>local.get $a</code>
            </span>
            <code>[19]</code>
          </div>
          <div>
            <span>
              After <code>local.get $b</code>
            </span>
            <code>[19, 23]</code>
          </div>
          <div>
            <span>
              After <code>i32.add</code>
            </span>
            <code>[42]</code>
          </div>
        </div>

        <h4>4. Store and restore a value</h4>
        <p>
          Locals are useful temporary variables. <code>local.set</code> removes
          the top value and stores it in a named local. <code>local.get</code>{' '}
          later pushes another copy onto the stack.
        </p>
        {code(`(local $answer i32)
i32.const 6
i32.const 7
i32.mul
local.set $answer
local.get $answer`)}
        <div
          className="wat-stack-steps"
          aria-label="Stack steps for storing a local"
        >
          <div>
            <span>
              Before <code>i32.mul</code>
            </span>
            <code>[6, 7]</code>
          </div>
          <div>
            <span>
              After <code>i32.mul</code>
            </span>
            <code>[42]</code>
          </div>
          <div>
            <span>
              After <code>local.set $answer</code>
            </span>
            <code>[]</code>
          </div>
          <div>
            <span>
              After <code>local.get $answer</code>
            </span>
            <code>[42]</code>
          </div>
        </div>

        <h4>What pop and push mean</h4>
        <p>
          Other sources of documentation may say that an instruction{' '}
          <strong>pops</strong> values or
          <strong> pushes</strong> a value. Popping means removing from the top;
          pushing means adding to the top. For most arithmetic instructions, pop
          the operands, calculate, and push the result. Parameters and results
          do not need to be written on the stack as if they were ordinary
          variables.
        </p>
        {code(`(func (export "multiply") (param $left i32) (param $right i32) (result i32)
  local.get $left
  local.get $right
  i32.mul)`)}
      </section>

      <section id="wat-functions" className="docs-category wat-doc-section">
        <h3>Functions</h3>
        <p>
          Parameters and results are declared after <code>func</code>. Local
          variables are declared with <code>local</code> and read or written
          with
          <code> local.get</code> and <code>local.set</code>.
        </p>
        {code(`(func (export "square") (param $x i32) (result i32)
  (local $answer i32)
  local.get $x
  local.get $x
  i32.mul
  local.set $answer
  local.get $answer)`)}
        <p>
          Functions can call other functions with <code>call</code>. The called
          function must have already been declared or use a valid function
          index.
        </p>
        {code(`(module
  (func $increment (param i32) (result i32)
    local.get 0
    i32.const 1
    i32.add)

  (func (export "addOne") (param i32) (result i32)
    local.get 0
    call $increment)
)`)}
      </section>

      <section id="wat-control-flow" className="docs-category wat-doc-section">
        <h3>Control flow</h3>
        <p>
          Use <code>if</code>, <code>else</code>, <code>block</code>, and
          <code> loop</code> to control execution. A condition must be on the
          stack before <code>if</code>.
        </p>
        {code(`(func (export "clampPositive") (param $value i32) (result i32)
  local.get $value
  i32.const 0
  i32.gt_s
  if (result i32)
    local.get $value
  else
    i32.const 0
  end)`)}
        {code(`(func (export "countDown") (param $value i32)
  (block $done
    (loop $again
      local.get $value
      i32.eqz
      br_if $done
      local.get $value
      i32.const 1
      i32.sub
      local.set $value
      br $again)))`)}
        <p className="docs-note">
          <code>br_if</code> branches when the condition is nonzero.
          <code> br</code> is an unconditional branch.
        </p>
      </section>

      <section id="wat-memory" className="docs-category wat-doc-section">
        <h3>Memory</h3>
        <p>
          Linear memory is a contiguous, byte-addressed region. Which means it
          behaves more like a JS typed array than a standard array (no simple
          push/pop to change length.) WebAssembly memory is measured in 64 KiB
          pages: the CloverCode WAT runtime starts with one shared page (65,536
          bytes). A load or store uses an <code>i32</code>
          address and accesses the number of bytes implied by its instruction.
        </p>
        {code(`(module
  ;; Import the memory shared with index.js.
  (import "env" "memory" (memory 1))
  (export "memory" (memory 0))

  (func (export "storeI32") (param $address i32) (param $value i32)
    local.get $address
    local.get $value
    i32.store align=4)

  (func (export "loadI32") (param $address i32) (result i32)
    local.get $address
    i32.load align=4)
)`)}
        <p className="docs-note">
          Note that the align keyword is not strictly necessary, and is only in
          this example for exposure. It hints at the program when addresses are
          multiples of 1, 2, or 4 for a performance boost on some processors.
        </p>
        <p>
          The address passed to <code>i32.store</code> is on the stack before
          the value; the instruction consumes both. Loads consume an address and
          push the value they read. <code>offset=N</code> can add a constant
          byte offset to the address; for example,{' '}
          <code>i32.load offset=4</code> reads four bytes after the supplied
          address. Misaligned accesses are allowed, but using the natural
          alignment can be more efficient.
        </p>
        <h4>Load and store instructions</h4>
        <p>
          The instruction determines the number and interpretation of bytes. The
          narrow integer loads extend their result to the instruction's full
          type;
          <code>_s</code> sign-extends and <code>_u</code> zero-extends. Narrow
          stores keep only the low bits that fit. For example,{' '}
          <code>i32.load8_u</code> reads a single unsigned 8-bit byte from
          linear memory and zero-extends it to 32 bits.
        </p>
        <div className="wat-doc-table-wrap">
          <table className="wat-doc-table">
            <thead>
              <tr>
                <th>Instructions</th>
                <th>Bytes</th>
                <th>Behavior</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <code>i32.load</code>, <code>i32.store</code>
                </td>
                <td>4</td>
                <td>
                  Read or write an <code>i32</code>.
                </td>
              </tr>
              <tr>
                <td>
                  <code>i32.load8_s</code>, <code>i32.load8_u</code>,{' '}
                  <code>i32.store8</code>
                </td>
                <td>1</td>
                <td>
                  Load a signed or unsigned byte, or store the low 8 bits.
                </td>
              </tr>
              <tr>
                <td>
                  <code>i32.load16_s</code>, <code>i32.load16_u</code>,{' '}
                  <code>i32.store16</code>
                </td>
                <td>2</td>
                <td>
                  Load a signed or unsigned 16-bit value, or store the low 16
                  bits.
                </td>
              </tr>
              <tr>
                <td>
                  <code>i64.load</code>, <code>i64.store</code>
                </td>
                <td>8</td>
                <td>
                  Read or write an <code>i64</code>.
                </td>
              </tr>
              <tr>
                <td>
                  <code>i64.load8_s/u</code>, <code>i64.load16_s/u</code>,{' '}
                  <code>i64.load32_s/u</code>
                </td>
                <td>1 / 2 / 4</td>
                <td>
                  Load narrow signed or unsigned values and extend them to{' '}
                  <code>i64</code>.
                </td>
              </tr>
              <tr>
                <td>
                  <code>i64.store8</code>, <code>i64.store16</code>,{' '}
                  <code>i64.store32</code>
                </td>
                <td>1 / 2 / 4</td>
                <td>
                  Store the low 8, 16, or 32 bits of an <code>i64</code>.
                </td>
              </tr>
              <tr>
                <td>
                  <code>f32.load</code>, <code>f32.store</code>
                </td>
                <td>4</td>
                <td>
                  Read or write an <code>f32</code>.
                </td>
              </tr>
              <tr>
                <td>
                  <code>f64.load</code>, <code>f64.store</code>
                </td>
                <td>8</td>
                <td>
                  Read or write an <code>f64</code>.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Every access must fit completely inside memory. An out-of-bounds load
          or store traps (stops the current WebAssembly call with an error).
          WebAssembly stores and loads use little-endian byte order. (least to
          most significant bit)
        </p>
        <h4>Bulk memory operations</h4>
        <p>
          Bulk instructions copy or initialize ranges instead of processing each
          byte in a loop. Their addresses and lengths are byte counts:
        </p>
        {code(`(module
  (import "env" "memory" (memory 1))

  ;; A passive segment can be copied into memory when needed.
  (data $message "Hello")

  (func (export "copyMessage") (param $destination i32)
    local.get $destination
    i32.const 0
    i32.const 5
    memory.init $message
    data.drop $message)

  (func (export "clearBytes") (param $start i32) (param $count i32)
    local.get $start
    i32.const 0
    local.get $count
    memory.fill)

  (func (export "moveBytes") (param $destination i32) (param $source i32) (param $count i32)
    local.get $destination
    local.get $source
    local.get $count
    memory.copy)
)`)}
        <p>
          <code>memory.init</code> takes destination, source offset in the data
          segment, then length. <code>data.drop</code> discards the passive
          segment "Hello" after it is no longer needed. Not discarding is a
          common source of memory leaks. <code>memory.fill</code> takes
          destination, the low byte of the fill value, and length;{' '}
          <code>memory.copy</code> takes destination, source, and length. These
          operations trap if a requested range is out of bounds.
        </p>
        <h4>Size and growth</h4>
        {code(`(func (export "pageCount") (result i32)
  memory.size)

(func (export "growByOnePage") (result i32)
  i32.const 1
  memory.grow)`)}
        <p>
          <code>memory.size</code> pushes the current page count.{' '}
          <code>memory.grow</code>
          consumes a page count and returns the previous size, or{' '}
          <code>-1</code>
          if growth fails or exceeds the memory limit. After growth, JavaScript
          views of <code>memory.buffer</code> may need to be recreated.
        </p>
        <h4>Using memory from JavaScript</h4>
        <p>
          The entry file receives the shared <code>WebAssembly.Memory</code> as{' '}
          <code>memory</code>. WAT modules that use it import{' '}
          <code>("env", "memory")</code>. Exporting that imported memory makes
          it available as <code>wasm.main.memory</code> too. Use byte offsets
          when reading the buffer directly:
        </p>
        {code(
          `const view = new DataView(memory.buffer);
view.setInt32(0, 42, true); // true selects little-endian
console.log(wasm.main.loadI32(0)); // 42

const bytes = new Uint8Array(memory.buffer);
bytes[4] = 255;`,
          'javascript',
        )}
        <p className="docs-note">
          Refresh a <code>DataView</code> or typed array after memory grows.
          JavaScript represents WebAssembly <code>i64</code> values as
          <code> BigInt</code>, not ordinary numbers.
        </p>
      </section>

      <section id="wat-tables" className="docs-category wat-doc-section">
        <h3>Tables and indirect calls</h3>
        <p>
          A table is an indexed array of references, most commonly
          <code> funcref</code> function references. Tables let a module select
          a function at runtime. A table is separate from linear memory: its
          entries are references, not bytes or numeric addresses.
        </p>
        {code(`(module
  (type $binary (func (param i32 i32) (result i32)))
  (table $operations (export "operations") 2 funcref)

  (func $add (param $a i32) (param $b i32) (result i32)
    local.get $a
    local.get $b
    i32.add)
  (func $multiply (param $a i32) (param $b i32) (result i32)
    local.get $a
    local.get $b
    i32.mul)

  ;; Initialize table slots 0 and 1 with these functions.
  (elem (i32.const 0) $add $multiply)

  (func (export "apply") (param $slot i32) (param $a i32) (param $b i32) (result i32)
    local.get $a
    local.get $b
    local.get $slot
    call_indirect (type $binary))
)`)}
        <p>
          The active <code>elem</code> segment initializes table slots when the
          module is instantiated. <code>call_indirect</code> consumes its
          function arguments and then the table index (the index is on top of
          the stack); its declared <code>type</code> must match the selected
          function's signature. For this example,{' '}
          <code>wasm.main.apply(0, 6, 7)</code> returns <code>13</code> and slot{' '}
          <code>1</code> returns <code>42</code>. An out-of-range index, empty
          slot, or mismatched function signature traps.
        </p>
        <h4>Table instructions</h4>
        <div className="wat-doc-table-wrap">
          <table className="wat-doc-table">
            <thead>
              <tr>
                <th>Instruction</th>
                <th>Stack inputs</th>
                <th>Result / effect</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <code>table.get</code>
                </td>
                <td>index</td>
                <td>Push the reference at that slot.</td>
              </tr>
              <tr>
                <td>
                  <code>table.set</code>
                </td>
                <td>index, reference</td>
                <td>Replace the slot's reference.</td>
              </tr>
              <tr>
                <td>
                  <code>table.size</code>
                </td>
                <td>—</td>
                <td>Push the current number of slots.</td>
              </tr>
              <tr>
                <td>
                  <code>table.grow</code>
                </td>
                <td>reference, count</td>
                <td>
                  Append slots filled with the reference; push the previous
                  size, or <code>-1</code> on failure.
                </td>
              </tr>
              <tr>
                <td>
                  <code>table.fill</code>
                </td>
                <td>start, reference, count</td>
                <td>Fill a range of slots with the reference.</td>
              </tr>
              <tr>
                <td>
                  <code>table.copy</code>
                </td>
                <td>destination, source, count</td>
                <td>Copy a range of slots between tables.</td>
              </tr>
              <tr>
                <td>
                  <code>table.init</code>
                </td>
                <td>destination, element offset, count</td>
                <td>
                  Copy references from a passive element segment into the table.
                </td>
              </tr>
              <tr>
                <td>
                  <code>elem.drop</code>
                </td>
                <td>—</td>
                <td>Discard a passive element segment after initialization.</td>
              </tr>
              <tr>
                <td>
                  <code>call_indirect</code>
                </td>
                <td>arguments, table index</td>
                <td>Call the referenced function after checking its type.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          For example, <code>table.get</code> takes an index and pushes the
          reference; <code>table.set</code> takes the index first and the new
          reference second. <code>ref.func $add</code> pushes a reference to a
          function declared in the module, and <code>ref.null func</code> pushes
          an empty function reference; <code>ref.is_null</code> tests a
          reference. An active element segment initializes a table during
          instantiation; a passive segment is initialized later using{' '}
          <code>table.init</code>
          and can then be discarded with <code>elem.drop</code>. Table accesses
          and range operations trap when an index or range is outside the table.
        </p>
        <p>Export a table to inspect or update it from JavaScript:</p>
        {code(
          `const table = wasm.main.operations;
console.log(table.length); // current number of entries
const selected = table.get(0);
table.set(1, selected);
const oldLength = table.grow(1, selected);`,
          'javascript',
        )}
        <p className="docs-note">
          A JavaScript <code>WebAssembly.Table</code> exposes{' '}
          <code>length</code>,<code> get(index)</code>,{' '}
          <code>set(index, reference)</code>, and
          <code>grow(count, reference)</code>. Calls through a WAT table still
          require the selected function to have the signature declared by
          <code> call_indirect</code>.
        </p>
      </section>

      <section id="wat-javascript" className="docs-category wat-doc-section">
        <h3>Using WAT from JavaScript</h3>
        <p>
          Call <code>await instantiateWasm()</code> to compile and instantiate
          every
          <code>.wat</code> file. The result is keyed by module file name:
        </p>
        {code(
          `const wasm = await instantiateWasm();

const main = wasm.main;       // main.wat
const result = main.add(3, 4);
console.log(result);          // 7

println("Exported value:", result);`,
          'javascript',
        )}
        <p>
          For modules with nested paths, the filename stem and final path
          segment are both available as aliases. For example,{' '}
          <code>math/add.wat</code> can be reached as{' '}
          <code>wasm["math/add"]</code> or <code>wasm.add</code>.
        </p>
        <p>WAT modules can import the CloverCode environment namespace:</p>
        {code(`(module
  (import "env" "log_i32" (func $log_i32 (param i32)))
  (func (export "run")
    i32.const 42
    call $log_i32)
)`)}
        <p>
          Built-in environment imports are <code>log_i32</code>,{' '}
          <code>log_f32</code>, and <code>log_f64</code>. The JavaScript entry
          also provides <code>canvas</code>,<code> ctx</code>,{' '}
          <code>width</code>, <code>height</code>, <code>memory</code>, and{' '}
          <code>println</code>.
        </p>
      </section>

      <section id="wat-modules" className="docs-category wat-doc-section">
        <h3>Multiple WAT files</h3>
        <p>
          Import another WAT module with its module name. A file named
          <code> math.wat</code> is imported as <code>"math"</code>. CloverCode
          instantiates dependencies before modules that depend on them.
        </p>
        {code(`;; math.wat
(module
  (func (export "multiply") (param i32 i32) (result i32)
    local.get 0
    local.get 1
    i32.mul)
)`)}
        {code(`;; app.wat
(module
  (import "math" "multiply" (func $multiply (param i32 i32) (result i32)))
  (func (export "square") (param i32) (result i32)
    local.get 0
    local.get 0
    call $multiply)
)`)}
        <p className="docs-note">
          Circular dependencies are not supported. Custom imports can be
          supplied to
          <code> instantiateWasm({'{ moduleName: exports }'})</code>; unresolved
          imports produce a compilation or instantiation error.
        </p>
      </section>

      <section id="wat-reference" className="docs-category wat-doc-section">
        <h3>Quick reference</h3>
        <div className="wat-doc-table-wrap">
          <table className="wat-doc-table">
            <thead>
              <tr>
                <th>Instruction</th>
                <th>Purpose</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <code>i32.const</code>, <code>i64.const</code>
                </td>
                <td>Push an integer constant.</td>
              </tr>
              <tr>
                <td>
                  <code>f32.const</code>, <code>f64.const</code>
                </td>
                <td>Push a floating-point constant.</td>
              </tr>
              <tr>
                <td>
                  <code>local.get</code>, <code>local.set</code>
                </td>
                <td>Read or update a local variable.</td>
              </tr>
              <tr>
                <td>
                  <code>global.get</code>, <code>global.set</code>
                </td>
                <td>Read or update a global variable.</td>
              </tr>
              <tr>
                <td>
                  <code>i32.add</code>, <code>i32.sub</code>,{' '}
                  <code>i32.mul</code>
                </td>
                <td>Integer arithmetic.</td>
              </tr>
              <tr>
                <td>
                  <code>i32.div_s</code>, <code>i32.rem_s</code>
                </td>
                <td>Signed division and remainder.</td>
              </tr>
              <tr>
                <td>
                  <code>i32.load</code>, <code>i32.store</code>
                </td>
                <td>Read or write a 32-bit memory value.</td>
              </tr>
              <tr>
                <td>
                  <code>call</code>
                </td>
                <td>Call a function.</td>
              </tr>
              <tr>
                <td>
                  <code>if ... else ... end</code>
                </td>
                <td>Run one of two conditional branches.</td>
              </tr>
              <tr>
                <td>
                  <code>loop ... end</code>, <code>br</code>
                </td>
                <td>Build and branch out of loops.</td>
              </tr>
              <tr>
                <td>
                  <code>br_if</code>
                </td>
                <td>Branch when a stack value is nonzero.</td>
              </tr>
              <tr>
                <td>
                  <code>return</code>
                </td>
                <td>Return immediately from a function.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <footer className="docs-footer">
        <h3>Keep learning</h3>
        <p>
          Read the{' '}
          <a
            href="https://webassembly.github.io/spec/core/text/index.html"
            target="_blank"
            rel="noopener noreferrer"
          >
            WebAssembly text format specification
          </a>{' '}
          for the complete language, or use{' '}
          <a
            href="https://developer.mozilla.org/en-US/docs/WebAssembly"
            target="_blank"
            rel="noopener noreferrer"
          >
            MDN WebAssembly documentation
          </a>{' '}
          for JavaScript integration details.
        </p>
        <p>
          Clover documentation ·{' '}
          <a
            href={`${import.meta.env.BASE_URL}documentation-credits.txt`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Credits and license
          </a>
        </p>
      </footer>
    </article>
  );
}
