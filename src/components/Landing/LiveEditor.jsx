import { useEffect, useMemo, useRef, useState } from 'react';
import Workspace from '../CodeEditor/Workspace';
import RestartButton from '../CodeEditor/Buttons/RestartButton';
import buildJs from '../../lib/JSCodeBuilder';
import useLivePreview from '../../lib/useLivePreview';
import { arcadeStarter } from './arcadeStarter';
import {
  bundleProjectFiles,
  getStarterContent,
  isHtmlFile,
  normalizeFileName,
  sortFilesForTabs,
} from '../../lib/projectFiles';

const starterFiles = arcadeStarter;

function HtmlDemo({ active }) {
  const [files, setFiles] = useState(starterFiles);
  const [activeFileName, setActiveFileName] = useState('index.html');
  const [editorTitle, setEditorTitle] = useState('Little Creature');
  const [previewEntry, setPreviewEntry] = useState('index.html');
  const [previewVersion, setPreviewVersion] = useState(0);
  const [notice, setNotice] = useState('');
  const [settledFiles, setSettledFiles] = useState(files);
  const previewRef = useRef(null);
  const liveCode = useMemo(
    () => ({
      format: 'single',
      source: bundleProjectFiles(settledFiles, previewEntry),
    }),
    [settledFiles, previewEntry],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setSettledFiles(files), 350);
    return () => window.clearTimeout(timer);
  }, [files]);

  useEffect(() => {
    const navigate = (event) => {
      if (
        !previewRef.current?.isMessageFromPreview(event.source) ||
        event.data?.type !== 'kacl:navigate-file'
      )
        return;
      const target = files.find(
        (file) =>
          isHtmlFile(file.name) &&
          file.name.toLowerCase() === String(event.data.file).toLowerCase(),
      );
      if (target) setPreviewEntry(target.name);
    };
    window.addEventListener('message', navigate);
    return () => window.removeEventListener('message', navigate);
  }, [files]);

  function checkedName(rawName, oldName) {
    const result = normalizeFileName(rawName);
    if (!result.ok) return result;
    if (
      files.some(
        (file) =>
          file.name !== oldName &&
          file.name.toLowerCase() === result.name.toLowerCase(),
      )
    )
      return { ok: false, error: 'A file with that name already exists.' };
    return result;
  }

  function addFile(rawName) {
    const result = checkedName(rawName);
    if (!result.ok) return result;
    setFiles((current) =>
      sortFilesForTabs([
        ...current,
        { name: result.name, content: getStarterContent(result.name) },
      ]),
    );
    setActiveFileName(result.name);
    return result;
  }

  function renameFile(oldName, rawName) {
    if (oldName === 'index.html')
      return { ok: false, error: 'Keep index.html as your starting page.' };
    const result = checkedName(rawName, oldName);
    if (!result.ok) return result;
    setFiles((current) =>
      sortFilesForTabs(
        current.map((file) =>
          file.name === oldName ? { ...file, name: result.name } : file,
        ),
      ),
    );
    if (activeFileName === oldName) setActiveFileName(result.name);
    if (previewEntry === oldName)
      setPreviewEntry(isHtmlFile(result.name) ? result.name : 'index.html');
    return result;
  }

  function deleteFile(name) {
    if (name === 'index.html')
      return { ok: false, error: 'Keep index.html as your starting page.' };
    setFiles((current) => current.filter((file) => file.name !== name));
    if (activeFileName === name) setActiveFileName('index.html');
    if (previewEntry === name) setPreviewEntry('index.html');
    return { ok: true };
  }

  function reset() {
    setFiles(starterFiles);
    setSettledFiles(starterFiles);
    setActiveFileName('index.html');
    setPreviewEntry('index.html');
    setEditorTitle('Little Creature');
    setPreviewVersion((value) => value + 1);
    setNotice('Fresh canvas. Try something new!');
  }

  return (
    <div className="landing-live-workspace">
      <div className="landing-demo-toolbar">
        <span>No account needed. Changes here are just for fun.</span>
        <button type="button" className="landing-text-button" onClick={reset}>
          Reset demo
        </button>
      </div>
      <Workspace
        type="html"
        data={{
          matchPreviewHeight: true,
          allowFullscreen: false,
          workspaceActive: active,
          autoRetryPreview: true,
          editorTitle,
          setEditorTitle,
          editorReady: true,
          files,
          activeFileName,
          setActiveFileName,
          entryFile: 'index.html',
          previewVersion,
          previewRef,
          liveCode,
          canvasWidth: 420,
          canvasHeight: 420,
          addFile,
          renameFile,
          deleteFile,
          updateFileContent: (name, content) =>
            setFiles((current) =>
              current.map((file) =>
                file.name === name ? { ...file, content } : file,
              ),
            ),
          setSaveProjectError: setNotice,
          setSaveProjectStatus: setNotice,
          saveFromShortcut: () =>
            setNotice(
              'This is a temporary playground. Open the full editor to save a program.',
            ),
        }}
      />
      <div className="project-action-bar">
        <div className="project-action-right">
          <RestartButton
            restartProgram={() => {
              setSettledFiles(files);
              setPreviewVersion((version) => version + 1);
            }}
          />
        </div>
      </div>
      <p className="landing-demo-notice" role="status">
        {notice ||
          'Tip: select style.css and click a color to try the color picker.'}
      </p>
    </div>
  );
}

const sketches = {
  pjs: `// Feel free to tweak any of the numbers to see what they do.
// Please be aware that Processing.js is outdated and only kept for backwards compatibility with Khan Academy programs.
var ballRadius = 10;
var ballX = 200,
    ballY = 400-ballRadius;
var xVelocity = -5,
    yVelocity = -5;
var paddleWidth = 100;
var paddleY = height-20;
var score = 0;
var topScore = 0;
var going = false;
noStroke(); // Remove outlines from shapes.
draw = function() {
    background(0, 128, 0);
    fill(255, 255, 0);
    rect(mouseX-paddleWidth/2, paddleY, paddleWidth, 10);
    fill(255); // same as: fill(255, 255, 255);
    textAlign(LEFT);
    text("Score:", 20, 20);
    text("High score:", 20, 32);
    text(score, 90, 20);
    text(topScore, 90, 32);
    if(!going) {
        ballX = mouseX;
        ballY = 400-ballRadius;
        textAlign(CENTER, CENTER); // Center the text
        textSize(24);
        text("Click to start the game", width/2, height/2-12);
        textSize(12);
        text("Move your mouse to control the paddle.", width/2, height/2+12);
    } else {
        ballX += xVelocity; // same as: ballX = ballX + ballVelocity;
        ballY += yVelocity;
        // Now, we check for collision with the left, right and top sides.
        if(ballX <= ballRadius || ballX >= width-ballRadius) {
            xVelocity = -xVelocity; // bounce
            score++; // same as: score = score + 1;
        }
        if(ballY <= ballRadius) {
            yVelocity = -yVelocity;
            score++;
        }
        // Collide with paddle
        if(ballY >= paddleY-ballRadius && ballX >= mouseX-paddleWidth/2 && ballX <= mouseX+paddleWidth/2) {
            yVelocity = -yVelocity;
            ballY = paddleY-ballRadius; // Prevent "paddle skating"
            score++;
        }
        if(score > topScore) {
            topScore = score;
        }
        if(ballY > height) {
            going = false;
            score = 0;
        }
    }
    fill(255);
    ellipse(ballX, ballY, ballRadius*2, ballRadius*2);
};
mouseClicked = function() {
    going = true; // start the game
};
`,
  p5: `// Click to plant flowers. Try changing petal size or colors.
const flowers = [{x: 210, y: 190, color: 180}];
function setup() { createCanvas(420, 420); }
function mousePressed() {
  if (mouseX >= 0 && mouseX < width && mouseY >= 0 && mouseY < height) {
    flowers.push({x: mouseX, y: mouseY, color: random(100, 245)});
  }
}
function draw() {
  background(235, 242, 222);
  for (const flower of flowers) {
    stroke(85, 140, 95); strokeWeight(3);
    line(flower.x, flower.y, flower.x, height);
    noStroke(); push(); translate(flower.x, flower.y);
    rotate(sin(frameCount * 0.02) * 0.15);
    fill(flower.color, 140, 185);
    for (let i = 0; i < 6; i++) {
      ellipse(20, 0, 32, 22); rotate(TWO_PI / 6);
    }
    fill(248, 204, 100); circle(0, 0, 18); pop();
  }
  fill(45, 85, 55); noStroke(); textSize(14);
  text('Click anywhere to plant a flower', 20, 30);
}`,
  ctx2d: `//Try messing with the fog, rain, wind, or the blurry lights.
const maxDrops = 70;
let slideSize = 12; //How big do the drops get before they start to fall?
const wind = 2; //How much should the drops move to one side?
const fogAmount = 0.4; //0-1, bigger value is more opaque
const lightColors = ['#ffb347', '#ffb6b6', '#ffe29a', '#5ed3f3', '#c792ea'];

slideSize = Math.max(3, slideSize / (1 + Math.abs(wind) * 0.25));

const random = (min, max) => min + Math.random() * (max - min);

//Draw the blurry lights
const city = new OffscreenCanvas(width, height);
const paint = city.getContext('2d');
const sky = paint.createLinearGradient(0, 0, 0, height);
sky.addColorStop(0, '#0d1630');
sky.addColorStop(0.7, '#3b3560');
sky.addColorStop(1, '#141324');
paint.fillStyle = sky;
paint.fillRect(0, 0, width, height);
paint.globalCompositeOperation = 'lighter';

for(let i = 0; i < 15; i++){
  const x = random(0, width);
  const y = random(height * 0.35, height);
  const size = random(10, 34);
  const glow = paint.createRadialGradient(x, y, 0, x, y, size);

  glow.addColorStop(0, lightColors[i % lightColors.length]);
  glow.addColorStop(0.75, lightColors[i % lightColors.length]);
  glow.addColorStop(1, 'transparent');

  paint.globalAlpha = random(0.15, 0.55);
  paint.fillStyle = glow;
  paint.fillRect(x - size, y - size, size * 2, size * 2);
}

//Each drop gets its own version of the lights
const lens = new OffscreenCanvas(60, 60);
const shrink = lens.getContext('2d');
shrink.imageSmoothingQuality = 'high';
shrink.drawImage(city, 0, 0, 60, 60);

//Fog to cover the 'glass' until it gets wiped away by a sliding droplet
const fog = new OffscreenCanvas(width, height);
const mist = fog.getContext('2d');
mist.fillStyle = '#8fa3bf';
mist.fillRect(0, 0, width, height);

let drops = [];
function addDrop(x, y, size){
  drops.push({
    x,
    y,
    size,
    speed: 0,
    stretch: 1,
    angle: 0,
    left: random(0.8, 1.1),
    right: random(0.8, 1.1)
  });
}

for(let i = 0; i < maxDrops; i++){
  addDrop(random(0, width), random(0, height), random(4, 10));
}

function moveDrop(drop){
  if(drop.size < slideSize){
    drop.size += random(0, 0.03);
    drop.stretch += (1 - drop.stretch) * 0.05;
    return;
  }

  if(Math.random() < 0.06) drop.speed = random(0.3, 4.5);

  drop.stretch += (1 + drop.speed * 0.16 - drop.stretch) * 0.1;
  drop.y += drop.speed;

  const slideX = Math.abs(random(-0.3, 0.3) * drop.speed) * wind;
  const target = -Math.atan2(slideX, drop.speed);
  drop.angle += (target - drop.angle) * 0.1;
  drop.x += slideX;

  mist.globalCompositeOperation = 'destination-out';
  mist.beginPath();
  mist.arc(drop.x, drop.y, drop.size * 0.8, 0, Math.PI * 2);
  mist.fill();

  if(Math.random() < drop.speed * 0.01){
    addDrop(drop.x, drop.y - drop.size * 1.6, random(2, 4));
    drop.size -= 1;
  }

  //Absorb drops if they collide
  for(const other of drops){
    if(other === drop || other.size > drop.size || other.y < drop.y) continue;

    if(Math.hypot(other.x - drop.x, other.y - drop.y) < drop.size + other.size){
      drop.size = Math.min(14, Math.hypot(drop.size, other.size * 0.5));
      other.size = 0;
    }
  }
}

const shade = ctx.createRadialGradient(0, 0.25, 0.35, 0, 0.05, 1.2);
shade.addColorStop(0, 'rgba(5, 8, 25, 0)');
shade.addColorStop(0.6, 'rgba(5, 8, 25, 0.2)');
shade.addColorStop(1, 'rgba(5, 8, 25, 0.85)');
const shine = ctx.createRadialGradient(0, 0.75, 0, 0, 0.75, 0.75);
shine.addColorStop(0, 'rgba(225, 235, 255, 0.5)');
shine.addColorStop(1, 'rgba(225, 235, 255, 0)');
const glint = ctx.createRadialGradient(-0.3, -0.45, 0, -0.3, -0.45, 0.28);
glint.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
glint.addColorStop(0.4, 'rgba(255, 255, 255, 0.6)');
glint.addColorStop(1, 'rgba(255, 255, 255, 0)');

function traceDrop({ left, right, stretch }) {
  const top = -stretch;
  const neck = 0.6 / stretch;
  ctx.beginPath();
  ctx.moveTo(0, top);
  ctx.bezierCurveTo(neck, top, right, -0.35, right, 0.2);
  ctx.bezierCurveTo(right, 0.75, 0.5, 1.05, 0, 1.05);
  ctx.bezierCurveTo(-0.5, 1.05, -left, 0.75, -left, 0.2);
  ctx.bezierCurveTo(-left, -0.35, -neck, top, 0, top);
}

function drawDrop(drop) {
  const { x, y, size, stretch } = drop;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(drop.angle);
  ctx.scale(size, size);

  ctx.translate(0, 0.18);
  traceDrop(drop);
  ctx.fillStyle = 'rgba(5, 8, 25, 0.25)';
  ctx.fill();
  ctx.translate(0, -0.18);

  traceDrop(drop);
  ctx.clip();
  ctx.scale(1, -1);//Invert the scenery in the droplet
  ctx.drawImage(lens, (x / width) * 20, 15 + (y / height) * 10, 40, 35,
    -1.2, -1.1, 2.4, 1.1 + stretch);
  ctx.scale(1, -1);
  for (const layer of [shade, shine, glint]) {
    ctx.fillStyle = layer;
    ctx.fillRect(-1.2, -stretch, 2.4, stretch + 1.1);
  }
  ctx.restore();
}

let frame = 0;
function draw(){
  frame++;

  if(frame % 10 === 0){
    mist.globalCompositeOperation = 'source-over';
    mist.globalAlpha = 0.06;
    mist.fillRect(0, 0, width, height);
    mist.globalAlpha = 1;
  }

  if(drops.length < maxDrops){
    addDrop(random(0, width), random(0, height / 2), random(1, 4));
  }

  drops.forEach(moveDrop);
  drops = drops.filter(drop => drop.size > 0 && drop.y < height + 20);
  
  ctx.drawImage(city, 0, 0);
  
  ctx.globalAlpha = fogAmount;
  ctx.drawImage(fog, 0, 0);
  ctx.globalAlpha = 1;

  drops.forEach(drawDrop);

  requestAnimationFrame(draw);
}

draw();
`,
  python: `# HIT RESTART OR RUN
# SPAM RESTART OR RUN FOR INFINITE COOLNESS (generates a new one each time)

import random
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection

# set to a number to recreate a picture
SEED = random.randrange(1_000_000)  
random.seed(SEED)

# higher = smaller tiles
LEVEL = random.choice([4, 5])       
PHI = (1 + 5 ** 0.5) / 2

PALETTES = [
    ["#0b132b", "#ff5d73", "#ffd166", "#06d6a0", "#f8f4e3"],
    ["#1d3557", "#e63946", "#f1faee", "#a8dadc", "#ffb703"],
    ["#2b2d42", "#ef233c", "#edf2f4", "#8d99ae", "#fca311"],
    ["#10002b", "#7b2cbf", "#ff9e00", "#e0aaff", "#00f5d4"],
]
colors = random.sample(random.choice(PALETTES), 5)
groups = [colors[:3], colors[3:]]   # thin tiles, thick tiles

# Start with a wheel of 10 triangles (points are complex numbers)
triangles = []
for i in range(10):
    b = 5.2 * np.exp(1j * (2 * i - 1) * np.pi / 10)
    c = 5.2 * np.exp(1j * (2 * i + 1) * np.pi / 10)
    if i % 2 == 0:
        b, c = c, b
    triangles.append((0, 0j, b, c))

# Repeatedly split each triangle into smaller ones
for _ in range(LEVEL):
    smaller = []
    for kind, a, b, c in triangles:
        if kind == 0:
            p = a + (b - a) / PHI
            smaller += [(0, c, p, b), (1, p, c, a)]
        else:
            q = b + (a - b) / PHI
            r = b + (c - b) / PHI
            smaller += [(1, r, c, a), (1, q, r, b), (0, r, q, a)]
    triangles = smaller

# Color in rings around the center to keep the symmetry
chosen, shapes, fills = {}, [], []
for kind, a, b, c in triangles:
    key = (kind, round(abs(b + c) / 2, 3))
    if key not in chosen:
        chosen[key] = random.choice(groups[kind])
    shapes.append([(z.real, z.imag) for z in (a, b, c)])
    fills.append(chosen[key])

fig, ax = plt.subplots(figsize=(7.2, 6), dpi=200)
ax.add_collection(PolyCollection(shapes, facecolors=fills, edgecolors=fills,linewidths=0.3, antialiaseds=False))
ax.set_xlim(-3.6, 3.6)
ax.set_ylim(-3, 3)
ax.set_aspect("equal")
ax.axis("off")
ax.set_title(f"#{SEED}")
plt.tight_layout(pad=0.2)
plt.show()
`,
};

function SketchDemo({ initialRenderer, active }) {
  const [previewVersion, setPreviewVersion] = useState(0);
  const [renderer, setRenderer] = useState(initialRenderer);
  const [source, setSource] = useState(sketches[initialRenderer]);
  const [title, setTitle] = useState(
    {
      pjs: 'Paddle ball',
      p5: 'Plant a little garden',
      ctx2d: 'Rainy window',
    }[initialRenderer],
  );
  const [notice, setNotice] = useState(
    'Play in the preview, or change the code to make it yours.',
  );
  const previewRef = useRef(null);
  const input = useMemo(
    () => ({
      editedSource: source,
      files: starterFiles,
      projectType: 'js',
      projectKey: initialRenderer,
      canvasWidth: 420,
      canvasHeight: 420,
      editorTitle: title,
      jsRenderer: renderer,
    }),
    [source, initialRenderer, title, renderer],
  );
  const [settled, flushPreview] = useLivePreview(input, previewRef);
  const code = useMemo(
    () => ({
      format: 'single',
      source: buildJs(
        420,
        420,
        settled.editorTitle,
        settled.editedSource,
        settled.livePlan,
        settled.jsRenderer,
      ),
    }),
    [settled],
  );
  return (
    <div className="landing-live-workspace">
      <div className="landing-demo-toolbar">
        <span>A live sketch you can change.</span>
        <button
          type="button"
          className="landing-text-button"
          onClick={() => {
            setSource(sketches[renderer]);
            flushPreview({ ...input, editedSource: sketches[renderer] });
            setPreviewVersion((version) => version + 1);
          }}
        >
          Reset demo
        </button>
      </div>
      <Workspace
        type="js"
        data={{
          allowFullscreen: false,
          matchPreviewHeight: true,
          workspaceActive: active,
          autoRetryPreview: true,
          editorTitle: title,
          setEditorTitle: setTitle,
          editorReady: true,
          editedSource: source,
          setEditedSource: setSource,
          previewRef,
          previewVersion,
          liveCode: code,
          canvasWidth: 420,
          canvasHeight: 420,
          jsRenderer: renderer,
          changeJsRenderer: (next) => {
            setRenderer(next);
            setSource(sketches[next]);
            flushPreview({
              ...input,
              editedSource: sketches[next],
              jsRenderer: next,
            });
          },
          setSaveProjectError: setNotice,
          setSaveProjectStatus: () => {},
          saveFromShortcut: () =>
            setNotice('Open the full editor to save your sketch.'),
        }}
      />
      <div className="project-action-bar">
        <div className="project-action-right">
          <RestartButton
            restartProgram={() => {
              flushPreview(input);
              setPreviewVersion((version) => version + 1);
            }}
          />
        </div>
      </div>
      <p className="landing-demo-notice" role="status">
        {notice}
      </p>
    </div>
  );
}

function PythonDemo({ active }) {
  const [previewVersion, setPreviewVersion] = useState(0);
  const [source, setSource] = useState(sketches['python']);
  const files = useMemo(() => [{ name: 'main.py', content: source }], [source]);
  const [title, setTitle] = useState('Penrose Tiling');
  const [notice, setNotice] = useState(
    'Play in the preview, or change the code to make it yours.',
  );
  const previewRef = useRef(null);
  const pythonRef = useRef(null);
  const input = useMemo(
    () => ({
      editedSource: source,
      files,
      projectType: 'python',
      projectKey: 'python',
      canvasWidth: 420,
      canvasHeight: 420,
      editorTitle: title,
      pyRenderer: 'python',
    }),
    [source, files, title],
  );
  const [settled, flushPreview] = useLivePreview(input, previewRef);
  const code = useMemo(
    () => ({
      format: 'single',
      source: settled.editedSource,
    }),
    [settled],
  );
  return (
    <div className="landing-live-workspace">
      <div className="landing-demo-toolbar">
        <span>A live sketch you can change.</span>
        <button
          type="button"
          className="landing-text-button"
          onClick={() => {
            setSource(sketches.python);
            flushPreview({ ...input, editedSource: sketches.python });
            setPreviewVersion((version) => version + 1);
          }}
        >
          Reset demo
        </button>
      </div>
      <Workspace
        type="python"
        data={{
          allowFullscreen: false,
          matchPreviewHeight: true,
          workspaceActive: active,
          autoRetryPreview: true,
          editorTitle: title,
          setEditorTitle: setTitle,
          editorReady: true,
          editedSource: source,
          setEditedSource: setSource,
          files,
          previewRef,
          pythonRef,
          previewVersion,
          liveCode: code,
          canvasWidth: 420,
          canvasHeight: 420,
          setSaveProjectError: setNotice,
          setSaveProjectStatus: () => {},
          saveFromShortcut: () =>
            setNotice('Open the full editor to save your program.'),
        }}
      />
      <div className="project-action-bar">
        <div className="project-action-right">
          <RestartButton
            restartProgram={() => {
              flushPreview(input);
              setPreviewVersion((version) => version + 1);
            }}
          />
        </div>
      </div>
      <p className="landing-demo-notice" role="status">
        {notice}
      </p>
    </div>
  );
}

export default function LiveEditor() {
  const [type, setType] = useState('html');
  const [preloaded, setPreloaded] = useState(['html']);

  useEffect(() => {
    // Let HTML paint first, then warm every runtime without waiting for a click.
    const timers = ['pjs', 'p5', 'ctx2d', 'python'].map((id, index) =>
      window.setTimeout(
        () => {
          setPreloaded((current) =>
            current.includes(id) ? current : [...current, id],
          );
        },
        200 * (index + 1),
      ),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  function selectType(id) {
    setPreloaded((current) =>
      current.includes(id) ? current : [...current, id],
    );
    setType(id);
  }

  return (
    <>
      <div className="playground-types" aria-label="Example code type">
        {[
          ['html', 'HTML / CSS / JS'],
          ['pjs', 'Processing.js'],
          ['p5', 'p5.js'],
          ['ctx2d', 'Canvas 2D'],
          ['python', 'Python'],
        ].map(([id, label]) => (
          <button
            type="button"
            key={id}
            aria-pressed={type === id}
            onClick={() => selectType(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="playground-demo-panels">
        {preloaded.map((id) => (
          <div
            key={id}
            className={`playground-demo-panel${type === id ? ' is-active' : ''}`}
            aria-hidden={type !== id}
            inert={type !== id}
          >
            {id === 'html' ? (
              <HtmlDemo active={type === id} />
            ) : id === 'python' ? (
              <PythonDemo active={type === id} />
            ) : (
              <SketchDemo initialRenderer={id} active={type === id} />
            )}
          </div>
        ))}
      </div>
    </>
  );
}
