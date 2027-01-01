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
