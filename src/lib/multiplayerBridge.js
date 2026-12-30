/**
 * Trusted page bridge for the preview multiplayer API.
 * @module lib/multiplayerBridge
 */
const endpoint =
  import.meta.env.VITE_MULTIPLAYER_URL ||
  'wss://spektor.taild05e52.ts.net:8443/preview-rooms/ws';

/**
 * Listen for a join request from this preview. Only the enclosing page
 * selects the project, authenticates and opens a relay socket.
 * @param {HTMLIFrameElement} frame Sandboxed project preview.
 * @param {string} [project] Saved project ID. Unsaved previews receive a close reason.
 * @returns {Function} Disconnect and remove listeners on reload or unmount.
 */
export function bindMultiplayer(frame, project) {
  let disconnect;
  function request(event) {
    if (
      event.source !== frame.contentWindow ||
      event.data?.type !== 'clover:join'
    )
      return;
    const port = event.ports[0];
    if (!port) return;
    function refuse(reason) {
      port.postMessage({ type: 'close', reason });
      port.close();
    }
    if (!project)
      return refuse('Save your program before joining a multiplayer room');
    if (disconnect) return refuse('Already connected');
    const { mode, code } = event.data;
    if (
      !['public', 'private', 'invite'].includes(mode) ||
      (mode === 'invite' &&
        (typeof code !== 'string' || !/^[0-9A-F]{16}$/.test(code)))
    )
      return refuse('Invalid room code');
    let ws,
      closed = false,
      joined = false,
      pending,
      lastPing = 0,
      subscription;
    const deadline = setTimeout(() => stop('Room timed out'), 10000);
    const flush = setInterval(() => {
      if (
        !joined ||
        ws.readyState !== WebSocket.OPEN ||
        ws.bufferedAmount > 8192
      )
        return;
      if (pending) {
        ws.send(pending);
        pending = null;
      }
      if (performance.now() - lastPing > 4000 || !lastPing) {
        lastPing = performance.now();
        ws.send('{"type":"ping"}');
      }
    }, 1000 / 30);
    function stop(reason = 'Left room') {
      if (closed) return;
      closed = true;
      clearTimeout(deadline);
      clearInterval(flush);
      subscription?.unsubscribe();
      ws?.close();
      disconnect = null;
      refuse(reason);
    }
    disconnect = stop;
    port.onmessage = ({ data }) => {
      if (closed) return;
      if (data?.type === 'leave') return stop();
      if (!joined || ws.readyState !== WebSocket.OPEN) return;
      if (data?.type !== 'event' && data?.type !== 'update') return;
      try {
        const message = JSON.stringify({
          type: data.type,
          name: data.name,
          data: data.data,
        });
        if (message.length > 768) return stop('Game data too large');
        if (data.type === 'update') pending = message;
        else if (ws.bufferedAmount > 8192) stop('Connection too slow');
        else ws.send(message);
      } catch {
        stop('Invalid game data');
      }
    };
    async function connect() {
      const url = new URL(endpoint);
      if (
        url.protocol !== 'wss:' &&
        !(
          url.protocol === 'ws:' &&
          ['localhost', '127.0.0.1'].includes(url.hostname)
        )
      )
        return stop('Secure relay required');
      const { supabase } = await import('./supabase');
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (closed) return;
      if (!session?.access_token || session.user.is_anonymous)
        return stop('Sign in to play multiplayer');
      subscription = supabase.auth.onAuthStateChange((_, next) => {
        if (next?.user.id !== session.user.id) stop('Signed out');
      }).data.subscription;
      ws = new WebSocket(url, [
        'clover.preview.v1',
        'jwt.' + session.access_token,
      ]);
      ws.onopen = () => {
        if (closed) return;
        if (ws.protocol !== 'clover.preview.v1')
          return stop('Unsupported multiplayer protocol');
        ws.send(
          JSON.stringify({
            type: 'join',
            project,
            mode,
            code: mode === 'invite' ? code : undefined,
          }),
        );
      };
      ws.onmessage = ({ data }) => {
        if (closed) return;
        let packet;
        try {
          packet = JSON.parse(data);
        } catch {
          return stop('Invalid response');
        }
        if (packet.type === 'joined') {
          clearTimeout(deadline);
          joined = true;
        }
        if (packet.type === 'pong')
          port.postMessage({
            type: 'ping',
            ms: Math.round(performance.now() - lastPing),
          });
        else port.postMessage(packet);
      };
      ws.onclose = (e) => stop(e.reason || 'Connection lost');
    }
    connect().catch(() => stop('Could not join multiplayer'));
  }
  const leave = () => disconnect?.();
  window.addEventListener('message', request);
  window.addEventListener('pagehide', leave);
  return () => {
    window.removeEventListener('message', request);
    window.removeEventListener('pagehide', leave);
    leave();
  };
}
