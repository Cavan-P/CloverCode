// Injected into the sandbox (and the Canvas 2D worker) as a classic script.
// The enclosing CloverCode page owns the socket, project selection and session.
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
