const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer, WebSocket } = require('ws');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  const safePath = path.normalize(urlPath === '/' ? '/index.html' : urlPath).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Internal Server Error');
      }
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
});

// 2-Player Online Co-op Room Relay
const wss = new WebSocketServer({ server });
const rooms = new Map(); // code -> { p1: WebSocket | null, p2: WebSocket | null }
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode() {
  let code = '';
  do {
    code = '';
    for (let i = 0; i < 4; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
  } while (rooms.has(code));
  return code;
}

function sendJson(ws, data) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
}

function leaveRoom(ws) {
  const code = ws.roomCode;
  if (!code) return;

  const room = rooms.get(code);
  ws.roomCode = null;
  ws.playerId = null;
  if (!room) return;

  let peer = null;
  if (room.p1 === ws) {
    room.p1 = null;
    peer = room.p2;
  } else if (room.p2 === ws) {
    room.p2 = null;
    peer = room.p1;
  }

  if (peer) {
    sendJson(peer, { type: 'peer_left' });
  }

  if (!room.p1 && !room.p2) {
    rooms.delete(code);
  }
}

wss.on('connection', (ws) => {
  ws.roomCode = null;
  ws.playerId = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (!msg || typeof msg.type !== 'string') return;

    switch (msg.type) {
      case 'create_room': {
        leaveRoom(ws);
        const code = generateRoomCode();
        rooms.set(code, { p1: ws, p2: null });
        ws.roomCode = code;
        ws.playerId = 1;
        sendJson(ws, { type: 'room_created', code, playerId: 1 });
        break;
      }

      case 'join_room': {
        const code = String(msg.code || '').trim().toUpperCase();
        if (!code) {
          sendJson(ws, { type: 'room_error', message: 'Enter a valid 4-character room code.' });
          return;
        }
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'room_error', message: `Room "${code}" not found.` });
          return;
        }
        if (room.p1 === ws || room.p2 === ws) {
          sendJson(ws, { type: 'room_error', message: 'You are already in this room.' });
          return;
        }
        if (room.p1 && room.p2) {
          sendJson(ws, { type: 'room_error', message: `Room "${code}" is already full.` });
          return;
        }

        leaveRoom(ws);
        ws.roomCode = code;
        if (!room.p1) {
          room.p1 = ws;
          ws.playerId = 1;
        } else {
          room.p2 = ws;
          ws.playerId = 2;
        }

        if (room.p1 && room.p2) {
          sendJson(room.p1, { type: 'room_ready', code, playerId: 1 });
          sendJson(room.p2, { type: 'room_ready', code, playerId: 2 });
        }
        break;
      }

      case 'sync': {
        const code = ws.roomCode;
        if (!code) return;
        const room = rooms.get(code);
        if (!room) return;
        const peer = room.p1 === ws ? room.p2 : room.p1;
        if (peer) {
          sendJson(peer, { type: 'sync', payload: msg.payload });
        }
        break;
      }

      default:
        break;
    }
  });

  ws.on('close', () => {
    leaveRoom(ws);
  });

  ws.on('error', () => {
    leaveRoom(ws);
  });
});

server.listen(PORT, () => {
  console.log(`Contra: Vanguard server running at http://localhost:${PORT}`);
});
