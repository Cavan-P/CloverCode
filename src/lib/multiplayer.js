/**
 * The embedded preview exposes `Clover.multiplayer` to ProcessingJS, p5.js,
 * Canvas 2D workers and HTML scripts. Sign in and save the project first.
 * The enclosing page owns the socket and session. Each browser runs its own game.
 * @module lib/multiplayer
 */

/**
 * Call `Clover.multiplayer.join()` once outside the draw loop. A public room
 * holds up to 12 players in the same project. Pass a private room code to join
 * by invitation. Rejoining gives you a fresh player ID.
 * @function join
 * @param {string|Object} [options] Invite code, or an object with `mode` and optional `code`.
 * Modes are `public` (default), `private` (create) and `invite` (join by code).
 * @returns {module:lib/multiplayer~Room} A room handle that connects asynchronously.
 * @example
 * var room = Clover.multiplayer.join();
 * room.on('ready', function () { room.update({ x: 20, y: 40 }); });
 * room.on('close', function (reason) { console.log(reason); });
 */

/**
 * Call `Clover.multiplayer.create()` to host a private game. Read `room.code`
 * after ready and share it privately. Anyone with the code in the same project
 * can use `Clover.multiplayer.join(code)` until the room empties.
 * @function create
 * @returns {module:lib/multiplayer~Room} A connecting private room handle.
 */

/**
 * Updates and events carry at most 16 named numeric or boolean fields and
 * 384 bytes of JSON. Every listener returns a function that unsubscribes it.
 * @typedef {Object} Room
 * @property {boolean} connected True after ready and before close.
 * @property {?string} id Your temporary player ID.
 * @property {?string} roomId Unique room ID, separate from the invite code.
 * @property {?string} code Private invite code, or null in a public room.
 * @property {?number} capacity Maximum players, available after ready.
 * @property {?string} host Current host ID. The next player takes over on departure.
 * @property {boolean} isHost Whether this client currently hosts the room.
 * @property {?number} ping Round-trip time to the relay in milliseconds, once measured.
 * @property {boolean} interpolation Smooth remote positions. Defaults to true.
 * @property {boolean} prediction Use vx, vy and vz in units per second to predict up to 75 ms ahead. Defaults to true.
 * @property {Function} update `room.update(data)` replaces your full shared state. The latest update waits for ready.
 * @property {Function} getPlayers `room.getPlayers()` returns an ID-keyed map with smoothed positions. A new player can have no fields yet.
 * @property {Function} send `room.send(name, data)` broadcasts an event to others. Returns false while disconnected.
 * @property {Function} on `room.on(name, fn)` handles ready (room), close (reason), state, join, leave or event.
 * @property {Function} onState `fn(snapshot)` receives raw snapshot.players and snapshot.host.
 * @property {Function} onJoin `fn(id)` receives arriving players, including the initial roster.
 * @property {Function} onLeave `fn(id)` receives departing players.
 * @property {Function} onEvent `fn(name, data, senderId)` receives another player's event.
 * @property {Function} leave `room.leave()` closes this connection. Use join again to reconnect.
 */

// The body is serialized into the sandbox and the Canvas 2D worker.
function installMultiplayer() {
  function join(options = {}) {
    const { port1: port, port2 } = new MessageChannel();
    const listeners = new Map();
    const code = (typeof options === 'string' ? options : options.code)
      ?.trim()
      .toUpperCase();
    const mode =
      typeof options === 'string'
        ? 'invite'
        : options.mode || (code ? 'invite' : 'public');
    const request = { type: 'clover:join', mode, code };
    let closed = false,
      latest = null,
      local = null,
      previous = {},
      received = 0,
      duration = 0;
    const emit = (name, ...args) => {
      for (const handler of listeners.get(name) || []) {
        try {
          handler(...args);
        } catch (error) {
          console.error(error);
        }
      }
    };
    const timeout = setTimeout(
      () => close('Multiplayer is unavailable in this preview'),
      12000,
    );
    function close(reason) {
      if (closed) return;
      closed = true;
      clearTimeout(timeout);
      globalThis.removeEventListener?.('pagehide', leave);
      port.close();
      if (!listeners.has('close') && reason !== 'Left room')
        console.warn('Multiplayer: ' + reason);
      emit('close', reason);
      listeners.clear();
    }
    function fields(data) {
      if (!data || typeof data !== 'object' || Array.isArray(data))
        throw new TypeError('Expected game fields');
      const entries = Object.entries(data);
      if (
        entries.length > 16 ||
        entries.some(
          ([k, v]) =>
            !/^[a-zA-Z][a-zA-Z0-9_]{0,23}$/.test(k) ||
            Object.hasOwn(Object.prototype, k) ||
            (typeof v !== 'boolean' &&
              !(Number.isFinite(v) && Math.abs(v) <= 1e7)),
        )
      ) {
        throw new TypeError('Use up to 16 named numeric or boolean fields');
      }
      const value = Object.fromEntries(entries);
      if (JSON.stringify(value).length > 384)
        throw new RangeError('Game data exceeds 384 bytes');
      return value;
    }
    const room = {
      id: null,
      roomId: null,
      code: null,
      capacity: null,
      host: null,
      ping: null,
      interpolation: true,
      prediction: true,
      get connected() {
        return !!room.id && !closed;
      },
      get isHost() {
        return room.connected && room.host === room.id;
      },
      on(name, fn) {
        if (!listeners.has(name)) listeners.set(name, new Set());
        listeners.get(name).add(fn);
        return () => listeners.get(name).delete(fn);
      },
      onState(fn) {
        return room.on('state', fn);
      },
      onJoin(fn) {
        return room.on('join', fn);
      },
      onLeave(fn) {
        return room.on('leave', fn);
      },
      onEvent(fn) {
        return room.on('event', fn);
      },
      update(data) {
        if (closed) return false;
        local = fields(data);
        if (room.id) port.postMessage({ type: 'update', data: local });
        return true;
      },
      send(name, data = {}) {
        if (!room.connected) return false;
        if (
          typeof name !== 'string' ||
          !/^[a-zA-Z][a-zA-Z0-9_]{0,23}$/.test(name)
        )
          throw new TypeError('Invalid game event name');
        port.postMessage({ type: 'event', name, data: fields(data) });
        return true;
      },
      getPlayers() {
        const result = {};
        if (!latest || closed) return result;
        const age = performance.now() - received;
        const alpha =
          room.interpolation && duration ? Math.min(1, age / duration) : 1;
        for (const [id, player] of Object.entries(latest.players)) {
          const copy = (result[id] = { ...player });
          if (id === room.id && local) {
            result[id] = { ...local };
            continue;
          }
          for (const key of ['x', 'y', 'z']) {
            const value = player[key],
              before = previous[id]?.[key],
              speed = player['v' + key];
            if (typeof value !== 'number') continue;
            if (alpha < 1 && typeof before === 'number')
              copy[key] = before + (value - before) * alpha;
            else if (room.prediction && typeof speed === 'number') {
              copy[key] +=
                (speed *
                  Math.min(
                    75,
                    Math.max(0, age - (room.interpolation ? duration : 0)),
                  )) /
                1000;
            }
          }
        }
        return result;
      },
      leave() {
        if (!closed) port.postMessage({ type: 'leave' });
        close('Left room');
      },
    };
    port.onmessage = ({ data }) => {
      if (closed) return;
      if (data.type === 'joined') {
        clearTimeout(timeout);
        room.id = data.id;
        room.roomId = data.roomId;
        room.code = data.code;
        room.capacity = data.capacity;
        room.host = data.host;
        if (local) room.update(local);
        emit('ready', room);
      } else if (data.type === 'state') {
        const before = latest?.players || {};
        previous = room.getPlayers();
        const stamp = performance.now();
        duration = latest ? Math.min(100, stamp - received) : 0;
        received = stamp;
        latest = data;
        room.host = data.host;
        for (const id of Object.keys(before))
          if (!data.players[id]) emit('leave', id);
        for (const id of Object.keys(data.players))
          if (!before[id]) emit('join', id);
        emit('state', data);
      } else if (data.type === 'event')
        emit('event', data.name, data.data, data.from);
      else if (data.type === 'ping') room.ping = data.ms;
      else if (data.type === 'close') close(data.reason);
    };
    function leave() {
      room.leave();
    }
    globalThis.addEventListener?.('pagehide', leave, { once: true });
    if (typeof window === 'undefined') globalThis.postMessage(request, [port2]);
    else window.parent.postMessage(request, '*', [port2]);
    return room;
  }
  globalThis.Clover = globalThis.Clover || {};
  globalThis.Clover.multiplayer = {
    join,
    create: () => join({ mode: 'private' }),
  };
}
export default `(${installMultiplayer.toString()})();`;
