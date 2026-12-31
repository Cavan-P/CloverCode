import { programImageSources } from './programImages';
import { programSoundFileSources } from './programSounds';
import { programMusicSources } from './programMusic';
import { drawFrame } from './cppGraphics';

/** Allowlisted media bridge. C++ receives names only, never DOM objects or URLs. */
export function createCppMedia(onError = () => {}) {
  const images = new Map();
  const sounds = new Map();
  let music = null;
  let musicName = '';
  let stopped = false;
  let disposed = false;
  let last = null;
  let lastSound = -Infinity;
  const reported = new Set();
  const report = (error) => {
    const message = error.message || String(error);
    if (!disposed && !reported.has(message) && reported.size < 10) {
      reported.add(message);
      onError(message);
    }
  };
  const source = (library, name) => {
    if (!Object.hasOwn(library, name))
      throw new Error(`Unknown bundled asset: ${name}`);
    return new URL(library[name], window.location.href).href;
  };
  const replay = () => {
    if (!last || disposed) return;
    const { context, commands } = last;
    context.clearRect(0, 0, 400, 400);
    drawFrame(context, commands, images);
  };
  const play = (audio) => {
    const promise = audio.play();
    promise?.catch((error) =>
      report(
        error.name === 'NotAllowedError'
          ? new Error(
              'Audio is blocked. Click the canvas, then trigger the sound or music again.',
            )
          : error,
      ),
    );
  };
  return {
    render(context, commands) {
      const clearIndex = commands.findLastIndex(
        (command) => command[0] === 'clear',
      );
      const history =
        clearIndex >= 0
          ? commands.slice(clearIndex)
          : [...(last?.commands ?? []), ...commands];
      last = { context, commands: history.slice(-10000) };
      for (const [type, name] of commands) {
        if (type !== 'image' || images.has(name) || images.size >= 64) continue;
        try {
          const url = source(programImageSources, name);
          const image = new Image();
          images.set(name, image);
          image.crossOrigin = 'anonymous';
          image.onload = replay;
          image.onerror = () =>
            report(new Error(`Could not load image: ${name}`));
          image.src = url;
        } catch (error) {
          report(error);
        }
      }
      drawFrame(context, commands, images);
    },
    command({ action, name, volume, loop }) {
      if (stopped || disposed) return;
      try {
        const level = Math.max(0, Math.min(1, Number(volume) || 0));
        if (action === 0) {
          if (performance.now() - lastSound < 40) return;
          lastSound = performance.now();
          if (!sounds.has(name)) {
            if (sounds.size >= 32) return;
            sounds.set(name, new Audio(source(programSoundFileSources, name)));
          }
          const sound = sounds.get(name);
          sound.volume = level;
          sound.currentTime = 0;
          play(sound);
        } else if (action === 1) {
          if (musicName !== name) {
            const url = source(programMusicSources, name);
            music?.pause();
            music = new Audio(url);
            musicName = name;
          }
          music.volume = level;
          music.loop = Boolean(loop);
          if (music.paused) play(music);
        } else if (action === 2) music?.pause();
        else if (action === 3 && music) {
          music.pause();
          music.currentTime = 0;
        }
      } catch (error) {
        report(error);
      }
    },
    stop() {
      stopped = true;
      music?.pause();
      for (const sound of sounds.values()) sound.pause();
    },
    dispose() {
      this.stop();
      disposed = true;
      last = null;
      for (const image of images.values()) image.onload = image.onerror = null;
      images.clear();
      sounds.clear();
    },
  };
}
