import { Link } from 'react-router-dom';
import { SHADER_ASSETS } from '../lib/shaderProject';

const references = {
  p5js: [
    ['p5.js reference', 'https://p5js.org/reference/'],
    ['p5.js tutorials', 'https://p5js.org/tutorials/'],
  ],
  'web-development': [
    ['HTML — MDN', 'https://developer.mozilla.org/en-US/docs/Web/HTML'],
    ['CSS — MDN', 'https://developer.mozilla.org/en-US/docs/Web/CSS'],
    [
      'JavaScript — MDN',
      'https://developer.mozilla.org/en-US/docs/Web/JavaScript',
    ],
    ['Web APIs — MDN', 'https://developer.mozilla.org/en-US/docs/Web'],
  ],
  ctx2d: [
    [
      'Canvas API — MDN',
      'https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API',
    ],
  ],
  glsl: [
    [
      'GLSL ES 3.00 specification — Khronos (PDF)',
      'https://registry.khronos.org/OpenGL/specs/es/3.0/GLSL_ES_Specification_3.00.pdf',
    ],
    [
      'WebGL API — MDN',
      'https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API',
    ],
  ],
};

const uniforms = [
  ['vec2 uResolution', 'Canvas width and height in pixels.'],
  ['float uTime', 'Elapsed animation time in seconds.'],
  ['float uDeltaTime', 'Time since the previous frame in seconds.'],
  ['int uFrame', 'Frame counter.'],
  [
    'vec4 uMouse',
    'Current pointer coordinates in xy and click coordinates in zw.',
  ],
];

function Code({ children }) {
  return (
    <pre className="docs-code-block">
      <code>{children}</code>
    </pre>
  );
}

/** Official language references plus documentation only for CloverCode extensions. */
export default function OfficialDocumentation({ section }) {
  const audio = section.id === 'p5js' || section.id === 'web-development';
  return (
    <section
      className="processing-docs"
      aria-label={`${section.label} documentation`}
    >
      <h2>{section.label}</h2>
      <p>
        Use the official references for the language and its standard APIs. The
        notes below cover only CloverCode-specific features.
      </p>
      <nav
        className="docs-official-links"
        aria-label={`${section.label} official references`}
      >
        {references[section.id].map(([label, href]) => (
          <a key={href} href={href} target="_blank" rel="noopener noreferrer">
            {label} ↗
          </a>
        ))}
      </nav>
      <h3>CloverCode features</h3>
      {audio && (
        <>
          <details className="docs-custom-entry" open>
            <summary>Bundled sound effects: getSound / playSound</summary>
            <p>
              <code>getSound(name)</code> returns a cached audio element.{' '}
              <code>playSound(sound, volume)</code> plays it from the beginning;
              volume ranges from 0 to 1. Use a click or key interaction to start
              audio.
            </p>
            <Code>
              {section.id === 'p5js'
                ? 'function mousePressed() {\n  playSound(getSound("retro/coin"), 0.5);\n}'
                : '<button id="coin">Play sound</button>\n<script>\n  document.getElementById("coin").addEventListener("click", () => {\n    playSound(getSound("retro/coin"), 0.5);\n  });\n</script>'}
            </Code>
            <p>
              Click a quoted sound name in the code editor to open the sound
              picker. These helpers use CloverCode’s bundled sounds; they are
              not p5.sound APIs.
            </p>
            <Link to="/docs/processingjs/playSound">
              Bundled sound picker and preview
            </Link>
          </details>
          <details className="docs-custom-entry">
            <summary>
              Bundled music: getMusic / playMusic / pauseMusic / stopMusic
            </summary>
            <p>
              <code>getMusic(name)</code> returns a cached track.{' '}
              <code>playMusic(track, options)</code> plays or resumes it.
              Options include <code>loop</code>, <code>volume</code> (0–1),{' '}
              <code>restart</code>, and <code>fadeIn</code>/<code>fadeOut</code>{' '}
              in seconds. Only one track is active at a time.
            </p>
            <Code>
              {
                '// Call from a click or key handler.\nconst track = getMusic("arcade/stage-1");\nplayMusic(track, { loop: true, volume: 0.4, fadeIn: 1 });\n\n// Pause without resetting playback:\npauseMusic(track);\n// Stop and rewind:\nstopMusic(track);'
              }
            </Code>
            <p>
              Click a quoted music name in the editor to browse tracks and
              credits. Calling <code>pauseMusic()</code> or{' '}
              <code>stopMusic()</code> without an argument uses the active
              track.
            </p>
            <Link to="/docs/processingjs/playMusic">
              Bundled music picker, preview, and credits
            </Link>
          </details>
        </>
      )}
      {section.id === 'p5js' && (
        <details className="docs-custom-entry">
          <summary>Sketch environment and bundled images</summary>
          <p>
            Some p5.js DOM, network-loading, and export methods are disabled in
            sketch projects. Use a Web Development project for page controls.
            The preview allows only approved image and media sources.
          </p>
          <p>
            CloverCode’s <code>getImage("avatars/…")</code> helper and avatar
            picker belong to ProcessingJS, not p5.js. Standard p5.js images use{' '}
            <code>loadImage()</code>; consult the p5.js reference above.
          </p>
          <Link to="/docs/processingjs/image">
            ProcessingJS bundled image helper
          </Link>
        </details>
      )}
      {section.id === 'web-development' && (
        <details className="docs-custom-entry">
          <summary>Project files, assets, and preview behavior</summary>
          <p>
            Use relative paths to your project’s files, such as{' '}
            <code>./style.css</code> and <code>./script.js</code>. Local file
            requests are served from the project’s virtual filesystem. Bundled
            sound and music helpers are installed before your scripts run.
          </p>
          <p>
            Remote images and media are restricted by the preview policy. The
            ProcessingJS <code>getImage()</code> avatar helper is not installed
            in web pages.
          </p>
          <p>
            Turn off <strong>Auto-run</strong> in the preview toolbar to edit
            without automatic restarts, then use <strong>Restart</strong> to run
            the latest files.
          </p>
        </details>
      )}
      {section.id === 'ctx2d' && (
        <p>
          The Canvas 2D editor runs your code in a worker with a canvas context.
          Use the MDN reference above for the standard drawing API; DOM-only
          page controls belong in a Web Development project.
        </p>
      )}
      {section.id === 'glsl' && (
        <>
          <details className="docs-custom-entry" open>
            <summary>Shader entry point and supplied uniforms</summary>
            <p>
              CloverCode runs GLSL ES 3.00 fragment shaders in WebGL 2. The
              final pass is <code>image.glsl</code>. The starter declares{' '}
              <code>in vec2 uv</code>, <code>out vec4 fragColor</code>, and
              these uniforms:
            </p>
            <dl className="docs-custom-uniforms">
              {uniforms.map(([name, description]) => (
                <div key={name}>
                  <dt>
                    <code>{name}</code>
                  </dt>
                  <dd>{description}</dd>
                </div>
              ))}
            </dl>
            <Code>
              {
                '#version 300 es\nprecision highp float;\nin vec2 uv;\nout vec4 fragColor;\nuniform float uTime;\n\nvoid main() {\n  fragColor = vec4(uv, 0.5 + 0.5 * sin(uTime), 1.0);\n}'
              }
            </Code>
          </details>
          <details className="docs-custom-entry">
            <summary>Buffer passes and bundled textures</summary>
            <p>
              Additional <code>.glsl</code> files are buffer passes. A pass
              called <code>trail.glsl</code> is available as{' '}
              <code>uniform sampler2D channel_trail;</code>. Buffer passes
              sample the previous frame’s buffers; the final image pass samples
              the current frame’s results. Per-buffer settings control
              filtering, mipmaps, and wrapping.
            </p>
            <p>
              Declare a bundled texture’s exact channel name as a{' '}
              <code>sampler2D</code>:
            </p>
            <ul>
              {SHADER_ASSETS.map((asset) => (
                <li key={asset.channel}>
                  <code>{asset.channel}</code> — {asset.name}
                </li>
              ))}
            </ul>
            <Code>
              {
                'uniform sampler2D asset_blue_noise_rgba;\n// Inside main():\nvec4 noise = texture(asset_blue_noise_rgba, uv);'
              }
            </Code>
            <p>
              The bundled cubemap image is exposed as a 2D texture, not a{' '}
              <code>samplerCube</code>. JavaScript audio helpers are not
              available inside GLSL.
            </p>
          </details>
        </>
      )}
    </section>
  );
}
