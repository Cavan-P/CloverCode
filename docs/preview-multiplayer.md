# Multiplayer in Preview

Sign in, save a JavaScript or HTML project, then call `Clover.multiplayer.join()` once in the editor preview. The game still runs in each player's browser. The relay routes state and events between players who select the same project. There is no server code to upload.

Try [the Processing.js example](../examples/multiplayer.pjs) in a saved sketch. Open the same project in a second signed-in browser and move both pointers. Your dot is green and other players are blue. A spin-off has its own project ID and rooms. The embedded preview supports Processing.js, p5.js, Canvas 2D workers and HTML. Standalone exports and the detached preview window lack the signed-in page bridge.

## Rooms

```js
var room = Clover.multiplayer.join();
room.on('ready', function () {
  console.log(room.id, room.isHost);
});
room.on('close', function (reason) {
  console.log(reason);
});
```

For a private game use `Clover.multiplayer.create()` instead. Show `room.code` inside your game after ready. The other player joins using `Clover.multiplayer.join(code)` in the same project. A code expires when everyone leaves. Keep it out of published source. One preview can have one active connection. Call `room.leave()` before joining another room.

Public matchmaking fills a room of up to 12 players before opening the next. The first player is the host. When they leave the next connected player becomes host. Check `room.isHost` when deciding who controls shared objects. The relay does not transfer your local game variables, so share enough state for another player to take over.

## Send and draw

- Call `room.update({ x: 30, y: 42, vx: 50, vy: 0, jumping: false })` each frame. Send the full state you want to share. New updates replace previous ones. The page sends up to 30 per second. The relay publishes changed snapshots at 20 Hz, plus joins and departures.
- `room.getPlayers()` returns an object keyed by temporary player ID. Check for missing coordinates until the first update. The local player uses your latest input. Remote x, y and z are smoothed. Optional vx, vy and vz are units per second for up to 75 ms of prediction. Set `room.interpolation` or `room.prediction` to false to disable either. `room.ping` is the estimated round trip to the relay in milliseconds once available.
- `room.onState(function (snapshot) {})` receives raw `snapshot.players` and `snapshot.host`. `room.onJoin(fn)` and `room.onLeave(fn)` receive the player ID. The initial snapshot reports everyone, including you. Each listener registration returns a function that removes it.
- Use `room.send('jump', { power: 3 })` after ready for occasional events. Other players receive `room.onEvent(function (name, data, senderId) {})`. Keep events below eight per second. Events are independent of buffered updates, so include any coordinates needed to handle the event.
- Both payloads accept up to 16 named booleans or finite numbers between −10,000,000 and 10,000,000, with a 384-byte JSON limit. Names start with an ASCII letter and may contain letters, digits and underscores up to 24 characters. Avoid Object prototype field names. Strings and nested objects are unsupported.
- Rejoining creates a new ID. Rooms are temporary. Treat peer data as untrusted, keep personal information out of payloads and use the competitive Arcade service for verified scores.

The parent page selects the project and relay, handles sign-in and keeps tokens outside the sandbox. The default relay is configured in `src/lib/multiplayerBridge.js`. For a different deployment set `VITE_MULTIPLAYER_URL` to a trusted CloverCode relay with the same authentication policy. Only a trusted operator should configure this URL because it receives the signed-in session token.
