export const arcadeStarter = [
  {
    name: 'index.html',
    content: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Little Creature</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <p id="speech" role="status">Hi! I'm Bloop.</p>

  <button id="creature" aria-label="Poke the creature">
    <span class="horn"></span>
    <span class="horn"></span>
    <span class="body">
      <span class="eyes">
        <span class="eye"><span class="pupil"></span></span>
        <span class="eye"><span class="pupil"></span></span>
      </span>
      <span class="mouth"></span>
    </span>
    <span class="foot"></span>
    <span class="foot"></span>
    <span class="snore">z Z z</span>
  </button>

  <p class="hint">Move around, give it a poke, or let it nap.</p>
  <script src="script.js"></script>
</body>
</html>`,
  },
  {
    name: 'style.css',
    content: `/* Click a color to change it and give your creature a new look. */
:root {
  --room: #ffd98a;
  --skin: #5468d4;
  --belly: #8fa0f5;
  --horns: #f2703f;
  --ink: #262245;
}

* {
  box-sizing: border-box;
}

body {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 40px;
  min-height: 100vh;
  margin: 0;
  padding: 20px;
  background: var(--room);
  color: var(--ink);
  font-family: system-ui, sans-serif;
}

#speech {
  margin: 0;
  padding: 12px 18px;
  border-radius: 18px 18px 18px 4px;
  background: white;
  font-size: 17px;
  font-weight: 600;
}

.hint {
  margin: 0;
  font-size: 13px;
}

#creature {
  position: relative;
  width: 210px;
  height: 200px;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  transform-origin: bottom;
}

#creature:focus-visible {
  outline: 3px dashed var(--ink);
  outline-offset: 14px;
}

#creature span {
  display: block;
}

/* Try other numbers in border-radius to change its shape. */
#creature .body {
  position: absolute;
  inset: 0;
  border-radius: 50% 50% 42% 42% / 62% 62% 36% 36%;
  background: radial-gradient(circle at 50% 105%, var(--belly) 38%, var(--skin) 39%);
  transform-origin: bottom;
  animation: breathe 3s ease-in-out infinite;
}

@keyframes breathe {
  50% { transform: scale(1.03, 0.96); }
}

#creature .horn {
  position: absolute;
  top: -18px;
  left: 38px;
  width: 34px;
  height: 60px;
  border-radius: 100% 0 0 0;
  background: var(--horns);
  transform: rotate(-14deg);
}

#creature .horn + .horn {
  left: auto;
  right: 38px;
  transform: scaleX(-1) rotate(-14deg);
}

#creature .foot {
  position: absolute;
  bottom: -12px;
  left: 42px;
  width: 48px;
  height: 24px;
  border-radius: 50%;
  background: var(--horns);
}

#creature .foot + .foot {
  left: auto;
  right: 42px;
}

#creature .eyes {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 56px;
}

#creature .eye {
  display: grid;
  place-items: center;
  width: 50px;
  height: 50px;
  border-radius: 50%;
  background: white;
  transition: transform 0.12s;
}

#creature .pupil {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, white 18%, var(--ink) 20%);
}

#creature .mouth {
  width: 38px;
  height: 18px;
  margin: 12px auto 0;
  border-radius: 0 0 40px 40px;
  background: var(--ink);
  transition: 0.2s;
}

#creature .snore {
  position: absolute;
  top: -30px;
  right: -14px;
  font-size: 24px;
  font-weight: bold;
  color: var(--ink);
  opacity: 0;
  transition: opacity 0.5s;
}

#creature.blink .eye, #creature.asleep .eye {
  transform: scaleY(0.1);
}

#creature.poked .mouth {
  width: 30px;
  height: 32px;
  border-radius: 50%;
}

#creature.asleep .mouth {
  width: 16px;
  height: 8px;
}

#creature.asleep .snore {
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  #creature .body { animation: none; }
}`,
  },
  {
    name: 'script.js',
    content: `//Teach your creature to say something new!
const sayings = [
  'Hey, that tickles!',
  'Boop!',
  'Do it again!',
  'I was using that spot.',
  'Got any snacks?'
];
const napTime = 6; //seconds of quiet before it falls asleep

const creature = document.querySelector('#creature');
const speech = document.querySelector('#speech');
const eyes = document.querySelectorAll('.eye');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let napTimer;
let pokeTimer;
let pokes = 0;

function wakeUp() {
  if (creature.classList.contains('asleep')) {
    creature.classList.remove('asleep');
    speech.textContent = 'Huh? I was awake!';
  }
  //Every time something happens, start the nap countdown over.
  clearTimeout(napTimer);
  napTimer = setTimeout(() => {
    creature.classList.add('asleep');
    speech.textContent = 'Zzz... cookies... zzz...';
  }, napTime * 1000);
}

function lookAt(x, y){
  for (const eye of eyes) {
    const box = eye.getBoundingClientRect();
    const across = x - (box.left + box.width / 2);
    const down = y - (box.top + box.height / 2);
    const angle = Math.atan2(down, across);
    const reach = Math.min(12, Math.hypot(across, down) / 6);
    eye.firstElementChild.style.transform = 'translate(' +
      Math.cos(angle) * reach + 'px, ' + Math.sin(angle) * reach + 'px)';
  }
}

document.addEventListener('pointermove', event => {
  wakeUp();
  lookAt(event.clientX, event.clientY);
});

creature.addEventListener('click', () => {
  wakeUp();
  speech.textContent = sayings[pokes % sayings.length];
  pokes++;

  creature.classList.add('poked');
  clearTimeout(pokeTimer);
  pokeTimer = setTimeout(() => creature.classList.remove('poked'), 500);

  if (calm) return;
  creature.animate([
    //squash, stretch, then wobble back to normal
    { transform: 'scale(1, 1)' },
    { transform: 'scale(1.25, 0.7)' },
    { transform: 'scale(0.88, 1.15)' },
    { transform: 'scale(1.06, 0.95)' },
    { transform: 'scale(1, 1)' }
  ], { duration: 550, easing: 'ease-out' });
});

function blink(){
  creature.classList.add('blink');
  setTimeout(() => creature.classList.remove('blink'), 130);
  setTimeout(blink, 1500 + Math.random() * 3500);
}

setTimeout(blink, 2000);
wakeUp();`,
  },
];

export const shaderStarter = [
  {
    name: 'image.glsl',
    content: `#version 300 es
precision highp float;
in vec2 uv;
out vec4 fragColor;
uniform vec2 uResolution;
uniform sampler2D channel_render;

//Bloom tuning constants.  Using uniform naming convention because that is usually what these would be. (Hint for upcoming feature)
const float uSpread = 12.0;
const float uThreshold = 0.8;
const float uIntensity = 1.7;

//Brightness function
float getLuminance(vec3 color) {
  return dot(color, vec3(0.2126, 0.7152, 0.0722));
}

//Tonemapping to reduce bloom hdr to sdr
vec3 ACES(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

//Define textures to input into the bloom pass.
#define uTexture channel_render
#define vUv uv

//Bloom main loop
void main() {
  vec4 baseColor = texture(uTexture, vUv);
  vec2 texelSize = (1.0 / uResolution) * uSpread;

  vec3 bloom = vec3(0.0);
  float totalWeight = 0.0;
  //9x9 gaussian blur kernel
  for (int x = -4; x <= 4; x++) {
    for (int y = -4; y <= 4; y++) {
      vec2 offset = vec2(float(x), float(y)) * texelSize;
      vec3 sampleColor = texture(uTexture, vUv + offset, 4.0).rgb;
      float luma = getLuminance(sampleColor);
      float contribution = smoothstep(uThreshold - 0.3, uThreshold + 0.3, luma);
      float weight = exp(-0.5 * float(x * x + y * y));
      bloom += sampleColor * contribution * weight;
      totalWeight += weight;
    }
  }

  bloom /= totalWeight;

  //Composite the bloom and normal color.
  vec3 finalColor = baseColor.rgb + (bloom * uIntensity);
  fragColor = vec4(ACES(finalColor * 1.1) * 1.1, baseColor.a);
}
`,
  },
  {
    name: 'render.glsl',
    content: `#version 300 es
precision highp float;
in vec2 uv;
out vec4 fragColor;
uniform vec2 uResolution;
uniform float uTime;
uniform vec4 uMouse;
uniform sampler2D asset_cubemap;

//Rotation matricies for camera movement.
mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1,0,0, 0,c,s, 0,-s,c); }
mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c,0,-s, 0,1,0, s,0,c); }

//Distance estimator by the one and only michael0884 on https://jbaker.graphics/writings/DEC.html
vec3 orbitColor;
float de( vec3 p ) {
  //Too many trees
  float scale = 1.9073f;
  float angle1 = -9.83f;
  float angle2 = -1.16f;
  vec3 shift = vec3( -3.908f, -4.793f, 4.195f );
  vec3 color = vec3( -0.14, 0.1f, -0.01f );
  vec2 a1 = vec2(sin(angle1), cos(angle1));
  vec2 a2 = vec2(sin(angle2), cos(angle2));
  mat2 rmZ = mat2(a1.y, a1.x, -a1.x, a1.y);
  mat2 rmX = mat2(a2.y, a2.x, -a2.x, a2.y);
  float s = 1.0;
  orbitColor = vec3( 0.0f );
  for (int i = 0; i <11; ++i) {
    p.xyz = abs(p.xyz);
    p.xy *= rmZ;
    p.xy += min( p.x - p.y, 0.0 ) * vec2( -1., 1. );
    p.xz += min( p.x - p.z, 0.0 ) * vec2( -1., 1. );
    p.yz += min( p.y - p.z, 0.0 ) * vec2( -1., 1. );
    p.yz *= rmX;
    p *= scale;
    s *= scale;
    p.xyz += shift;
    orbitColor = max( orbitColor, p.xyz * color);
  }
  vec3 d = abs( p ) - vec3( 6.0f );
  return ( min( max( d.x, max( d.y, d.z ) ), 0.0 ) + length( max( d, 0.0 ) ) ) / s;
}

//Tonemapping for alternate use as a color cruncher
vec3 ACES(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

//Gets the surface normal of the landscape at ray hit.
vec3 delf(vec3 p){
  float mid=de(p);
  vec2 e=vec2(0.001,0.0);
  return normalize(vec3(mid-de(p+e.xyy),mid-de(p+e.yxy),mid-de(p+e.yyx)));
}

//Skybox sampling function.
const vec2 invAtan = vec2(0.1591, 0.3183);
vec2 sampleSphericalMap(vec3 dir) {
  vec3 d = normalize(dir);
  vec2 uv = vec2(atan(d.z, d.x), asin(d.y));
  uv *= invAtan;
  uv += 0.5;
  return uv;
}

//Raymarch main loop.
void main() {
  
  vec2 mou=vec2(0.5)*uResolution.xy;
  if(uMouse.x>1.0&&uMouse.y>1.0){
    mou=uMouse.xy;
  }
  //Init output color.
  fragColor=vec4(1.0);

  //Screenspace
  vec2 vuv=(gl_FragCoord.xy/uResolution.xx)-vec2(0.5,0.5*(uResolution.x/uResolution.y));

  //init ray origin and direction.
  vec3 ro=vec3(-1.9,5.5,-1.5);
  vec3 iro=ro;
  vec3 rd=vec3(vuv,0.99);
  rd=normalize(rd);
  rd=rd*rotX((mou.y/uResolution.y-0.5)*3.0);
  rd=rd*rotY(-(mou.x/uResolution.x-0.5)*3.0);

  //raymarch loop
  float tot=0.0;
  for(int i=0;i<60;i++){
    float dis=de(ro-rd*0.001)-0.0005;
    ro+=rd*dis*1.5;
    tot+=(dis)*0.1;
  }

  float d=distance(iro,ro);

  //if no hit, add the sky texture
  if(d>15.0){
    fragColor.rgb=ACES(pow(texture(asset_cubemap,sampleSphericalMap(rd*vec3(1,2,1))).rgb*1.2,vec3(0.7)))*1.1;
  }else{

    //Calculate lighting
  vec3 norm=delf(ro);
  vec3 lightPos=normalize(vec3(-3,-2,-0.2));
  vec3 fog=ACES(4.0/vec3(d));
  float li=dot(rd,norm)*0.5+dot(norm,lightPos)*0.05+0.3-tot;
  float spec=pow((dot(norm,lightPos)*0.5+0.5),2.0);
  fragColor.rgb=vec3((li*orbitColor*fog*0.7+spec*0.4*vec3(1,0.95,0.8)))*1.1;
}
  
}
`,
  },
];
