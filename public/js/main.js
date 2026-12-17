import { GameEngine } from './engine.js';
import { UIManager } from './ui.js';
import { audio } from './audio.js';

// ============================================================================
// INPUT MANAGER (P1 Keyboard+Mouse, P2 Keyboard, Auto-Detected Gamepads)
// ============================================================================
class InputManager {
  constructor(canvas, engine) {
    this.canvas = canvas;
    this.engine = engine;
    this.keys = new Set();

    this.mouse = {
      clientX: 0,
      clientY: 0,
      left: false,
      right: false,
      active: false,
      lastMoveTime: 0,
    };

    this.onPauseToggle = null;
    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (this.onPauseToggle) this.onPauseToggle();
        return;
      }

      // Prevent scrolling on game keys when playing
      if (
        ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) &&
        this.engine.state === 'playing'
      ) {
        e.preventDefault();
      }

      this.keys.add(e.code);

      // If P1 uses keyboard aim keys, yield mouse aim until mouse moves again
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].includes(e.code)) {
        if (performance.now() - this.mouse.lastMoveTime > 250) {
          this.mouse.active = false;
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.left = false;
      this.mouse.right = false;
    });

    this.canvas.addEventListener('mousemove', (e) => {
      this.mouse.clientX = e.clientX;
      this.mouse.clientY = e.clientY;
      this.mouse.active = true;
      this.mouse.lastMoveTime = performance.now();
    });

    this.canvas.addEventListener('mousedown', (e) => {
      audio.init();
      this.mouse.clientX = e.clientX;
      this.mouse.clientY = e.clientY;
      this.mouse.active = true;
      this.mouse.lastMoveTime = performance.now();
      if (e.button === 0) this.mouse.left = true;
      if (e.button === 2) this.mouse.right = true;
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouse.left = false;
      if (e.button === 2) this.mouse.right = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });
  }

  _readGamepad(gp) {
    if (!gp) return null;
    const deadzone = 0.24;
    const axX = Math.abs(gp.axes[0] || 0) > deadzone ? gp.axes[0] : 0;
    const axY = Math.abs(gp.axes[1] || 0) > deadzone ? gp.axes[1] : 0;

    const btn = (idx) => Boolean(gp.buttons[idx] && gp.buttons[idx].pressed);

    const dpadLeft = btn(14);
    const dpadRight = btn(15);
    const dpadUp = btn(12);
    const dpadDown = btn(13);

    return {
      left: axX < -deadzone || dpadLeft,
      right: axX > deadzone || dpadRight,
      up: axY < -deadzone || dpadUp,
      down: axY > deadzone || dpadDown,
      jump: btn(0) || btn(12), // A / Cross or D-Pad Up
      shoot: btn(2) || btn(7), // X / Square or RT
      dash: btn(1) || btn(4),  // B / Circle or LB
      overdrive: btn(3) || btn(5), // Y / Triangle or RB
    };
  }

  _mergeInputs(a, b) {
    if (!b) return a;
    return {
      ...a,
      left: a.left || b.left,
      right: a.right || b.right,
      up: a.up || b.up,
      down: a.down || b.down,
      jump: a.jump || b.jump,
      shoot: a.shoot || b.shoot,
      dash: a.dash || b.dash,
      overdrive: a.overdrive || b.overdrive,
    };
  }

  getInputs() {
    const k = this.keys;

    const singleLocalHuman = this.engine.mode !== 'local';

    // P1 Keyboard + Mouse (also accepts Arrow Keys in Solo+AI and Online modes)
    let p1 = {
      left: k.has('KeyA') || (singleLocalHuman && k.has('ArrowLeft')),
      right: k.has('KeyD') || (singleLocalHuman && k.has('ArrowRight')),
      up: k.has('KeyW') || (singleLocalHuman && k.has('ArrowUp')),
      down: k.has('KeyS') || (singleLocalHuman && k.has('ArrowDown')),
      jump: k.has('Space') || k.has('KeyW') || (singleLocalHuman && (k.has('ArrowUp') || k.has('Enter'))),
      shoot: k.has('KeyF') || this.mouse.left || (singleLocalHuman && (k.has('KeyK') || k.has('Slash'))),
      dash: k.has('KeyG') || k.has('ShiftLeft') || (singleLocalHuman && (k.has('ShiftRight') || k.has('KeyL'))),
      overdrive: k.has('KeyQ') || this.mouse.right || (singleLocalHuman && k.has('Semicolon')),
      mouseAimActive: this.mouse.active && (this.mouse.left || performance.now() - this.mouse.lastMoveTime < 2500),
    };

    if (p1.mouseAimActive) {
      const world = this.engine.screenToWorld(this.mouse.clientX, this.mouse.clientY);
      p1.aimX = world.x;
      p1.aimY = world.y;
    }

    // P2 Keyboard
    let p2 = {
      left: k.has('ArrowLeft'),
      right: k.has('ArrowRight'),
      up: k.has('ArrowUp'),
      down: k.has('ArrowDown'),
      jump: k.has('ArrowUp') || k.has('Enter'),
      shoot: k.has('KeyK') || k.has('Slash'),
      dash: k.has('KeyL') || k.has('Period'),
      overdrive: k.has('Semicolon') || k.has('Quote'),
    };

    // Gamepad API auto-mapping
    const gamepads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
    if (gamepads.length >= 2) {
      p1 = this._mergeInputs(p1, this._readGamepad(gamepads[0]));
      p2 = this._mergeInputs(p2, this._readGamepad(gamepads[1]));
    } else if (gamepads.length === 1) {
      const gp0 = this._readGamepad(gamepads[0]);
      if (this.engine.mode === 'local') {
        // Effortless Keyboard (P1) + Single Gamepad (P2) local co-op
        p2 = this._mergeInputs(p2, gp0);
      } else {
        p1 = this._mergeInputs(p1, gp0);
      }
    }

    return { p1, p2 };
  }
}

// ============================================================================
// WEBSOCKET ONLINE CO-OP CLIENT
// ============================================================================
class NetworkClient {
  constructor(engine) {
    this.engine = engine;
    this.ws = null;
    this.peer = null;
    this.conn = null;
    this.roomCode = null;
    this.playerId = 1;
    this.ui = null;
    this.useP2P = !['localhost', '127.0.0.1'].includes(location.hostname) && typeof window.Peer === 'function';
  }

  attachUI(ui) {
    this.ui = ui;
  }

  _handleSyncPayload(p) {
    if (!p) return;
    if (p.kind === 'start_level' && this.playerId === 2) {
      this.ui?.hideAllScreens();
      this.ui?.setHudVisible(true);
      this.engine.startLevel(p.levelId);
    } else if (p.kind === 'state' && this.playerId === 2) {
      this.engine.applySyncState(p.state);
    } else if (p.kind === 'input' && this.playerId === 1) {
      this.engine.setRemoteInput(p.input);
    }
  }

  _handlePeerDisconnect() {
    this.ui?.setRoomStatus('Wingman disconnected from tactical link.', true);
    if (this.engine.state === 'playing' || this.engine.state === 'paused') {
      this.engine.stop();
      this.ui?.setHudVisible(false);
      this.ui?.showScreen('menu-screen');
    }
  }

  _genCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  _cleanupPeer() {
    try { this.conn?.close(); } catch {}
    try { this.peer?.destroy(); } catch {}
    this.conn = null;
    this.peer = null;
  }

  _createRoomP2P() {
    this._cleanupPeer();
    const code = this._genCode();
    const peerId = `cntra-vanguard-${code}`;
    this.ui?.setRoomStatus('Establishing WebRTC tactical link...');

    this.peer = new window.Peer(peerId);
    this.peer.on('open', () => {
      this.roomCode = code;
      this.playerId = 1;
      this.engine.localPlayerId = 1;
      this.ui?.setRoomStatus(`ROOM ${code} CREATED (P2P) — Share code with Wingman. Waiting for P2...`);
    });

    this.peer.on('connection', (conn) => {
      this.conn = conn;
      conn.on('open', () => {
        this.ui?.setRoomStatus(`P2 LINKED IN ROOM ${this.roomCode}! Opening Holo-Map...`);
        setTimeout(() => {
          this.ui?._updateModeBadge();
          this.ui?.showScreen('campaign-screen');
        }, 500);
      });
      conn.on('data', (msg) => {
        if (msg?.type === 'sync') this._handleSyncPayload(msg.payload);
      });
      conn.on('close', () => this._handlePeerDisconnect());
    });

    this.peer.on('error', (err) => {
      this.ui?.setRoomStatus(`P2P link error: ${err?.type || err?.message || 'retry'}`, true);
    });
  }

  _joinRoomP2P(rawCode) {
    const code = String(rawCode || '').trim().toUpperCase();
    if (!code) {
      this.ui?.setRoomStatus('Enter a 4-character Room Code.', true);
      return;
    }
    this._cleanupPeer();
    this.ui?.setRoomStatus(`Connecting to ROOM ${code} via WebRTC...`);

    this.peer = new window.Peer();
    this.peer.on('open', () => {
      const conn = this.peer.connect(`cntra-vanguard-${code}`, { reliable: true });
      this.conn = conn;
      conn.on('open', () => {
        this.roomCode = code;
        this.playerId = 2;
        this.engine.localPlayerId = 2;
        this.ui?.setRoomStatus(`CONNECTED TO ROOM ${code} AS P2! Waiting for Host to deploy...`);
      });
      conn.on('data', (msg) => {
        if (msg?.type === 'sync') this._handleSyncPayload(msg.payload);
      });
      conn.on('close', () => this._handlePeerDisconnect());
      conn.on('error', () => {
        this.ui?.setRoomStatus(`Could not reach ROOM ${code}.`, true);
      });
    });

    this.peer.on('error', (err) => {
      this.ui?.setRoomStatus(`Room ${code} not found or unreachable (${err?.type || 'error'}).`, true);
    });
  }

  _ensureSocket(onOpen) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      onOpen();
      return;
    }

    if (this.ws && this.ws.readyState === WebSocket.CONNECTING) {
      this.ws.addEventListener('open', onOpen, { once: true });
      return;
    }

    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    this.ws = new WebSocket(`${proto}//${location.host}`);

    this.ws.addEventListener('open', onOpen);

    this.ws.addEventListener('message', (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }

      if (msg.type === 'room_created') {
        this.roomCode = msg.code;
        this.playerId = msg.playerId || 1;
        this.engine.localPlayerId = this.playerId;
        this.ui?.setRoomStatus(`ROOM ${msg.code} CREATED — Share code with Wingman. Waiting for P2...`);
      } else if (msg.type === 'room_ready') {
        this.roomCode = msg.code;
        this.playerId = msg.playerId || this.playerId;
        this.engine.localPlayerId = this.playerId;
        if (this.playerId === 1) {
          this.ui?.setRoomStatus(`P2 LINKED IN ROOM ${msg.code}! Opening Holo-Map...`);
          setTimeout(() => {
            this.ui?._updateModeBadge();
            this.ui?.showScreen('campaign-screen');
          }, 500);
        } else {
          this.ui?.setRoomStatus(`CONNECTED TO ROOM ${msg.code} AS P2! Waiting for Host to deploy...`);
        }
      } else if (msg.type === 'room_error') {
        this.ui?.setRoomStatus(msg.message || 'Room error.', true);
      } else if (msg.type === 'peer_left') {
        this._handlePeerDisconnect();
      } else if (msg.type === 'sync' && msg.payload) {
        this._handleSyncPayload(msg.payload);
      }
    });

    this.ws.addEventListener('close', () => {
      if (this.engine.mode === 'online' && this.roomCode) {
        this.ui?.setRoomStatus('Disconnected from relay server.', true);
      }
    });
  }

  _send(obj) {
    if (this.useP2P) {
      if (this.conn && this.conn.open) {
        this.conn.send(obj);
      }
      return;
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(obj));
    }
  }

  createRoom() {
    if (this.useP2P) {
      this._createRoomP2P();
      return;
    }
    this._ensureSocket(() => {
      this._send({ type: 'create_room' });
    });
  }

  joinRoom(code) {
    if (this.useP2P) {
      this._joinRoomP2P(code);
      return;
    }
    this._ensureSocket(() => {
      this._send({ type: 'join_room', code });
    });
  }

  sendStartLevel(levelId) {
    this._send({ type: 'sync', payload: { kind: 'start_level', levelId } });
  }

  sendState(state) {
    this._send({ type: 'sync', payload: { kind: 'state', state } });
  }

  sendInput(input) {
    this._send({ type: 'sync', payload: { kind: 'input', input } });
  }
}

// ============================================================================
// BOOTSTRAP
// ============================================================================
const canvas = document.getElementById('game-canvas');
let ui = null;

const engine = new GameEngine(canvas, {
  onHudUpdate: (data) => ui?.updateHud(data),
  onLevelClear: (stats) => ui?.onLevelClear(stats),
  onVictory: (stats) => ui?.onVictory(stats),
  onGameOver: (stats) => ui?.onGameOver(stats),
});

const network = new NetworkClient(engine);
ui = new UIManager(engine, network);
network.attachUI(ui);

const inputManager = new InputManager(canvas, engine);
inputManager.onPauseToggle = () => {
  if (engine.state === 'playing' || engine.state === 'paused') {
    ui.togglePause();
  }
};

engine.setInputProvider(() => inputManager.getInputs());

// Online sync loop (~25 Hz)
setInterval(() => {
  if (engine.mode !== 'online' || engine.state !== 'playing') return;
  if (engine.localPlayerId === 1) {
    network.sendState(engine.getSyncState());
  } else {
    const { p1 } = inputManager.getInputs();
    network.sendInput(p1);
  }
}, 40);
