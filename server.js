// FPV Site Strike: serves the game and passes messages between players in the same room.
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const PORT = process.env.PORT || 3000, MAX_PLAYERS = 8, MAPS = ['site', 'moon', 'disco', 'lab', 'arena', 'race1', 'race2', 'race3'];
const page = path.join(__dirname, 'index.html');

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url !== '/' && url !== '/index.html') { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
  fs.createReadStream(page).pipe(res);
});

const rooms = new Map();
let nextId = 1;
const send = (ws, msg) => { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); };
const all = (room, msg, skip) => { const text = JSON.stringify(msg); for (const p of room.players) if (p !== skip && p.ws.readyState === 1) p.ws.send(text); };
const info = p => ({ id: p.id, name: p.name, color: p.color });
// the host picks maps; "sim" moves the enemies, and moves to someone else if the host's tab is hidden
function roles(room) {
  if (!room.players.has(room.host)) room.host = room.players.values().next().value;
  room.sim = !room.host.away ? room.host : [...room.players].find(p => !p.away) || room.host;
  all(room, { t: 'roles', host: room.host.id, sim: room.sim.id });
}

const wss = new WebSocketServer({ server, maxPayload: 16 * 1024 });
wss.on('connection', ws => {
  let me = null, room = null, count = 0, since = Date.now();
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.on('message', data => {
    const now = Date.now();
    if (now - since > 1000) { since = now; count = 0; }
    if (++count > 90) return;
    let m;
    try { m = JSON.parse(data); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (!me) {
      if (m.t !== 'join') return;
      const key = String(m.room || '').trim().toLowerCase().slice(0, 20);
      if (!key) return;
      room = rooms.get(key);
      if (!room) { room = { players: new Set(), host: null, sim: null, round: null, log: [] }; rooms.set(key, room); }
      if (room.players.size >= MAX_PLAYERS) { send(ws, { t: 'full' }); return ws.close(); }
      me = { ws, id: nextId++, away: false, name: String(m.name || 'Player').slice(0, 16), color: /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : '#e8701a' };
      room.players.add(me);
      send(ws, { t: 'welcome', id: me.id, players: [...room.players].filter(p => p !== me).map(info),
        round: room.round && { map: room.round.map, seed: room.round.seed, elapsed: (now - room.round.at) / 1000 }, log: room.log });
      all(room, { t: 'join', player: info(me) }, me);
      return roles(room);
    }
    if (m.t === 'start') {
      if (me !== room.host || !MAPS.includes(m.map)) return;
      room.round = { map: m.map, seed: m.seed >>> 0, at: now }; room.log = [];
      return all(room, { t: 'start', map: m.map, seed: room.round.seed, elapsed: 0 });
    }
    if (m.t === 'away') { me.away = !!m.v; return roles(room); }
    if (!['s', 'en', 'boom', 'finish', 'out'].includes(m.t)) return;
    if (m.t === 'en' && me !== room.sim) return;
    m.id = me.id;
    if (m.t !== 's' && m.t !== 'en' && room.log.length < 500) room.log.push(m);
    all(room, m, me);
  });
  ws.on('close', () => {
    if (!me) return;
    room.players.delete(me);
    if (!room.players.size) { for (const [k, r] of rooms) if (r === room) rooms.delete(k); return; }
    all(room, { t: 'leave', id: me.id });
    roles(room);
  });
});

// drop players whose connection has silently died
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 30000);

server.listen(PORT, () => console.log('FPV Site Strike running on port ' + PORT));
