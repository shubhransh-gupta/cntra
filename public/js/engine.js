import { LEVELS, WEAPONS } from './levels.js';
import {
  Player,
  Enemy,
  Boss,
  Projectile,
  Pickup,
  Particle,
  FloatingText,
  spawnExplosion,
} from './entities.js';
import { audio } from './audio.js';

export const VIRTUAL_WIDTH = 1280;
export const VIRTUAL_HEIGHT = 720;

const DIFFICULTY_PRESETS = {
  recruit: { playerHpMult: 1.4, enemyDmgMult: 0.7, enemyFireMult: 0.85 },
  vanguard: { playerHpMult: 1.0, enemyDmgMult: 1.0, enemyFireMult: 1.0 },
  legend: { playerHpMult: 0.8, enemyDmgMult: 1.35, enemyFireMult: 1.3 },
};

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function circleRectHit(cx, cy, r, rx, ry, rw, rh) {
  const closestX = clamp(cx, rx, rx + rw);
  const closestY = clamp(cy, ry, ry + rh);
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= r * r;
}

function makePatternCanvas(w, h, drawFn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  drawFn(g, w, h);
  return c;
}

export class GameEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = callbacks;

    this.mode = 'local'; // 'local' | 'online' | 'solo_ai'
    this.difficulty = 'vanguard';
    this.autoAim = true;
    this.localPlayerId = 1;

    this.state = 'idle'; // 'idle' | 'playing' | 'paused' | 'clear' | 'victory' | 'gameover'
    this.levelIndex = 0;
    this.level = null;

    this.players = [];
    this.enemies = [];
    this.boss = null;
    this.projectiles = [];
    this.pickups = [];
    this.particles = [];
    this.floatingTexts = [];

    this.camera = { x: 0, y: 0 };
    this.bossArenaLocked = false;
    this.bossWarningTimer = 0;

    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.hitStopTimer = 0;

    this.elapsedTime = 0;
    this.score = 0;
    this.kills = 0;
    this.maxCombo = 0;

    this.rafId = null;
    this.lastFrameTime = 0;
    this.hudAccumulator = 0;

    this.inputProvider = null;
    this.remoteP2Input = {};

    this._stars = this._generateStars(85);
    this._snowFlakes = this._generateSnow(70);
    this._textures = this._buildTextures();
    this._setupCanvasResize();
  }

  _generateStars(count) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * VIRTUAL_WIDTH,
        y: Math.random() * (VIRTUAL_HEIGHT * 0.58),
        r: 0.8 + Math.random() * 1.6,
        twinkle: Math.random() * Math.PI * 2,
      });
    }
    return stars;
  }

  _generateSnow(count) {
    const flakes = [];
    for (let i = 0; i < count; i++) {
      flakes.push({
        x: Math.random() * VIRTUAL_WIDTH,
        y: Math.random() * VIRTUAL_HEIGHT,
        r: 1.5 + Math.random() * 2.5,
        vy: 45 + Math.random() * 75,
        vx: -25 - Math.random() * 35,
      });
    }
    return flakes;
  }

  _buildTextures() {
    const patterns = {};

    // 1. Mossy Jungle Rock
    const jungleCanvas = makePatternCanvas(64, 64, (g, w, h) => {
      g.fillStyle = '#241c17';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 42; i++) {
        const rx = (i * 19) % w;
        const ry = (i * 29) % h;
        g.fillStyle = i % 2 === 0 ? '#322820' : '#19130f';
        g.fillRect(rx, ry, 10 + (i % 6), 7 + (i % 5));
      }
      g.strokeStyle = '#120d0a';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(0, 22);
      g.lineTo(28, 28);
      g.lineTo(64, 20);
      g.moveTo(18, 0);
      g.lineTo(24, 64);
      g.stroke();
    });
    patterns.jungleRock = this.ctx.createPattern(jungleCanvas, 'repeat');

    // 2. Riveted Bunker Steel
    const steelCanvas = makePatternCanvas(64, 64, (g, w, h) => {
      g.fillStyle = '#262f3b';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#313c4b';
      g.fillRect(2, 2, w - 4, h - 4);
      g.strokeStyle = '#161c24';
      g.lineWidth = 2;
      g.strokeRect(1, 1, w - 2, h - 2);
      g.beginPath();
      g.moveTo(0, 32);
      g.lineTo(w, 32);
      g.stroke();
      // Rivets
      g.fillStyle = '#64748b';
      for (const [rx, ry] of [
        [7, 7],
        [w - 7, 7],
        [7, 25],
        [w - 7, 25],
        [7, 39],
        [w - 7, 39],
        [7, h - 7],
        [w - 7, h - 7],
      ]) {
        g.beginPath();
        g.arc(rx, ry, 2, 0, Math.PI * 2);
        g.fill();
      }
    });
    patterns.bunkerSteel = this.ctx.createPattern(steelCanvas, 'repeat');

    // 3. Suspension Bridge Planks
    const bridgeCanvas = makePatternCanvas(32, 20, (g, w, h) => {
      g.fillStyle = '#5c3a21';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#744a2a';
      g.fillRect(1, 2, w - 3, h - 5);
      g.fillStyle = '#3b2313';
      g.fillRect(w - 2, 0, 2, h);
      g.fillStyle = '#94a3b8';
      g.fillRect(4, 5, 2, 2);
      g.fillRect(4, h - 7, 2, 2);
    });
    patterns.bridgePlank = this.ctx.createPattern(bridgeCanvas, 'repeat');

    // 4. Snow & Glacial Ice
    const snowCanvas = makePatternCanvas(64, 64, (g, w, h) => {
      g.fillStyle = '#1e3a52';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2b4d6b';
      for (let i = 0; i < 24; i++) {
        g.fillRect((i * 23) % w, (i * 17) % h, 14, 8);
      }
      g.strokeStyle = '#7dd3fc';
      g.globalAlpha = 0.25;
      g.beginPath();
      g.moveTo(0, 18);
      g.lineTo(30, 34);
      g.lineTo(64, 24);
      g.stroke();
      g.globalAlpha = 1;
    });
    patterns.snowIce = this.ctx.createPattern(snowCanvas, 'repeat');

    // 5. Alien Bio-Stone
    const bioCanvas = makePatternCanvas(64, 64, (g, w, h) => {
      g.fillStyle = '#1e1024';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2f1636';
      for (let i = 0; i < 16; i++) {
        g.beginPath();
        g.arc((i * 17 + 8) % w, (i * 29 + 6) % h, 6 + (i % 4), 0, Math.PI * 2);
        g.fill();
      }
      g.strokeStyle = '#9f1239';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(0, 12);
      g.quadraticCurveTo(32, 28, 64, 14);
      g.moveTo(0, 48);
      g.quadraticCurveTo(28, 36, 64, 52);
      g.stroke();
    });
    patterns.alienBio = this.ctx.createPattern(bioCanvas, 'repeat');

    return patterns;
  }

  _setupCanvasResize() {
    this.canvas.width = VIRTUAL_WIDTH;
    this.canvas.height = VIRTUAL_HEIGHT;
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    const vx = ((clientX - rect.left) / rect.width) * VIRTUAL_WIDTH;
    const vy = ((clientY - rect.top) / rect.height) * VIRTUAL_HEIGHT;
    return {
      x: vx + this.camera.x,
      y: vy + this.camera.y,
    };
  }

  setMode(mode) {
    this.mode = mode;
    if (mode !== 'online') {
      this.localPlayerId = 1;
    }
  }

  setDifficulty(diff) {
    if (DIFFICULTY_PRESETS[diff]) {
      this.difficulty = diff;
    }
  }

  setAutoAim(enabled) {
    this.autoAim = Boolean(enabled);
  }

  setInputProvider(fn) {
    this.inputProvider = fn;
  }

  setRemoteInput(input) {
    this.remoteP2Input = input || {};
  }

  startLevel(levelId) {
    const idx = clamp((levelId || 1) - 1, 0, LEVELS.length - 1);
    this.levelIndex = idx;
    const template = LEVELS[idx];

    this.level = {
      ...template,
      platforms: (template.platforms || []).map((p) => ({
        ...p,
        originX: p.x,
        originY: p.y,
        phase: Math.random() * Math.PI * 2,
      })),
    };

    const preset = DIFFICULTY_PRESETS[this.difficulty] || DIFFICULTY_PRESETS.vanguard;

    const p1 = new Player(1, 120, (this.level.groundY || 560) - 80, false);
    const p2IsAI = this.mode === 'solo_ai';
    const p2 = new Player(2, 180, (this.level.groundY || 560) - 80, p2IsAI);

    for (const p of [p1, p2]) {
      p.maxHp = Math.round(100 * preset.playerHpMult);
      p.hp = p.maxHp;
    }

    this.players = [p1, p2];

    this.enemies = (this.level.spawns || []).map((sp) => {
      const e = new Enemy({
        x: sp.x,
        y: sp.y,
        type: sp.type,
        patrol: sp.patrol || 140,
      });
      e.damage = Math.round(e.damage * preset.enemyDmgMult);
      e._fireMult = preset.enemyFireMult;
      return e;
    });

    this.boss = this.level.boss ? new Boss(this.level.boss) : null;
    if (this.boss) {
      this.boss._dmgMult = preset.enemyDmgMult;
      this.boss._fireMult = preset.enemyFireMult;
    }

    this.projectiles = [];
    this.pickups = (this.level.pickups || []).map(
      (pk) => new Pickup({ x: pk.x, y: pk.y, kind: pk.kind, weapon: pk.weapon })
    );
    this.particles = [];
    this.floatingTexts = [];

    this.camera = { x: 0, y: 0 };
    this.bossArenaLocked = false;
    this.bossWarningTimer = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.hitStopTimer = 0;

    this.elapsedTime = 0;
    this.score = 0;
    this.kills = 0;
    this.maxCombo = 0;
    this.state = 'playing';

    audio.init();
    audio.startMusic(132 + idx * 3);

    this._emitHudUpdate();
    this._startLoop();
  }

  pause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      if (this.callbacks.onPauseChange) this.callbacks.onPauseChange(true);
    }
  }

  resume() {
    if (this.state === 'paused') {
      this.state = 'playing';
      this.lastFrameTime = performance.now();
      if (this.callbacks.onPauseChange) this.callbacks.onPauseChange(false);
    }
  }

  stop() {
    this.state = 'idle';
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    audio.stopMusic();
  }

  addShake(intensity = 8, duration = 0.22) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  addHitStop(duration = 0.05) {
    this.hitStopTimer = Math.max(this.hitStopTimer, duration);
  }

  _startLoop() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.lastFrameTime = performance.now();
    const tick = (now) => {
      this.rafId = requestAnimationFrame(tick);
      const rawDt = (now - this.lastFrameTime) / 1000;
      this.lastFrameTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      if (this.state === 'playing') {
        this._update(dt);
      }
      this._render();
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _update(dt) {
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      return;
    }

    if (this.mode === 'online' && this.localPlayerId === 2) {
      this._updateParticlesAndText(dt);
      this.hudAccumulator += dt;
      if (this.hudAccumulator >= 0.06) {
        this.hudAccumulator = 0;
        this._emitHudUpdate();
      }
      return;
    }

    this.elapsedTime += dt;
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.bossWarningTimer > 0) this.bossWarningTimer = Math.max(0, this.bossWarningTimer - dt);

    this._updatePlatforms(dt);

    const inputs = this.inputProvider ? this.inputProvider() : { p1: {}, p2: {} };
    const p1Input = { ...(inputs.p1 || {}), autoAim: this.autoAim };
    let p2Input;
    if (this.mode === 'solo_ai') {
      p2Input = this._computeAIInput(dt, this.players[1], this.players[0]);
    } else if (this.mode === 'online') {
      p2Input = { ...(this.remoteP2Input || {}), autoAim: this.autoAim };
    } else {
      p2Input = { ...(inputs.p2 || {}), autoAim: this.autoAim };
    }

    const [p1, p2] = this.players;

    p1.update(dt, p1Input, this.level, this.enemies, this.boss, p2, this.projectiles, this.particles, this.floatingTexts);
    p2.update(dt, p2Input, this.level, this.enemies, this.boss, p1, this.projectiles, this.particles, this.floatingTexts);

    this._clampPlayersToViewport();
    this._updateCamera(dt);

    if (!this.bossArenaLocked && this.boss && this.boss.alive) {
      const triggerX = this.level.length - 950;
      const anyReached = this.players.some((p) => p.lives > 0 && p.x >= triggerX);
      if (anyReached) {
        this.bossArenaLocked = true;
        this.boss.active = true;
        this.bossWarningTimer = 2.4;
        audio.playBossWarning();
        this.addShake(10, 0.45);
        this.floatingTexts.push(
          new FloatingText(
            this.camera.x + VIRTUAL_WIDTH * 0.5,
            210,
            `WARNING: ${this.boss.name.toUpperCase()}`,
            '#ef4444',
            24,
            2.2
          )
        );
      }
    }

    const aliveBefore = new Set();
    for (const e of this.enemies) {
      if (e.alive) aliveBefore.add(e);
    }

    const activeMinX = this.camera.x - 240;
    const activeMaxX = this.camera.x + VIRTUAL_WIDTH + 280;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (e.x + e.w < activeMinX || e.x > activeMaxX) continue;
      if (e._fireMult && e._fireMult !== 1) {
        e.fireTimer -= dt * (e._fireMult - 1);
      }
      e.update(dt, this.players, this.projectiles, this.particles, this.level);
    }

    const bossWasAlive = this.boss ? this.boss.alive : false;
    const bossPrevPhase = this.boss ? this.boss.currentPhase : 1;
    if (this.boss && this.boss.alive && this.boss.active) {
      if (this.boss._fireMult && this.boss._fireMult !== 1) {
        this.boss.attackTimer -= dt * (this.boss._fireMult - 1);
      }
      this.boss.update(
        dt,
        this.players,
        this.projectiles,
        this.enemies,
        this.particles,
        this.floatingTexts,
        this.level
      );
      if (this.boss.currentPhase > bossPrevPhase) {
        this.addShake(9, 0.35);
        this.addHitStop(0.05);
      }
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.update(dt, this.enemies, this.boss, this.players, this.particles);

      // Projectile collision resolution
      if (proj.alive) {
        if (proj.owner === 'player') {
          const attacker = this.players.find((p) => p.id === proj.ownerId) || this.players[0];
          for (const e of this.enemies) {
            if (!e.alive || proj.hitSet.has(e)) continue;
            if (circleRectHit(proj.x, proj.y, proj.radius, e.x, e.y, e.w, e.h)) {
              e.takeDamage(proj.damage, this.particles, this.floatingTexts, attacker);
              proj.hitSet.add(e);
              if (!proj.piercing) {
                proj.alive = false;
                break;
              }
            }
          }
          if (proj.alive && this.boss && this.boss.alive && this.boss.active && !proj.hitSet.has(this.boss)) {
            if (circleRectHit(proj.x, proj.y, proj.radius, this.boss.x, this.boss.y, this.boss.w, this.boss.h)) {
              this.boss.takeDamage(proj.damage, this.particles, this.floatingTexts, attacker);
              proj.hitSet.add(this.boss);
              if (!proj.piercing) {
                proj.alive = false;
              }
            }
          }
        } else if (proj.owner === 'enemy') {
          for (const p of this.players) {
            if (!p || p.downed || p.lives <= 0 || p.invulnTimer > 0 || p.dashTimer > 0) continue;
            if (circleRectHit(proj.x, proj.y, proj.radius, p.x, p.y, p.w, p.h)) {
              p.takeDamage(proj.damage, this.particles, this.floatingTexts);
              proj.alive = false;
              break;
            }
          }
        }
      }

      if (
        !proj.alive ||
        proj.x < this.camera.x - 160 ||
        proj.x > this.camera.x + VIRTUAL_WIDTH + 160 ||
        proj.y < -160 ||
        proj.y > VIRTUAL_HEIGHT + 160
      ) {
        this.projectiles.splice(i, 1);
      }
    }

    for (const e of aliveBefore) {
      if (!e.alive) {
        this.kills += 1;
        if (e.type === 'heavy') {
          this.addHitStop(0.045);
          this.addShake(7, 0.2);
        }
        if ((e.type === 'heavy' || e.type === 'turret') && Math.random() < 0.35) {
          const kinds = ['shield', 'overdrive', 'weapon'];
          const kind = kinds[Math.floor(Math.random() * kinds.length)];
          const wKeys = ['spread', 'laser', 'homing', 'flame'];
          this.pickups.push(
            new Pickup({
              x: e.centerX,
              y: e.y,
              kind,
              weapon: wKeys[Math.floor(Math.random() * wKeys.length)],
            })
          );
        }
      }
    }

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.update(dt, this.players, this.particles, this.floatingTexts);
      if (!pk.alive) {
        this.pickups.splice(i, 1);
      }
    }

    this._updateParticlesAndText(dt);

    this.score = (p1.score || 0) + (p2.score || 0);
    this.maxCombo = Math.max(this.maxCombo, p1.combo || 0, p2.combo || 0);

    if (bossWasAlive && this.boss && !this.boss.alive) {
      this.kills += 1;
      this.score += 5000;
      this.addShake(16, 0.7);
      this.addHitStop(0.09);
      spawnExplosion(this.particles, this.boss.centerX, this.boss.centerY, this.boss.color, 45, 380);
      audio.playLevelClear();
      audio.stopMusic();

      const stats = {
        levelId: this.level.id,
        levelName: `${this.level.code} — ${this.level.name}`,
        time: this.elapsedTime,
        kills: this.kills,
        maxCombo: this.maxCombo,
        score: this.score,
      };

      if (this.level.id >= LEVELS.length) {
        this.state = 'victory';
        if (this.callbacks.onVictory) this.callbacks.onVictory(stats);
      } else {
        this.state = 'clear';
        if (this.callbacks.onLevelClear) this.callbacks.onLevelClear(stats);
      }
      this._emitHudUpdate();
      return;
    }

    const anyAlive = this.players.some((p) => p.lives > 0);
    if (!anyAlive) {
      this.state = 'gameover';
      audio.stopMusic();
      if (this.callbacks.onGameOver) {
        this.callbacks.onGameOver({
          levelId: this.level.id,
          levelName: `${this.level.code} — ${this.level.name}`,
          score: this.score,
        });
      }
      this._emitHudUpdate();
      return;
    }

    this.hudAccumulator += dt;
    if (this.hudAccumulator >= 0.05) {
      this.hudAccumulator = 0;
      this._emitHudUpdate();
    }
  }

  _updatePlatforms(dt) {
    for (const plat of this.level.platforms) {
      if (plat.type === 'moving') {
        const speed = plat.speed || 1.6;
        plat.phase += dt * speed;
        const s = Math.sin(plat.phase);
        if (plat.dx) plat.x = plat.originX + s * plat.dx;
        if (plat.dy) plat.y = plat.originY + s * plat.dy;
      }
    }
  }

  _updateParticlesAndText(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].update(dt);
      if (!this.particles[i].alive) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      this.floatingTexts[i].update(dt);
      if (!this.floatingTexts[i].alive) this.floatingTexts.splice(i, 1);
    }
  }

  _clampPlayersToViewport() {
    const minX = this.bossArenaLocked ? this.level.length - VIRTUAL_WIDTH + 16 : this.camera.x + 16;
    const maxX = this.bossArenaLocked
      ? this.level.length - 16
      : Math.min(this.level.length - 16, this.camera.x + VIRTUAL_WIDTH - 16);

    for (const p of this.players) {
      if (p.lives <= 0) continue;
      if (p.x < minX) p.x = minX;
      if (p.x + p.w > maxX) p.x = maxX - p.w;
    }
  }

  _updateCamera(dt) {
    if (this.bossArenaLocked) {
      const targetX = Math.max(0, this.level.length - VIRTUAL_WIDTH);
      this.camera.x += (targetX - this.camera.x) * clamp(6 * dt, 0, 1);
      return;
    }

    const active = this.players.filter((p) => p.lives > 0);
    if (active.length === 0) return;

    let sumX = 0;
    for (const p of active) sumX += p.centerX;
    const midX = sumX / active.length;

    const targetX = clamp(midX - VIRTUAL_WIDTH * 0.42, 0, Math.max(0, this.level.length - VIRTUAL_WIDTH));
    this.camera.x += (targetX - this.camera.x) * clamp(6.5 * dt, 0, 1);
  }

  _computeAIInput(dt, ai, partner) {
    const input = {
      left: false,
      right: false,
      up: false,
      down: false,
      jump: false,
      shoot: false,
      dash: false,
      overdrive: false,
      autoAim: true,
    };

    if (!ai || ai.lives <= 0 || ai.downed) return input;

    if (partner && partner.downed && partner.lives > 0) {
      const dx = partner.centerX - ai.centerX;
      if (Math.abs(dx) > 26) {
        input.left = dx < 0;
        input.right = dx > 0;
      }
      if (partner.y + 30 < ai.y && ai.grounded && Math.random() < 0.15) {
        input.jump = true;
      }
      return input;
    }

    if (partner && partner.lives > 0) {
      const desiredX = partner.centerX - 110;
      const dx = desiredX - ai.centerX;
      if (dx > 55) input.right = true;
      else if (dx < -55) input.left = true;
    }

    for (const plat of this.level.platforms) {
      if (plat.type === 'hazard') {
        if (ai.x + ai.w > plat.x - 36 && ai.x < plat.x + plat.w + 36 && ai.grounded) {
          input.jump = true;
          break;
        }
      }
    }

    for (const proj of this.projectiles) {
      if (proj.owner === 'enemy') {
        const d = Math.hypot(proj.x - ai.centerX, proj.y - ai.centerY);
        if (d < 110) {
          if (ai.dashCooldown <= 0) input.dash = true;
          else if (ai.grounded) input.jump = true;
          break;
        }
      }
    }

    let bestTarget = null;
    let bestDist = 660;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.centerX - ai.centerX, e.centerY - ai.centerY);
      if (d < bestDist) {
        bestDist = d;
        bestTarget = e;
      }
    }
    if (this.boss && this.boss.alive && this.boss.active) {
      const d = Math.hypot(this.boss.centerX - ai.centerX, this.boss.centerY - ai.centerY);
      if (d < 920) {
        bestTarget = this.boss;
        bestDist = d;
      }
    }

    if (bestTarget) {
      input.shoot = true;
      input.aimAngle = Math.atan2(bestTarget.centerY - (ai.y + 18), bestTarget.centerX - ai.centerX);
      if (ai.overdrive >= 100 && bestDist < 420) {
        input.overdrive = true;
      }
    }

    return input;
  }

  _emitHudUpdate() {
    if (!this.callbacks.onHudUpdate || !this.level) return;
    const [p1, p2] = this.players;
    const formatPlayer = (p) => ({
      id: p.id,
      name: p.name,
      hp: Math.max(0, Math.round(p.hp)),
      maxHp: p.maxHp,
      shield: Math.max(0, Math.round(p.shield)),
      maxShield: p.maxShield,
      overdrive: Math.round(p.overdrive),
      lives: p.lives,
      weaponName: (WEAPONS[p.weapon] && WEAPONS[p.weapon].name) || 'Pulse Rifle',
      weaponCode: (WEAPONS[p.weapon] && WEAPONS[p.weapon].code) || 'M',
      ammo: p.ammo === Infinity ? 'INF' : String(p.ammo),
      downed: p.downed,
      combo: p.combo || 0,
    });

    const leadX = Math.max(p1?.x || 0, p2?.x || 0);
    const progress = clamp(leadX / Math.max(1, this.level.length - 400), 0, 1);

    this.callbacks.onHudUpdate({
      sectorLabel: `${this.level.code} // ${this.level.name.toUpperCase()}`,
      objective: this.level.objective,
      score: this.score,
      progress,
      combo: Math.max(p1?.combo || 0, p2?.combo || 0),
      p1: p1 ? formatPlayer(p1) : null,
      p2: p2 ? formatPlayer(p2) : null,
      boss:
        this.boss && this.boss.active && this.boss.alive
          ? {
              name: this.boss.name,
              title: this.boss.title,
              hp: Math.max(0, Math.round(this.boss.hp)),
              maxHp: this.boss.maxHp,
            }
          : null,
    });
  }

  // =========================================================================
  // ONLINE STATE SYNC
  // =========================================================================
  getSyncState() {
    return {
      levelId: this.level ? this.level.id : 1,
      state: this.state,
      cameraX: this.camera.x,
      bossArenaLocked: this.bossArenaLocked,
      score: this.score,
      kills: this.kills,
      maxCombo: this.maxCombo,
      elapsedTime: this.elapsedTime,
      players: this.players.map((p) => ({
        id: p.id,
        x: p.x,
        y: p.y,
        vx: p.vx,
        vy: p.vy,
        hp: p.hp,
        maxHp: p.maxHp,
        shield: p.shield,
        maxShield: p.maxShield,
        overdrive: p.overdrive,
        lives: p.lives,
        weapon: p.weapon,
        ammo: p.ammo === Infinity ? -1 : p.ammo,
        aimAngle: p.aimAngle,
        facing: p.facing,
        downed: p.downed,
        reviveProgress: p.reviveProgress,
        dashTimer: p.dashTimer,
        combo: p.combo,
        score: p.score,
      })),
      enemies: this.enemies.map((e) => ({
        x: e.x,
        y: e.y,
        hp: e.hp,
        alive: e.alive,
        facing: e.facing,
        aimAngle: e.aimAngle,
      })),
      boss: this.boss
        ? {
            x: this.boss.x,
            y: this.boss.y,
            hp: this.boss.hp,
            alive: this.boss.alive,
            active: this.boss.active,
            currentPhase: this.boss.currentPhase,
          }
        : null,
      projectiles: this.projectiles.slice(0, 80).map((pr) => ({
        x: pr.x,
        y: pr.y,
        vx: pr.vx,
        vy: pr.vy,
        owner: pr.owner,
        color: pr.color,
        radius: pr.radius,
        kind: pr.kind,
      })),
    };
  }

  applySyncState(s) {
    if (!s || !this.level) return;
    this.camera.x = s.cameraX ?? this.camera.x;
    this.bossArenaLocked = Boolean(s.bossArenaLocked);
    this.score = s.score ?? this.score;
    this.kills = s.kills ?? this.kills;
    this.maxCombo = s.maxCombo ?? this.maxCombo;
    this.elapsedTime = s.elapsedTime ?? this.elapsedTime;

    if (Array.isArray(s.players)) {
      s.players.forEach((sp, i) => {
        const p = this.players[i];
        if (!p) return;
        p.x = sp.x;
        p.y = sp.y;
        p.vx = sp.vx;
        p.vy = sp.vy;
        p.hp = sp.hp;
        p.maxHp = sp.maxHp;
        p.shield = sp.shield;
        p.maxShield = sp.maxShield;
        p.overdrive = sp.overdrive;
        p.lives = sp.lives;
        p.weapon = sp.weapon;
        p.ammo = sp.ammo === -1 ? Infinity : sp.ammo;
        p.aimAngle = sp.aimAngle;
        p.facing = sp.facing;
        p.downed = sp.downed;
        p.reviveProgress = sp.reviveProgress;
        p.dashTimer = sp.dashTimer;
        p.combo = sp.combo;
        p.score = sp.score;
      });
    }

    if (Array.isArray(s.enemies)) {
      s.enemies.forEach((se, i) => {
        const e = this.enemies[i];
        if (!e) return;
        e.x = se.x;
        e.y = se.y;
        e.hp = se.hp;
        e.alive = se.alive;
        e.facing = se.facing;
        e.aimAngle = se.aimAngle;
      });
    }

    if (s.boss && this.boss) {
      this.boss.x = s.boss.x;
      this.boss.y = s.boss.y;
      this.boss.hp = s.boss.hp;
      this.boss.alive = s.boss.alive;
      this.boss.active = s.boss.active;
      this.boss.currentPhase = s.boss.currentPhase;
    }

    if (Array.isArray(s.projectiles)) {
      this.projectiles = s.projectiles.map(
        (pr) =>
          new Projectile({
            x: pr.x,
            y: pr.y,
            vx: pr.vx,
            vy: pr.vy,
            owner: pr.owner,
            color: pr.color,
            radius: pr.radius,
            kind: pr.kind,
          })
      );
    }

    if (s.state && s.state !== this.state) {
      this.state = s.state;
      if (s.state === 'clear' && this.callbacks.onLevelClear) {
        this.callbacks.onLevelClear({
          levelId: this.level.id,
          levelName: `${this.level.code} — ${this.level.name}`,
          time: this.elapsedTime,
          kills: this.kills,
          maxCombo: this.maxCombo,
          score: this.score,
        });
      } else if (s.state === 'victory' && this.callbacks.onVictory) {
        this.callbacks.onVictory({
          levelId: this.level.id,
          time: this.elapsedTime,
          kills: this.kills,
          maxCombo: this.maxCombo,
          score: this.score,
        });
      } else if (s.state === 'gameover' && this.callbacks.onGameOver) {
        this.callbacks.onGameOver({
          levelId: this.level.id,
          levelName: `${this.level.code} — ${this.level.name}`,
          score: this.score,
        });
      }
    }
  }

  // =========================================================================
  // REALISTIC CONTRA ENVIRONMENT RENDERING
  // =========================================================================
  _render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    if (!this.level) {
      this._renderIdleBackdrop(ctx);
      return;
    }

    const pal = this.level.palette;
    const t = performance.now() * 0.001;

    // 1. Atmospheric Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
    skyGrad.addColorStop(0, pal.skyTop);
    skyGrad.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    // 2. Stars / Moon / Searchlights
    this._renderAtmosphere(ctx, pal, t);

    // 3. Far Parallax Ridges / Volcano / Megastructures
    this._renderFarParallax(ctx, pal, t);

    // 4. Mid Parallax Biome Layer (Palms, Waterfalls, Bunker Towers, Hive Ribs)
    this._renderMidParallax(ctx, pal, t);

    // Apply camera & screen shake
    ctx.save();
    let sx = 0;
    let sy = 0;
    if (this.shakeTimer > 0) {
      sx = (Math.random() - 0.5) * this.shakeIntensity * 2;
      sy = (Math.random() - 0.5) * this.shakeIntensity * 2;
    }
    ctx.translate(-this.camera.x + sx, -this.camera.y + sy);

    // 5. Destination Structure (Fortress Wall / Extraction Pad / Alien Core)
    this._renderDestinationStructure(ctx, pal, t);

    // 6. Textured Ground & Platforms
    this._renderGroundAndPlatforms(ctx, pal, t);

    // 7. Pickups
    for (const pk of this.pickups) {
      pk.draw(ctx);
    }

    // 8. Enemies & Boss
    for (const e of this.enemies) {
      if (e.alive && e.x + e.w >= this.camera.x - 100 && e.x <= this.camera.x + VIRTUAL_WIDTH + 100) {
        e.draw(ctx);
      }
    }
    if (this.boss && this.boss.alive) {
      this.boss.draw(ctx);
    }

    // 9. Players
    for (const p of this.players) {
      if (p.lives > 0 || p.downed) {
        p.draw(ctx);
      }
    }

    // 10. Projectiles, Particles & FloatingText
    for (const pr of this.projectiles) {
      pr.draw(ctx);
    }
    for (const pt of this.particles) {
      pt.draw(ctx);
    }
    for (const ft of this.floatingTexts) {
      ft.draw(ctx);
    }

    ctx.restore();

    // 11. Weather Overlays (Snowflakes in snow biome, mist in waterfall)
    if (this.level.biome === 'snow') {
      this._renderSnowOverlay(ctx, t);
    }
  }

  _renderIdleBackdrop(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
    grad.addColorStop(0, '#090d16');
    grad.addColorStop(0.55, '#131d28');
    grad.addColorStop(1, '#1a1112');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    // Distant Galuga Volcano silhouette
    ctx.fillStyle = '#0c131d';
    ctx.beginPath();
    ctx.moveTo(0, VIRTUAL_HEIGHT);
    ctx.lineTo(240, 460);
    ctx.lineTo(420, 520);
    ctx.lineTo(660, 310);
    ctx.lineTo(740, 310);
    ctx.lineTo(980, 500);
    ctx.lineTo(1280, 430);
    ctx.lineTo(1280, VIRTUAL_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Faint jungle palms
    ctx.fillStyle = '#080e14';
    for (let x = 60; x < VIRTUAL_WIDTH; x += 220) {
      ctx.fillRect(x, 420, 14, 300);
      for (let a = -2.4; a <= 0.6; a += 0.6) {
        ctx.beginPath();
        ctx.ellipse(x + 7 + Math.cos(a) * 45, 420 + Math.sin(a) * 18, 48, 9, a, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _renderAtmosphere(ctx, pal, t) {
    ctx.save();
    for (const st of this._stars) {
      const alpha = 0.25 + 0.4 * Math.sin(t * 2 + st.twinkle);
      ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc((st.x - this.camera.x * 0.04 + VIRTUAL_WIDTH) % VIRTUAL_WIDTH, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Moon / Warzone Sun
    const moonX = VIRTUAL_WIDTH * 0.78 - this.camera.x * 0.025;
    const moonY = 122;
    const glow = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 110);
    glow.addColorStop(0, pal.accent);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 110, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 28, 0, Math.PI * 2);
    ctx.fill();

    // Sweeping searchlights in military base / citadel / skybridge
    if (['base', 'citadel', 'skybridge', 'reactor'].includes(this.level.biome)) {
      ctx.globalAlpha = 0.08;
      ctx.fillStyle = '#fde047';
      for (let i = 0; i < 3; i++) {
        const bx = 260 + i * 420;
        const sweep = Math.sin(t * 0.9 + i * 1.7) * 0.35;
        ctx.beginPath();
        ctx.moveTo(bx, VIRTUAL_HEIGHT);
        ctx.lineTo(bx + Math.tan(sweep - 0.12) * 700, 0);
        ctx.lineTo(bx + Math.tan(sweep + 0.12) * 700, 0);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _renderFarParallax(ctx, pal, t) {
    ctx.save();
    ctx.fillStyle = pal.bgFar;
    const step = 180;
    const offset = (this.camera.x * 0.16) % step;
    const startIdx = Math.floor((this.camera.x * 0.16) / step);

    ctx.beginPath();
    ctx.moveTo(0, VIRTUAL_HEIGHT);
    for (let x = -step; x <= VIRTUAL_WIDTH + step; x += step) {
      const idx = startIdx + Math.round(x / step);
      const h = Math.abs(Math.sin(idx * 1.6)) * 140;
      const px = x - offset;
      const py = 250 + h;
      ctx.lineTo(px, py);
      if (['base', 'reactor', 'skybridge', 'citadel'].includes(this.level.biome)) {
        ctx.lineTo(px + 55, py);
        ctx.lineTo(px + 55, py - 42);
        ctx.lineTo(px + 115, py - 42);
        ctx.lineTo(px + 115, py);
      }
    }
    ctx.lineTo(VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _renderMidParallax(ctx, pal, t) {
    const biome = this.level.biome;
    ctx.save();

    if (biome === 'waterfall') {
      // Cliff face + Animated cascading waterfalls
      ctx.fillStyle = pal.bgMid;
      ctx.fillRect(0, 260, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - 260);
      const wfStep = 360;
      const wfOffset = (this.camera.x * 0.38) % wfStep;
      for (let x = -wfStep; x <= VIRTUAL_WIDTH + wfStep; x += wfStep) {
        const wx = x - wfOffset + 90;
        const grad = ctx.createLinearGradient(wx, 240, wx, 580);
        grad.addColorStop(0, 'rgba(125, 211, 252, 0.55)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0.25)');
        ctx.fillStyle = grad;
        ctx.fillRect(wx, 240, 86, 340);

        // Scrolling water foam streaks
        ctx.fillStyle = 'rgba(240, 249, 255, 0.55)';
        for (let s = 0; s < 6; s++) {
          const sy = 250 + ((t * 220 + s * 58) % 310);
          ctx.fillRect(wx + 8 + s * 12, sy, 4, 28);
        }
        // Mist at base
        ctx.fillStyle = 'rgba(224, 242, 254, 0.25)';
        ctx.beginPath();
        ctx.ellipse(wx + 43, 560, 70, 20, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // Standard mid-ground silhouette
    ctx.fillStyle = pal.bgMid;
    const step = 140;
    const offset = (this.camera.x * 0.4) % step;
    const startIdx = Math.floor((this.camera.x * 0.4) / step);
    ctx.beginPath();
    ctx.moveTo(0, VIRTUAL_HEIGHT);
    for (let x = -step; x <= VIRTUAL_WIDTH + step; x += step) {
      const idx = startIdx + Math.round(x / step);
      const py = 395 + Math.abs(Math.sin(idx * 2.1)) * 90;
      ctx.lineTo(x - offset, py);
    }
    ctx.lineTo(VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Jungle palm trees & hanging vines
    if (biome === 'jungle') {
      const treeStep = 210;
      const tOffset = (this.camera.x * 0.45) % treeStep;
      for (let x = -treeStep; x <= VIRTUAL_WIDTH + treeStep; x += treeStep) {
        const tx = x - tOffset + 40;
        ctx.fillStyle = '#0d261e';
        ctx.fillRect(tx, 260, 14, 300);
        // Palm fronds
        ctx.fillStyle = '#11382a';
        for (let a = -2.7; a <= 0.5; a += 0.55) {
          ctx.beginPath();
          ctx.ellipse(tx + 7 + Math.cos(a) * 44, 260 + Math.sin(a) * 18, 46, 9, a, 0, Math.PI * 2);
          ctx.fill();
        }
        // Hanging vine
        ctx.strokeStyle = '#154434';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tx + 38, 268);
        ctx.quadraticCurveTo(tx + 44 + Math.sin(t * 1.8 + tx) * 6, 330, tx + 36, 390);
        ctx.stroke();
      }
    }

    // Alien Hive / Core bio-ribs
    if (biome === 'hive' || biome === 'core') {
      const ribStep = 190;
      const rOffset = (this.camera.x * 0.45) % ribStep;
      ctx.strokeStyle = '#581c36';
      ctx.lineWidth = 10;
      for (let x = -ribStep; x <= VIRTUAL_WIDTH + ribStep; x += ribStep) {
        const rx = x - rOffset;
        ctx.beginPath();
        ctx.moveTo(rx, 560);
        ctx.quadraticCurveTo(rx + 45, 290, rx + 95, 240);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  _renderDestinationStructure(ctx, pal, t) {
    const endX = this.level.length - 260;
    if (endX + 300 < this.camera.x || endX - 120 > this.camera.x + VIRTUAL_WIDTH) return;
    const groundY = this.level.groundY || 560;

    ctx.save();
    if (this.level.biome === 'hive' || this.level.biome === 'core') {
      // Alien Bio-Core Spire
      ctx.fillStyle = this._textures.alienBio || '#2a1026';
      ctx.fillRect(endX, groundY - 320, 220, 320);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 3;
      ctx.strokeRect(endX, groundY - 320, 220, 320);
      const pulse = 0.55 + 0.35 * Math.sin(t * 4);
      ctx.fillStyle = `rgba(244, 63, 94, ${pulse})`;
      ctx.beginPath();
      ctx.arc(endX + 110, groundY - 160, 48, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Armored Fortress Bastion Wall / Bunker Gate
      ctx.fillStyle = this._textures.bunkerSteel || '#27313d';
      ctx.fillRect(endX, groundY - 300, 230, 300);
      ctx.fillStyle = '#141a22';
      ctx.fillRect(endX + 45, groundY - 150, 120, 150);
      // Hazard stripes on blast door
      ctx.fillStyle = '#eab308';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(endX + 52 + i * 18, groundY - 142, 9, 12);
      }
      // Top radar & beacon
      ctx.fillStyle = '#475569';
      ctx.fillRect(endX + 90, groundY - 350, 12, 50);
      ctx.fillStyle = Math.sin(t * 6) > 0 ? '#ef4444' : '#7f1d1d';
      ctx.beginPath();
      ctx.arc(endX + 96, groundY - 356, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _getGroundPattern() {
    switch (this.level.biome) {
      case 'jungle':
      case 'waterfall':
        return this._textures.jungleRock;
      case 'snow':
        return this._textures.snowIce;
      case 'hive':
      case 'core':
        return this._textures.alienBio;
      default:
        return this._textures.bunkerSteel;
    }
  }

  _renderGroundAndPlatforms(ctx, pal, t) {
    const groundY = this.level.groundY || 560;
    const startX = Math.max(0, this.camera.x - 40);
    const endX = Math.min(this.level.length, this.camera.x + VIRTUAL_WIDTH + 40);
    const tex = this._getGroundPattern();

    // Shimmering jungle river below ground edge
    if (this.level.biome === 'jungle' || this.level.biome === 'waterfall') {
      ctx.fillStyle = '#0c3b4a';
      ctx.fillRect(startX, groundY + 42, endX - startX, VIRTUAL_HEIGHT - groundY);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      for (let wx = Math.floor(startX / 60) * 60; wx < endX; wx += 60) {
        const wave = Math.sin(t * 3 + wx * 0.05) * 3;
        ctx.fillRect(wx + 6, groundY + 48 + wave, 36, 3);
      }
    }

    // Textured Ground Floor
    ctx.fillStyle = tex || pal.ground;
    ctx.fillRect(startX, groundY, endX - startX, 46);
    if (!['jungle', 'waterfall'].includes(this.level.biome)) {
      ctx.fillRect(startX, groundY + 46, endX - startX, VIRTUAL_HEIGHT - groundY);
    }

    // Top Turf / Steel Trim
    ctx.fillStyle = pal.groundTop;
    ctx.fillRect(startX, groundY, endX - startX, 6);

    // Platforms
    for (const plat of this.level.platforms) {
      if (plat.x + plat.w < startX || plat.x > endX) continue;

      if (plat.type === 'hazard') {
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.fillStyle = pal.hazard || '#f97316';
        for (let sx = plat.x + 4; sx < plat.x + plat.w - 10; sx += 16) {
          ctx.beginPath();
          ctx.moveTo(sx, plat.y + plat.h);
          ctx.lineTo(sx + 7, plat.y - 9);
          ctx.lineTo(sx + 14, plat.y + plat.h);
          ctx.fill();
        }
      } else if (plat.type === 'moving') {
        ctx.fillStyle = this._textures.bunkerSteel || '#1e293b';
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(plat.x, plat.y, plat.w, 4);
      } else {
        const useBridge = plat.bridge || this.level.biome === 'jungle' || this.level.biome === 'waterfall';
        if (plat.bridge) {
          // Suspension bridge cables & posts
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(plat.x, plat.y - 36);
          ctx.quadraticCurveTo(plat.x + plat.w * 0.5, plat.y - 6, plat.x + plat.w, plat.y - 36);
          ctx.stroke();
          ctx.fillStyle = '#451a03';
          ctx.fillRect(plat.x, plat.y - 40, 8, 44);
          ctx.fillRect(plat.x + plat.w - 8, plat.y - 40, 8, 44);
          for (let rx = plat.x + 28; rx < plat.x + plat.w - 16; rx += 32) {
            ctx.strokeStyle = 'rgba(180, 83, 9, 0.75)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(rx, plat.y);
            ctx.lineTo(rx, plat.y - 22);
            ctx.stroke();
          }
        }
        ctx.fillStyle = useBridge ? this._textures.bridgePlank : tex || pal.ground;
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.fillStyle = useBridge ? '#92400e' : pal.groundTop;
        ctx.fillRect(plat.x, plat.y, plat.w, 4);
      }
    }
  }

  _renderSnowOverlay(ctx, t) {
    ctx.save();
    ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
    for (const fl of this._snowFlakes) {
      const fx = (fl.x + t * fl.vx + VIRTUAL_WIDTH * 10) % VIRTUAL_WIDTH;
      const fy = (fl.y + t * fl.vy) % VIRTUAL_HEIGHT;
      ctx.beginPath();
      ctx.arc(fx, fy, fl.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
