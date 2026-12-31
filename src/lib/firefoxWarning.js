/**
 * The one-time Firefox performance warning for Processing.js sketches.
 * @module lib/firefoxWarning
 */
const KEY = 'warnedFirefox';
const PROGRAM_PREFIX = 'clovercode:program-storage:';

/** Shows the warning unless this browser has already seen it. */
export function warnFirefoxOnce() {
  try {
    if (window.localStorage.getItem(KEY)) return;
    window.localStorage.setItem(KEY, 'true');
  } catch {
    return;
  }
  window.alert(
    'This game uses Processing.js, which has poor performance in Firefox. It is strongly recommended you open this in Chrome.',
  );
}

/** Removes the flag that older versions saved separately for every program. */
export function removeProgramWarningFlags() {
  try {
    const storage = window.localStorage;
    const keys = Array.from({ length: storage.length }, (_, i) =>
      storage.key(i),
    );
    for (const key of keys) {
      if (!key.startsWith(PROGRAM_PREFIX)) continue;
      let entries;
      try {
        entries = JSON.parse(storage.getItem(key));
      } catch {
        continue;
      }
      if (!Array.isArray(entries)) continue;
      const kept = entries.filter((entry) => entry?.[0] !== KEY);
      if (kept.length === entries.length) continue;
      storage.setItem(KEY, 'true');
      if (kept.length) storage.setItem(key, JSON.stringify(kept));
      else storage.removeItem(key);
    }
  } catch {
    // Storage is unavailable, so there is nothing to clean up.
  }
}
