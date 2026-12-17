import { WEAPONS } from './levels.js';
import { audio } from './audio.js';

const GRAVITY = 1500;
const MOVE_SPEED = 320;
const JUMP_VEL = -680; // Max jump height ~154px (matches <=120px platform step design)
const DASH_SPEED = 740;
const DASH_DURATION = 0.18;
const DASH_COOLDOWN = 0.85;
const REVIVE_RANGE = 70;
const REVIVE_TIME = 1.5;
const BLEEDOUT_TIME = 10.0;

const STAND_H = 52;
const CROUCH_H = 26;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(a, b, t) {
  const diff = normalizeAngle(b - a);
  return a + diff * t;
}

function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

// ============================================================================
// PARTICLE
// ============================================================================
export class Particle {
  constructor({
    x,
    y,
    vx = 0,
    vy = 0,
    size = 4,
    color = '#00e5ff',
    life = 0.4,
    gravity = 0,
    additive = true,
    shape = 'circle',
    drag = 0.98,
    spin = 0,
  }) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.size = size;
    this.color = color;
    this.life = life;
    this.maxLife = life;
    this.gravity = gravity;
    this.additive = additive;
    this.shape = shape;
    this.drag = drag;
    this.angle = Math.random() * Math.PI * 2;
    this.spin = spin || (shape === 'casing' ? (Math.random() - 0.5) * 18 : 0);
    this.alive = true;
  }

  update(dt) {
    this.life -= dt;
    if (this.life <= 0) {
      this.alive = false;
      return;
    }
    const factor = Math.pow(this.drag, dt * 60);
    this.vx *= factor;
    this.vy = this.vy * factor + this.gravity * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.angle += this.spin * dt;
  }

  draw(ctx) {
    if (!this.alive) return;
    const alpha = clamp(this.life / this.maxLife, 0, 1);
    ctx.save();
    if (this.additive) {
      ctx.globalCompositeOperation = 'lighter';
    }
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.strokeStyle = this.color;

    if (this.shape === 'casing') {
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-3, -1.5, 6, 3);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-2, -1, 3, 1.5);
    } else if (this.shape === 'ring') {
      const progress = 1 - alpha;
      const r = this.size * (0.4 + progress * 2.2);
      ctx.lineWidth = Math.max(1.5, 4 * alpha);
      ctx.beginPath();
      ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (this.shape === 'spark') {
      const angle = Math.atan2(this.vy, this.vx);
      const len = Math.max(4, Math.hypot(this.vx, this.vy) * 0.035);
      ctx.lineWidth = Math.max(1.5, this.size * 0.5);
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(this.x - Math.cos(angle) * len, this.y - Math.sin(angle) * len);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(this.x, this.y, Math.max(0.5, this.size * (0.4 + 0.6 * alpha)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function spawnExplosion(particles, x, y, color = '#ff8c42', count = 18, speed = 260) {
  if (!particles) return;
  particles.push(
    new Particle({
      x,
      y,
      size: 16,
      color,
      life: 0.28,
      shape: 'ring',
      additive: true,
    })
  );
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = (0.25 + Math.random() * 0.85) * speed;
    particles.push(
      new Particle({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 30,
        size: 2 + Math.random() * 4.5,
        color: i % 3 === 0 ? '#fef08a' : color,
        life: 0.25 + Math.random() * 0.35,
        gravity: 280,
        shape: i % 2 === 0 ? 'spark' : 'circle',
        additive: true,
      })
    );
  }
}

// ============================================================================
// FLOATING TEXT
// ============================================================================
export class FloatingText {
  constructor(x, y, text, color = '#ffffff', size = 15, life = 0.75) {
    this.x = x;
    this.y = y;
    this.vy = -58;
    this.text = String(text);
    this.color = color;
    this.size = size;
    this.life = life;
    this.maxLife = life;
    this.alive = true;
  }

  update(dt) {
    this.life -= dt;
    if (this.life <= 0) {
      this.alive = false;
      return;
    }
    this.y += this.vy * dt;
    this.vy *= Math.pow(0.95, dt * 60);
  }

  draw(ctx) {
    if (!this.alive) return;
    const alpha = clamp(this.life / this.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${this.size}px "JetBrains Mono", "Chakra Petch", monospace`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(5, 8, 16, 0.9)';
    ctx.strokeText(this.text, this.x, this.y);
    ctx.fillStyle = this.color;
    ctx.fillText(this.text, this.x, this.y);
    ctx.restore();
  }
}

// ============================================================================
// PROJECTILE
// ============================================================================
export class Projectile {
  constructor({
    x,
    y,
    vx,
    vy,
    radius = 5,
    damage = 18,
    owner = 'player',
    ownerId = 1,
    color = '#00e5ff',
    weaponType = 'pulse',
    piercing = false,
    homing = false,
    flame = false,
    life = 1.6,
    turnRate = 5.5,
  }) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = radius;
    this.damage = damage;
    this.owner = owner;
    this.ownerId = ownerId;
    this.color = color;
    this.weaponType = weaponType;
    this.piercing = piercing;
    this.homing = homing;
    this.flame = flame;
    this.life = life;
    this.maxLife = life;
    this.turnRate = turnRate;
    this.alive = true;
    this.trail = [];
    this.hitSet = new Set();
  }

  update(dt, enemies, boss, players, particles) {
    if (!this.alive) return;
    this.life -= dt;
    if (this.life <= 0) {
      this.alive = false;
      return;
    }

    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > (this.weaponType === 'laser' ? 8 : 5)) {
      this.trail.shift();
    }

    // Homing guidance
    if (this.homing) {
      let target = null;
      let bestDist = 560;
      if (this.owner === 'player') {
        if (enemies) {
          for (const e of enemies) {
            if (!e.alive) continue;
            const d = dist(this.x, this.y, e.x + e.w * 0.5, e.y + e.h * 0.5);
            if (d < bestDist) {
              bestDist = d;
              target = { x: e.x + e.w * 0.5, y: e.y + e.h * 0.5 };
            }
          }
        }
        if (boss && boss.alive && boss.active) {
          const d = dist(this.x, this.y, boss.x + boss.w * 0.5, boss.y + boss.h * 0.5);
          if (d < bestDist) {
            target = { x: boss.x + boss.w * 0.5, y: boss.y + boss.h * 0.5 };
          }
        }
      } else if (players) {
        for (const p of players) {
          if (!p || p.downed || p.lives <= 0) continue;
          const d = dist(this.x, this.y, p.x + p.w * 0.5, p.y + p.h * 0.5);
          if (d < bestDist) {
            bestDist = d;
            target = { x: p.x + p.w * 0.5, y: p.y + p.h * 0.5 };
          }
        }
      }

      if (target) {
        const speed = Math.hypot(this.vx, this.vy) || 500;
        const currentAngle = Math.atan2(this.vy, this.vx);
        const desiredAngle = Math.atan2(target.y - this.y, target.x - this.x);
        const nextAngle = lerpAngle(currentAngle, desiredAngle, clamp(this.turnRate * dt, 0, 1));
        this.vx = Math.cos(nextAngle) * speed;
        this.vy = Math.sin(nextAngle) * speed;
      }
    }

    if (this.flame) {
      this.radius += 28 * dt;
      this.vy -= 45 * dt;
      this.vx *= Math.pow(0.95, dt * 60);
      if (particles && Math.random() < 0.35) {
        particles.push(
          new Particle({
            x: this.x + (Math.random() - 0.5) * 8,
            y: this.y + (Math.random() - 0.5) * 8,
            vx: this.vx * 0.15,
            vy: -30 - Math.random() * 40,
            size: 3 + Math.random() * 4,
            color: Math.random() < 0.5 ? '#ff9e00' : '#ff3d00',
            life: 0.22,
            additive: true,
          })
        );
      }
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  draw(ctx) {
    if (!this.alive) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (this.flame) {
      const alpha = clamp(this.life / this.maxLife, 0, 1);
      ctx.globalAlpha = alpha * 0.78;
      const grad = ctx.createRadialGradient(this.x, this.y, 1, this.x, this.y, this.radius);
      grad.addColorStop(0, '#fff7cc');
      grad.addColorStop(0.45, '#ff9100');
      grad.addColorStop(1, 'rgba(255, 40, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (this.trail.length > 1) {
      ctx.strokeStyle = this.color;
      ctx.lineWidth = this.weaponType === 'laser' ? this.radius * 1.4 : this.radius * 0.9;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(this.trail[0].x, this.trail[0].y);
      for (let i = 1; i < this.trail.length; i++) {
        ctx.lineTo(this.trail[i].x, this.trail[i].y);
      }
      ctx.lineTo(this.x, this.y);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    const angle = Math.atan2(this.vy, this.vx);
    ctx.translate(this.x, this.y);
    ctx.rotate(angle);

    if (this.weaponType === 'laser') {
      ctx.fillStyle = this.color;
      ctx.fillRect(-14, -this.radius * 0.6, 28, this.radius * 1.2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-10, -this.radius * 0.25, 20, this.radius * 0.5);
    } else if (this.homing || this.weaponType === 'missile') {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-7, -4.5);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-7, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(-4, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, this.radius * 1.5, this.radius * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(this.radius * 0.25, 0, this.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// ============================================================================
// PICKUP (Winged Contra Falcon Emblem Capsules)
// ============================================================================
export class Pickup {
  constructor({ x, y, kind = 'weapon', weapon = 'spread' }) {
    this.x = x;
    this.y = y;
    this.w = 34;
    this.h = 26;
    this.kind = kind;
    this.weapon = weapon;
    this.bobPhase = Math.random() * Math.PI * 2;
    this.alive = true;
  }

  update(dt, players, particles, floatingTexts) {
    if (!this.alive) return;
    this.bobPhase += dt * 3.5;

    if (!players) return;
    for (const p of players) {
      if (!p || p.lives <= 0) continue;
      if (rectsOverlap(this.x - 17, this.y - 13, 34, 26, p.x, p.y, p.w, p.h)) {
        this.applyTo(p, particles, floatingTexts);
        this.alive = false;
        break;
      }
    }
  }

  applyTo(player, particles, floatingTexts) {
    audio.playPickup();
    let label = '';
    let color = '#00e5ff';

    if (this.kind === 'weapon') {
      const wDef = WEAPONS[this.weapon] || WEAPONS.spread;
      player.weapon = wDef.id;
      player.ammo = wDef.ammo;
      color = wDef.color;
      label = `${wDef.code} ${wDef.name.toUpperCase()}`;
    } else if (this.kind === 'shield') {
      player.shield = Math.min(player.maxShield, player.shield + 35);
      player.hp = Math.min(player.maxHp, player.hp + 25);
      color = '#38bdf8';
      label = '+SHIELD & HP';
    } else if (this.kind === 'overdrive') {
      player.overdrive = Math.min(100, player.overdrive + 45);
      color = '#facc15';
      label = '+45% OVERDRIVE';
    } else {
      player.hp = Math.min(player.maxHp, player.hp + 40);
      color = '#4ade80';
      label = '+40 HP';
    }

    if (particles) {
      spawnExplosion(particles, this.x, this.y, color, 12, 160);
    }
    if (floatingTexts) {
      floatingTexts.push(new FloatingText(player.x + player.w * 0.5, player.y - 16, label, color, 14, 1.0));
    }
  }

  draw(ctx) {
    if (!this.alive) return;
    const bobY = this.y + Math.sin(this.bobPhase) * 4.5;
    let color = '#dc2626';
    let badge = 'S';

    if (this.kind === 'weapon') {
      const wDef = WEAPONS[this.weapon] || WEAPONS.spread;
      color = wDef.color;
      badge = wDef.code || 'M';
    } else if (this.kind === 'shield') {
      color = '#38bdf8';
      badge = '+';
    } else if (this.kind === 'overdrive') {
      color = '#facc15';
      badge = '⚡';
    }

    ctx.save();
    ctx.translate(this.x, bobY);

    // Subtle metallic glow
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.28 + Math.sin(this.bobPhase * 2) * 0.12;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Swept metallic Falcon wings
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;

    // Left wing
    ctx.beginPath();
    ctx.moveTo(-8, -3);
    ctx.lineTo(-22, -10);
    ctx.lineTo(-18, -2);
    ctx.lineTo(-20, 4);
    ctx.lineTo(-8, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right wing
    ctx.beginPath();
    ctx.moveTo(8, -3);
    ctx.lineTo(22, -10);
    ctx.lineTo(18, -2);
    ctx.lineTo(20, 4);
    ctx.lineTo(8, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Central Crimson/Gold Emblem Core
    ctx.fillStyle = '#7f1d1d';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-11, -11, 22, 22, 6);
    ctx.fill();
    ctx.stroke();

    // Letter Badge
    ctx.fillStyle = '#fef08a';
    ctx.font = '800 13px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badge, 0, 1);

    ctx.restore();
  }
}

// ============================================================================
// PLAYER (Bill Rizer & Lance Bean — Classic Contra Commando Animations)
// ============================================================================
export class Player {
  constructor(id = 1, x = 120, y = 440, isAI = false) {
    this.id = id;
    this.name = id === 1 ? 'Vanguard-1 Bill' : 'Vanguard-2 Lance';
    this.color = id === 1 ? '#00e5ff' : '#ff6b35';
    this.bandanaColor = id === 1 ? '#2563eb' : '#dc2626';
    this.pantsColor = id === 1 ? '#3f4d36' : '#334155';
    this.skinColor = id === 1 ? '#e0ac69' : '#d69e66';

    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.w = 32;
    this.h = STAND_H;

    this.hp = 100;
    this.maxHp = 100;
    this.shield = 50;
    this.maxShield = 50;
    this.lives = 3;

    this.weapon = 'pulse';
    this.ammo = Infinity;
    this.overdrive = 0; // 0..100

    this.aimAngle = 0;
    this.facing = 1;
    this.grounded = false;
    this.crouching = false;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.invulnTimer = 1.2;

    this.downed = false;
    this.reviveTimer = 0; // 0..10s
    this.reviveProgress = 0; // 0..1
    this.isAI = isAI;

    this.fireCooldown = 0;
    this.shieldRegenDelay = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.dropThroughTimer = 0;
    this.walkCycle = 0;
    this.spinAngle = 0;
    this.muzzleFlash = 0;
    this.hitFlash = 0;
    this.overdriveFlash = 0;
    this.afterimages = [];

    this.score = 0;
    this.kills = 0;
    this.combo = 0;
    this.comboTimer = 0;

    this._prevJump = false;
    this._prevDash = false;
    this._prevOverdrive = false;
  }

  get centerX() {
    return this.x + this.w * 0.5;
  }

  get centerY() {
    return this.y + this.h * 0.5;
  }

  _setCrouch(shouldCrouch) {
    if (shouldCrouch === this.crouching) return;
    if (shouldCrouch) {
      this.crouching = true;
      this.y += STAND_H - CROUCH_H;
      this.h = CROUCH_H;
    } else {
      this.crouching = false;
      this.y -= STAND_H - CROUCH_H;
      this.h = STAND_H;
    }
  }

  update(dt, input = {}, level = {}, enemies = [], boss = null, partner = null, projectiles = [], particles = [], floatingTexts = null) {
    if (this.lives <= 0 && !this.downed) return;

    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.muzzleFlash > 0) this.muzzleFlash = Math.max(0, this.muzzleFlash - dt);
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.overdriveFlash > 0) this.overdriveFlash = Math.max(0, this.overdriveFlash - dt);
    if (this.dropThroughTimer > 0) this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].alpha -= dt * 4.5;
      if (this.afterimages[i].alpha <= 0) this.afterimages.splice(i, 1);
    }

    if (this.downed) {
      this._setCrouch(false);
      this.vx = 0;
      this.vy += GRAVITY * dt;
      this._integrateAndCollide(dt, level, false);

      this.reviveTimer = Math.max(0, this.reviveTimer - dt);

      if (partner && !partner.downed && partner.lives > 0 && partner.hp > 0) {
        const d = dist(this.centerX, this.centerY, partner.centerX, partner.centerY);
        if (d <= REVIVE_RANGE) {
          this.reviveProgress = Math.min(1, this.reviveProgress + dt / REVIVE_TIME);
          if (particles && Math.random() < 0.3) {
            particles.push(
              new Particle({
                x: this.centerX + (Math.random() - 0.5) * 24,
                y: this.y + this.h - 6,
                vy: -60 - Math.random() * 40,
                size: 3,
                color: '#4ade80',
                life: 0.4,
                additive: true,
              })
            );
          }
          if (this.reviveProgress >= 1) {
            this.downed = false;
            this.reviveProgress = 0;
            this.reviveTimer = 0;
            this.hp = Math.round(this.maxHp * 0.5);
            this.shield = Math.round(this.maxShield * 0.5);
            this.invulnTimer = 2.2;
            audio.playRevive();
            spawnExplosion(particles, this.centerX, this.centerY, '#4ade80', 18, 200);
            if (floatingTexts) {
              floatingTexts.push(new FloatingText(this.centerX, this.y - 18, 'REVIVED!', '#4ade80', 16, 1.1));
            }
            return;
          }
        } else {
          this.reviveProgress = Math.max(0, this.reviveProgress - dt * 0.35);
        }
      }

      if (this.reviveTimer <= 0) {
        this._loseLife(particles, floatingTexts, level);
      }
      return;
    }

    if (this.shieldRegenDelay > 0) {
      this.shieldRegenDelay -= dt;
    } else if (this.shield < this.maxShield) {
      this.shield = Math.min(this.maxShield, this.shield + 8 * dt);
    }

    const jumpDown = Boolean(input.jump);
    const jumpEdge = Boolean(input.jumpPressed) || (jumpDown && !this._prevJump);
    this._prevJump = jumpDown;

    const dashDown = Boolean(input.dash);
    const dashEdge = Boolean(input.dashPressed) || (dashDown && !this._prevDash);
    this._prevDash = dashDown;

    const odDown = Boolean(input.overdrive);
    const odEdge = Boolean(input.overdrivePressed) || (odDown && !this._prevOverdrive);
    this._prevOverdrive = odDown;

    if (odEdge && this.overdrive >= 100) {
      this.activateOverdrive(enemies, boss, projectiles, particles, floatingTexts);
    }

    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (moveDir !== 0 && !input.mouseAimActive) {
      this.facing = moveDir;
    }

    // Prone / crouch when grounded and holding down without moving horizontally
    const wantsCrouch = this.grounded && Boolean(input.down) && moveDir === 0 && this.dashTimer <= 0;
    this._setCrouch(wantsCrouch);

    if (dashEdge && this.dashCooldown <= 0 && this.dashTimer <= 0) {
      this._setCrouch(false);
      this.dashTimer = DASH_DURATION;
      this.dashCooldown = DASH_COOLDOWN;
      this.invulnTimer = Math.max(this.invulnTimer, DASH_DURATION + 0.06);
      const dashDir = moveDir !== 0 ? moveDir : this.facing;
      this.facing = dashDir;
      this.vx = dashDir * DASH_SPEED;
      this.vy = Math.min(this.vy, 0);
      audio.playDash();
    }

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.vx = this.facing * DASH_SPEED;
      this.vy = 0;
      this.afterimages.push({
        x: this.x,
        y: this.y,
        w: this.w,
        h: this.h,
        alpha: 0.7,
      });
    } else {
      const targetVx = this.crouching ? 0 : moveDir * MOVE_SPEED;
      const onIce = Boolean(level && level.iceFriction && this.grounded);
      const accel = onIce ? 5.5 : 22;
      this.vx += (targetVx - this.vx) * clamp(accel * dt, 0, 1);
      if (Math.abs(this.vx) < 4 && moveDir === 0 && !onIce) this.vx = 0;
      this.vy += GRAVITY * dt;
    }

    if (this.grounded) {
      this.coyoteTimer = 0.11;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (jumpEdge) {
      if (input.down && this.grounded) {
        this._setCrouch(false);
        this.dropThroughTimer = 0.2;
        this.grounded = false;
      } else {
        this._setCrouch(false);
        this.jumpBufferTimer = 0.12;
      }
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0 && this.dashTimer <= 0) {
      this.vy = JUMP_VEL;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.spinAngle = 0;
      audio.playJump();
      if (particles) {
        for (let i = 0; i < 5; i++) {
          particles.push(
            new Particle({
              x: this.centerX + (Math.random() - 0.5) * 18,
              y: this.y + this.h,
              vx: (Math.random() - 0.5) * 90,
              vy: -20 - Math.random() * 50,
              size: 3,
              color: this.color,
              life: 0.25,
            })
          );
        }
      }
    }

    if (!jumpDown && this.vy < -220) {
      this.vy *= Math.pow(0.84, dt * 60);
    }

    this._integrateAndCollide(dt, level, this.dropThroughTimer <= 0);

    const maxLen = level && level.length ? level.length : 3600;
    this.x = clamp(this.x, 16, maxLen - this.w - 16);

    if (this.grounded) {
      this.spinAngle = 0;
      if (Math.abs(this.vx) > 25) {
        this.walkCycle += dt * (Math.abs(this.vx) * 0.045);
      } else {
        this.walkCycle = 0;
      }
    } else if (this.dashTimer <= 0) {
      // Classic Contra tucked somersault spin!
      this.spinAngle += this.facing * dt * 15;
    }

    this._updateAim(dt, input, enemies, boss);

    if (input.shoot && this.fireCooldown <= 0) {
      this._fireWeapon(projectiles, particles);
    }
  }

  _integrateAndCollide(dt, level, collideOneway) {
    const prevBottom = this.y + this.h;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.grounded = false;

    const platforms = (level && level.platforms) || [];
    for (const plat of platforms) {
      if (plat.type === 'hazard') {
        if (rectsOverlap(this.x + 4, this.y + 4, this.w - 8, this.h - 4, plat.x, plat.y, plat.w, plat.h)) {
          this.takeDamage(14, null, null);
          this.vy = Math.min(this.vy, -360);
        }
        continue;
      }

      if (plat.type === 'oneway' || plat.type === 'moving') {
        if (!collideOneway) continue;
        if (
          this.vy >= 0 &&
          this.x + this.w > plat.x + 2 &&
          this.x < plat.x + plat.w - 2 &&
          prevBottom <= plat.y + 12 &&
          this.y + this.h >= plat.y
        ) {
          this.y = plat.y - this.h;
          this.vy = 0;
          this.grounded = true;
        }
      } else {
        if (rectsOverlap(this.x, this.y, this.w, this.h, plat.x, plat.y, plat.w, plat.h)) {
          const overlapTop = this.y + this.h - plat.y;
          const overlapBottom = plat.y + plat.h - this.y;
          const overlapLeft = this.x + this.w - plat.x;
          const overlapRight = plat.x + plat.w - this.x;
          const minOverlap = Math.min(overlapTop, overlapBottom, overlapLeft, overlapRight);

          if (minOverlap === overlapTop && this.vy >= 0) {
            this.y = plat.y - this.h;
            this.vy = 0;
            this.grounded = true;
          } else if (minOverlap === overlapBottom && this.vy < 0) {
            this.y = plat.y + plat.h;
            this.vy = 0;
          } else if (minOverlap === overlapLeft) {
            this.x = plat.x - this.w;
            this.vx = 0;
          } else if (minOverlap === overlapRight) {
            this.x = plat.x + plat.w;
            this.vx = 0;
          }
        }
      }
    }

    const groundY = (level && level.groundY) || 560;
    if (this.y + this.h >= groundY) {
      this.y = groundY - this.h;
      this.vy = 0;
      this.grounded = true;
    }
  }

  _updateAim(dt, input, enemies, boss) {
    const aimOriginY = this.crouching ? this.y + 12 : this.y + 18;
    if (input.mouseAimActive && input.aimX !== undefined && input.aimY !== undefined) {
      this.aimAngle = Math.atan2(input.aimY - aimOriginY, input.aimX - this.centerX);
      this.facing = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
      return;
    }
    if (typeof input.aimAngle === 'number' && !Number.isNaN(input.aimAngle)) {
      this.aimAngle = input.aimAngle;
      this.facing = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
      return;
    }

    const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const dy = this.crouching ? 0 : (input.down ? 1 : 0) - (input.up ? 1 : 0);
    let baseAngle = this.facing === 1 ? 0 : Math.PI;
    if (dx !== 0 || dy !== 0) {
      baseAngle = Math.atan2(dy, dx);
    }

    const autoAimEnabled = input.autoAim !== false;
    if (autoAimEnabled) {
      let bestAngle = null;
      let bestScore = Infinity;
      const maxRange = 640;
      const maxCone = 0.98;

      const considerTarget = (tx, ty) => {
        const d = dist(this.centerX, aimOriginY, tx, ty);
        if (d > maxRange || d < 8) return;
        const a = Math.atan2(ty - aimOriginY, tx - this.centerX);
        const diff = Math.abs(normalizeAngle(a - baseAngle));
        if (diff <= maxCone) {
          const score = d + diff * 220;
          if (score < bestScore) {
            bestScore = score;
            bestAngle = a;
          }
        }
      };

      if (enemies) {
        for (const e of enemies) {
          if (e.alive) considerTarget(e.x + e.w * 0.5, e.y + e.h * 0.5);
        }
      }
      if (boss && boss.alive && boss.active) {
        considerTarget(boss.x + boss.w * 0.5, boss.y + boss.h * 0.5);
      }

      if (bestAngle !== null) {
        this.aimAngle = lerpAngle(this.aimAngle, bestAngle, clamp(18 * dt, 0, 1));
        return;
      }
    }

    this.aimAngle = lerpAngle(this.aimAngle, baseAngle, clamp(22 * dt, 0, 1));
  }

  _fireWeapon(projectiles, particles) {
    const wDef = WEAPONS[this.weapon] || WEAPONS.pulse;
    const rate = wDef.fireRate || 0.14;
    this.fireCooldown = rate > 1 ? 1 / rate : rate;
    this.muzzleFlash = 0.08;

    const shoulderY = this.crouching ? this.y + 12 : this.y + 20;
    const originX = this.centerX + Math.cos(this.aimAngle) * 24;
    const originY = shoulderY + Math.sin(this.aimAngle) * 24;
    const speed = wDef.speed || 850;
    const dmg = wDef.damage || 18;
    const color = wDef.color || this.color;

    if (this.weapon === 'spread') {
      const offsets = [-0.26, -0.13, 0, 0.13, 0.26];
      for (const off of offsets) {
        const a = this.aimAngle + off;
        projectiles.push(
          new Projectile({
            x: originX,
            y: originY,
            vx: Math.cos(a) * speed,
            vy: Math.sin(a) * speed,
            radius: 5.5,
            damage: dmg,
            owner: 'player',
            ownerId: this.id,
            color,
            weaponType: 'spread',
            life: 1.1,
          })
        );
      }
    } else if (this.weapon === 'laser') {
      projectiles.push(
        new Projectile({
          x: originX,
          y: originY,
          vx: Math.cos(this.aimAngle) * speed,
          vy: Math.sin(this.aimAngle) * speed,
          radius: 5,
          damage: dmg,
          owner: 'player',
          ownerId: this.id,
          color,
          weaponType: 'laser',
          piercing: true,
          life: 1.0,
        })
      );
    } else if (this.weapon === 'homing') {
      projectiles.push(
        new Projectile({
          x: originX,
          y: originY,
          vx: Math.cos(this.aimAngle) * speed,
          vy: Math.sin(this.aimAngle) * speed,
          radius: 6,
          damage: dmg,
          owner: 'player',
          ownerId: this.id,
          color,
          weaponType: 'homing',
          homing: true,
          turnRate: 6.2,
          life: 2.0,
        })
      );
    } else if (this.weapon === 'flame') {
      for (let i = 0; i < 2; i++) {
        const a = this.aimAngle + (Math.random() - 0.5) * 0.22;
        const spd = speed * (0.85 + Math.random() * 0.3);
        projectiles.push(
          new Projectile({
            x: originX,
            y: originY,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            radius: 10,
            damage: dmg,
            owner: 'player',
            ownerId: this.id,
            color,
            weaponType: 'flame',
            flame: true,
            piercing: true,
            life: 0.48,
          })
        );
      }
    } else {
      projectiles.push(
        new Projectile({
          x: originX,
          y: originY,
          vx: Math.cos(this.aimAngle) * speed,
          vy: Math.sin(this.aimAngle) * speed,
          radius: 5,
          damage: dmg,
          owner: 'player',
          ownerId: this.id,
          color,
          weaponType: 'pulse',
          life: 1.4,
        })
      );
    }

    // Eject brass shell casing + muzzle spark
    if (particles) {
      particles.push(
        new Particle({
          x: this.centerX + Math.cos(this.aimAngle) * 10,
          y: shoulderY - 2,
          vx: -this.facing * (55 + Math.random() * 65),
          vy: -130 - Math.random() * 70,
          size: 3,
          color: '#eab308',
          life: 0.55,
          gravity: 780,
          additive: false,
          shape: 'casing',
        })
      );
      particles.push(
        new Particle({
          x: originX,
          y: originY,
          vx: Math.cos(this.aimAngle) * 120,
          vy: Math.sin(this.aimAngle) * 120,
          size: 5,
          color: '#fef08a',
          life: 0.1,
          additive: true,
        })
      );
    }

    audio.playShoot(this.weapon);

    if (this.ammo !== Infinity) {
      this.ammo -= 1;
      if (this.ammo <= 0) {
        this.weapon = 'pulse';
        this.ammo = Infinity;
      }
    }
  }

  takeDamage(amount, particles, floatingTexts) {
    if (this.downed || this.lives <= 0 || this.invulnTimer > 0) return false;

    this.invulnTimer = 0.55;
    this.hitFlash = 0.22;
    this.shieldRegenDelay = 3.5;

    let remaining = amount;
    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, remaining);
      this.shield -= absorbed;
      remaining -= absorbed;
    }
    if (remaining > 0) {
      this.hp = Math.max(0, this.hp - remaining);
    }

    audio.playHit();
    if (particles) {
      spawnExplosion(particles, this.centerX, this.centerY, '#ff4d6d', 10, 180);
    }
    if (floatingTexts) {
      floatingTexts.push(new FloatingText(this.centerX, this.y - 10, `-${Math.round(amount)}`, '#ff4d6d', 15, 0.7));
    }

    if (this.hp <= 0) {
      this._setCrouch(false);
      this.downed = true;
      this.reviveTimer = BLEEDOUT_TIME;
      this.reviveProgress = 0;
      if (floatingTexts) {
        floatingTexts.push(new FloatingText(this.centerX, this.y - 24, 'MAN DOWN!', '#ffbe0b', 16, 1.3));
      }
    }
    return true;
  }

  _loseLife(particles, floatingTexts, level) {
    this.lives = Math.max(0, this.lives - 1);
    this.downed = false;
    this._setCrouch(false);
    this.reviveProgress = 0;
    this.reviveTimer = 0;

    if (this.lives > 0) {
      this.hp = this.maxHp;
      this.shield = this.maxShield;
      this.invulnTimer = 2.4;
      this.weapon = 'pulse';
      this.ammo = Infinity;
      const groundY = (level && level.groundY) || 560;
      this.y = Math.min(this.y, groundY - this.h - 80);
      this.vy = 0;
      if (particles) {
        spawnExplosion(particles, this.centerX, this.centerY, this.color, 20, 220);
      }
      if (floatingTexts) {
        floatingTexts.push(new FloatingText(this.centerX, this.y - 20, 'REDEPLOYED', this.color, 15, 1.1));
      }
    } else {
      this.hp = 0;
      if (particles) {
        spawnExplosion(particles, this.centerX, this.centerY, '#ff3d00', 28, 280);
      }
    }
  }

  activateOverdrive(enemies = [], boss = null, projectiles = [], particles = [], floatingTexts = null) {
    if (this.overdrive < 100 || this.downed || this.lives <= 0) return false;
    this.overdrive = 0;
    this.invulnTimer = Math.max(this.invulnTimer, 2.0);
    this.overdriveFlash = 1.0;

    audio.playOverdrive();

    if (particles) {
      particles.push(
        new Particle({
          x: this.centerX,
          y: this.centerY,
          size: 80,
          color: '#facc15',
          life: 0.45,
          shape: 'ring',
          additive: true,
        })
      );
      spawnExplosion(particles, this.centerX, this.centerY, this.color, 32, 360);
    }

    if (floatingTexts) {
      floatingTexts.push(new FloatingText(this.centerX, this.y - 28, 'OVERDRIVE!', '#facc15', 20, 1.2));
    }

    if (projectiles) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        projectiles.push(
          new Projectile({
            x: this.centerX,
            y: this.centerY,
            vx: Math.cos(a) * 620,
            vy: Math.sin(a) * 620,
            radius: 7,
            damage: 42,
            owner: 'player',
            ownerId: this.id,
            color: '#facc15',
            weaponType: 'homing',
            homing: true,
            turnRate: 7.5,
            life: 1.8,
          })
        );
      }
    }

    if (enemies) {
      for (const e of enemies) {
        if (!e.alive) continue;
        if (dist(this.centerX, this.centerY, e.x + e.w * 0.5, e.y + e.h * 0.5) <= 440) {
          e.takeDamage(120, particles, floatingTexts, this);
        }
      }
    }
    if (boss && boss.alive && boss.active) {
      if (dist(this.centerX, this.centerY, boss.x + boss.w * 0.5, boss.y + boss.h * 0.5) <= 520) {
        boss.takeDamage(150, particles, floatingTexts, this);
      }
    }
    return true;
  }

  draw(ctx) {
    if (this.lives <= 0 && !this.downed) return;

    for (const ghost of this.afterimages) {
      ctx.save();
      ctx.globalAlpha = ghost.alpha * 0.45;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.roundRect(ghost.x, ghost.y, ghost.w || this.w, ghost.h || this.h, 6);
      ctx.fill();
      ctx.restore();
    }

    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 18) % 2 === 0 && !this.downed) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      this._drawBody(ctx);
      ctx.restore();
    } else {
      this._drawBody(ctx);
    }
  }

  _drawRifle(ctx, x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (Math.cos(angle) < 0) ctx.scale(1, -1);

    // Rear upper arm & muscular forearm gripping stock/handguard
    ctx.fillStyle = this.skinColor;
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(-2, -1, 14, 5, 2);
    ctx.fill();
    ctx.stroke();

    // Rifle stock (tactical polymer)
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-10, -2);
    ctx.lineTo(-2, -3);
    ctx.lineTo(-2, 4);
    ctx.lineTo(-10, 6);
    ctx.closePath();
    ctx.fill();

    // Receiver + upper rail
    ctx.fillStyle = '#334155';
    ctx.fillRect(-2, -4, 20, 7);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, -4, 16, 2);

    // Curved magazine
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(7, 3);
    ctx.lineTo(12, 3);
    ctx.lineTo(14, 11);
    ctx.lineTo(9, 11);
    ctx.closePath();
    ctx.fill();

    // Handguard & heavy barrel + muzzle brake
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(18, -3, 8, 5);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(26, -2, 10, 3);
    ctx.fillStyle = '#475569';
    ctx.fillRect(34, -3, 4, 5);

    if (this.muzzleFlash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(38, -1);
      ctx.lineTo(52, -7);
      ctx.lineTo(46, -1);
      ctx.lineTo(56, 0);
      ctx.lineTo(46, 2);
      ctx.lineTo(50, 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(41, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawBandanaTail(ctx, headX, headY, t) {
    const wave1 = Math.sin(t * 12) * 3.5;
    const wave2 = Math.cos(t * 14) * 5;
    ctx.save();
    ctx.fillStyle = this.bandanaColor;
    ctx.beginPath();
    ctx.moveTo(headX - this.facing * 6, headY + 2);
    ctx.quadraticCurveTo(headX - this.facing * 15, headY + wave1, headX - this.facing * 25, headY + 4 + wave2);
    ctx.lineTo(headX - this.facing * 23, headY + 8 + wave2);
    ctx.quadraticCurveTo(headX - this.facing * 14, headY + 4 + wave1, headX - this.facing * 6, headY + 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawLeg(ctx, hipX, hipY, kneeX, kneeY, footX, footY, dark, hitTint) {
    const pant = hitTint ? '#ffffff' : dark ? '#1f2d24' : this.pantsColor;
    const boot = hitTint ? '#ffffff' : dark ? '#0f172a' : '#1c1917';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Thigh + shin with dark outline
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(footX, footY);
    ctx.stroke();

    ctx.strokeStyle = pant;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(footX, footY);
    ctx.stroke();

    // Knee pad
    ctx.fillStyle = dark ? '#334155' : '#475569';
    ctx.fillRect(kneeX - 3, kneeY - 3, 6, 5);

    // Combat boot
    ctx.fillStyle = boot;
    ctx.beginPath();
    ctx.roundRect(footX - 4, footY - 3, 10, 6, 1.5);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(footX - 3, footY + 1, 9, 2);
  }

  _drawCommandoHead(ctx, headX, headY, hitTint) {
    // Angular jaw/neck
    ctx.fillStyle = hitTint ? '#ffffff' : this.skinColor;
    ctx.fillRect(headX - 3, headY + 9, 6, 5);
    ctx.beginPath();
    ctx.moveTo(headX - 6, headY + 1);
    ctx.lineTo(headX + 6, headY + 1);
    ctx.lineTo(headX + 6 * this.facing, headY + 9);
    ctx.lineTo(headX + 1 * this.facing, headY + 12);
    ctx.lineTo(headX - 6 * this.facing, headY + 9);
    ctx.closePath();
    ctx.fill();

    // Hair
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.moveTo(headX - 7, headY + 2);
    ctx.lineTo(headX - 6, headY - 3);
    ctx.lineTo(headX + 2, headY - 4);
    ctx.lineTo(headX + 7, headY + 1);
    ctx.closePath();
    ctx.fill();

    // Iconic Bandana
    ctx.fillStyle = this.bandanaColor;
    ctx.fillRect(headX - 7, headY, 14, 4);

    // Brow & eye
    ctx.fillStyle = '#090d16';
    ctx.fillRect(headX + this.facing * 2, headY + 5, 3.5, 2);
  }

  _drawBody(ctx) {
    const cx = this.centerX;
    const cy = this.centerY;
    const now = performance.now() * 0.001;
    const hitTint = this.hitFlash > 0;

    ctx.save();

    // Downed visual
    if (this.downed) {
      ctx.translate(cx, this.y + this.h - 10);
      ctx.strokeStyle = '#ffbe0b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -6, 24 + Math.sin(now * 10) * 4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = this.pantsColor;
      ctx.strokeStyle = this.bandanaColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-22, -10, 44, 15, 5);
      ctx.fill();
      ctx.stroke();

      if (this.reviveProgress > 0) {
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, -6, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.reviveProgress);
        ctx.stroke();
      }

      ctx.fillStyle = '#ffbe0b';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`REVIVE ${this.reviveTimer.toFixed(1)}s`, 0, -34);
      ctx.restore();
      return;
    }

    // Shield aura
    if (this.shield > 0) {
      ctx.save();
      ctx.globalAlpha = 0.1 + (this.shield / this.maxShield) * 0.12;
      ctx.strokeStyle = this.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 24, this.crouching ? 18 : 30, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Overdrive aura
    if (this.overdrive >= 100 || this.overdriveFlash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.3;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 26, 32, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Mid-air Tucked Commando Somersault Spin (authentic Contra flip, not a ball!)
    if (!this.grounded && this.dashTimer <= 0) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.spinAngle);

      // Tucked torso
      ctx.fillStyle = hitTint ? '#ffffff' : '#1f2937';
      ctx.beginPath();
      ctx.roundRect(-8, -10, 16, 15, 3);
      ctx.fill();

      // Tucked legs & boots
      this._drawLeg(ctx, -2, 3, 8 * this.facing, 6, 2 * this.facing, 13, false, hitTint);

      // Head + bandana
      this._drawCommandoHead(ctx, 2 * this.facing, -16, hitTint);
      ctx.restore();

      this._drawRifle(ctx, cx, cy, this.aimAngle);
      ctx.restore();
      return;
    }

    // Prone / Crouch Pose
    if (this.crouching) {
      const groundY = this.y + this.h;
      this._drawLeg(ctx, cx - this.facing * 2, groundY - 8, cx - this.facing * 12, groundY - 12, cx - this.facing * 22, groundY - 6, false, hitTint);

      // Prone armored torso
      ctx.fillStyle = hitTint ? '#ffffff' : '#1e293b';
      ctx.beginPath();
      ctx.roundRect(cx - 7, groundY - 17, 19, 11, 2);
      ctx.fill();
      ctx.fillStyle = '#92400e';
      ctx.fillRect(cx - 6, groundY - 9, 16, 3);

      const headX = cx + this.facing * 11;
      const headY = groundY - 24;
      this._drawBandanaTail(ctx, headX, headY, now);
      this._drawCommandoHead(ctx, headX, headY, hitTint);

      this._drawRifle(ctx, cx + this.facing * 6, groundY - 12, this.aimAngle);
      ctx.restore();
      return;
    }

    // Standing / Running Commando (Bill & Lance)
    const speedRatio = Math.min(1, Math.abs(this.vx) / 260);
    const phase = this.walkCycle;
    const stride = Math.sin(phase) * 11 * speedRatio;
    const liftA = Math.max(0, -Math.cos(phase)) * 5 * speedRatio;
    const liftB = Math.max(0, Math.cos(phase)) * 5 * speedRatio;
    const bob = Math.abs(Math.sin(phase)) * 2.5 * speedRatio;

    const hipY = this.y + 30 + bob;
    const footY = this.y + this.h - 3;

    // Back leg (darker for depth)
    this._drawLeg(
      ctx,
      cx - this.facing * 2,
      hipY,
      cx - stride * 0.6 + this.facing * 4,
      hipY + 10 - liftB * 0.5,
      cx - stride,
      footY - liftB,
      true,
      hitTint
    );

    // Front leg
    this._drawLeg(
      ctx,
      cx + this.facing * 2,
      hipY,
      cx + stride * 0.6 + this.facing * 4,
      hipY + 10 - liftA * 0.5,
      cx + stride,
      footY - liftA,
      false,
      hitTint
    );

    // V-tapered muscular torso & tactical vest
    const torsoY = this.y + 13 + bob;
    ctx.fillStyle = hitTint ? '#ffffff' : this.skinColor;
    ctx.beginPath();
    ctx.moveTo(cx - 10, torsoY);
    ctx.lineTo(cx + 10, torsoY);
    ctx.lineTo(cx + 7, torsoY + 18);
    ctx.lineTo(cx - 7, torsoY + 18);
    ctx.closePath();
    ctx.fill();

    // Tactical Kevlar Vest & Ammo Belt
    ctx.fillStyle = hitTint ? '#ffffff' : '#1e293b';
    ctx.beginPath();
    ctx.moveTo(cx - 8, torsoY + 1);
    ctx.lineTo(cx + 8, torsoY + 1);
    ctx.lineTo(cx + 7, torsoY + 15);
    ctx.lineTo(cx - 7, torsoY + 15);
    ctx.closePath();
    ctx.fill();

    // Vest straps & brass belt buckle
    ctx.fillStyle = '#475569';
    ctx.fillRect(cx - 6, torsoY + 1, 3, 14);
    ctx.fillRect(cx + 3, torsoY + 1, 3, 14);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(cx - 8, torsoY + 15, 16, 4);
    ctx.fillStyle = '#f5b700';
    ctx.fillRect(cx - 2, torsoY + 15, 4, 4);

    // Head + Flowing Bandana
    const headX = cx + this.facing * 1;
    const headY = this.y + 2 + bob;
    this._drawBandanaTail(ctx, headX, headY, now + Math.abs(this.vx) * 0.015);
    this._drawCommandoHead(ctx, headX, headY, hitTint);

    // Assault Rifle & Muscular Arm
    this._drawRifle(ctx, cx + this.facing * 2, torsoY + 7, this.aimAngle);

    // Subtle P1 / P2 indicator above head
    ctx.fillStyle = this.color;
    ctx.font = '800 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`P${this.id}`, cx, this.y - 6);

    ctx.restore();
  }
}

// ============================================================================
// ENEMY (Red Falcon Troopers, Steel Turrets, Alien Pods & Crawlers)
// ============================================================================
const ENEMY_CONFIG = {
  trooper: { w: 30, h: 48, hp: 45, speed: 95, score: 100, damage: 14, color: '#ef4444', fireRate: 1.7 },
  sniper: { w: 30, h: 46, hp: 40, speed: 0, score: 150, damage: 22, color: '#f97316', fireRate: 2.3 },
  turret: { w: 42, h: 38, hp: 85, speed: 0, score: 180, damage: 15, color: '#eab308', fireRate: 1.9 },
  drone: { w: 34, h: 28, hp: 50, speed: 130, score: 140, damage: 14, color: '#a855f7', fireRate: 1.8 },
  heavy: { w: 44, h: 58, hp: 150, speed: 55, score: 260, damage: 20, color: '#dc2626', fireRate: 2.1 },
  crawler: { w: 36, h: 26, hp: 38, speed: 185, score: 120, damage: 16, color: '#84cc16', fireRate: 1.4 },
  jetpack: { w: 32, h: 44, hp: 65, speed: 140, score: 170, damage: 15, color: '#ec4899', fireRate: 1.6 },
};

export class Enemy {
  constructor({ x, y, type = 'trooper', patrol = 140 }) {
    const cfg = ENEMY_CONFIG[type] || ENEMY_CONFIG.trooper;
    this.type = type;
    this.x = x;
    this.y = y - cfg.h;
    this.startX = x;
    this.baseY = this.y;
    this.w = cfg.w;
    this.h = cfg.h;
    this.hp = cfg.hp;
    this.maxHp = cfg.hp;
    this.speed = cfg.speed;
    this.scoreValue = cfg.score;
    this.damage = cfg.damage;
    this.color = cfg.color;
    this.fireRate = cfg.fireRate;
    this.patrol = patrol;

    this.vx = this.speed;
    this.vy = 0;
    this.facing = -1;
    this.alive = true;
    this.fireTimer = 0.6 + Math.random() * 1.1;
    this.telegraphTimer = 0;
    this.hitFlash = 0;
    this.animPhase = Math.random() * Math.PI * 2;
    this.aimAngle = Math.PI;
  }

  get centerX() {
    return this.x + this.w * 0.5;
  }

  get centerY() {
    return this.y + this.h * 0.5;
  }

  update(dt, players = [], projectiles = [], particles = [], level = {}) {
    if (!this.alive) return;

    this.animPhase += dt * 4;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);

    let target = null;
    let bestDist = Infinity;
    for (const p of players) {
      if (!p || p.downed || p.lives <= 0) continue;
      const d = dist(this.centerX, this.centerY, p.centerX, p.centerY);
      if (d < bestDist) {
        bestDist = d;
        target = p;
      }
    }

    if (target) {
      this.aimAngle = Math.atan2(target.centerY - this.centerY, target.centerX - this.centerX);
      if (bestDist < 760) {
        this.facing = target.centerX >= this.centerX ? 1 : -1;
      }
    }

    if (this.type === 'trooper' || this.type === 'heavy') {
      if (bestDist > 260 && bestDist < 760 && target) {
        this.vx = this.facing * this.speed;
      } else if (bestDist >= 760) {
        if (this.x > this.startX + this.patrol) this.vx = -this.speed;
        else if (this.x < this.startX - this.patrol) this.vx = this.speed;
      } else {
        this.vx = 0;
      }
      this.x += this.vx * dt;
    } else if (this.type === 'crawler') {
      if (target && bestDist < 680) {
        this.vx = this.facing * this.speed;
        this.x += this.vx * dt;
      }
      if (target && rectsOverlap(this.x, this.y, this.w, this.h, target.x, target.y, target.w, target.h)) {
        target.takeDamage(this.damage, particles, null);
      }
    } else if (this.type === 'drone' || this.type === 'jetpack') {
      if (target && bestDist < 780) {
        const desiredX = target.centerX + (this.centerX < target.centerX ? -220 : 220);
        const dir = desiredX > this.centerX ? 1 : -1;
        if (Math.abs(desiredX - this.centerX) > 30) {
          this.x += dir * this.speed * dt;
        }
      }
      this.y = this.baseY + Math.sin(this.animPhase) * (this.type === 'drone' ? 22 : 16);
    }

    if (level && level.length) {
      this.x = clamp(this.x, 20, level.length - this.w - 20);
    }

    if (target && bestDist < 720 && this.type !== 'crawler') {
      if (this.telegraphTimer > 0) {
        this.telegraphTimer -= dt;
        if (this.telegraphTimer <= 0) {
          this._fire(projectiles, target);
          this.fireTimer = this.fireRate;
        }
      } else {
        this.fireTimer -= dt;
        if (this.fireTimer <= 0) {
          this.telegraphTimer = this.type === 'sniper' ? 0.55 : 0.28;
        }
      }
    }
  }

  _fire(projectiles, target) {
    if (!projectiles || !target) return;
    const angle = this.aimAngle;
    if (this.type === 'turret') {
      for (const off of [-0.15, 0, 0.15]) {
        const a = angle + off;
        projectiles.push(
          new Projectile({
            x: this.centerX + Math.cos(a) * 18,
            y: this.centerY + Math.sin(a) * 18,
            vx: Math.cos(a) * 340,
            vy: Math.sin(a) * 340,
            radius: 5,
            damage: this.damage,
            owner: 'enemy',
            color: '#facc15',
            life: 2.2,
          })
        );
      }
    } else if (this.type === 'heavy') {
      for (const off of [-0.22, 0, 0.22]) {
        const a = angle + off;
        projectiles.push(
          new Projectile({
            x: this.centerX + Math.cos(a) * 20,
            y: this.centerY + Math.sin(a) * 20,
            vx: Math.cos(a) * 320,
            vy: Math.sin(a) * 320,
            radius: 7,
            damage: this.damage,
            owner: 'enemy',
            color: '#ff5252',
            life: 2.4,
          })
        );
      }
    } else if (this.type === 'sniper') {
      projectiles.push(
        new Projectile({
          x: this.centerX + Math.cos(angle) * 20,
          y: this.centerY + Math.sin(angle) * 20,
          vx: Math.cos(angle) * 620,
          vy: Math.sin(angle) * 620,
          radius: 4.5,
          damage: this.damage,
          owner: 'enemy',
          color: '#ff9100',
          weaponType: 'laser',
          life: 1.8,
        })
      );
    } else {
      const spd = this.type === 'drone' ? 330 : 370;
      projectiles.push(
        new Projectile({
          x: this.centerX + Math.cos(angle) * 16,
          y: this.centerY + Math.sin(angle) * 16,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          radius: 5,
          damage: this.damage,
          owner: 'enemy',
          color: this.color,
          life: 2.2,
        })
      );
    }
  }

  takeDamage(amount, particles, floatingTexts, attacker) {
    if (!this.alive) return false;
    this.hp -= amount;
    this.hitFlash = 0.12;

    if (particles) {
      particles.push(
        new Particle({
          x: this.centerX + (Math.random() - 0.5) * 14,
          y: this.centerY + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 120,
          vy: -40 - Math.random() * 60,
          size: 3,
          color: '#ffffff',
          life: 0.2,
        })
      );
    }

    if (floatingTexts) {
      floatingTexts.push(new FloatingText(this.centerX, this.y - 6, Math.round(amount), '#f8fafc', 13, 0.55));
    }

    if (attacker) {
      attacker.overdrive = Math.min(100, attacker.overdrive + amount * 0.14);
    }

    if (this.hp <= 0) {
      this.alive = false;
      audio.playExplosion(this.type === 'heavy' ? 'lg' : 'sm');
      if (particles) {
        spawnExplosion(particles, this.centerX, this.centerY, this.color, this.type === 'heavy' ? 24 : 14, 240);
      }
      if (attacker) {
        attacker.score += this.scoreValue;
        attacker.kills += 1;
        attacker.combo += 1;
        attacker.comboTimer = 3.0;
        attacker.overdrive = Math.min(100, attacker.overdrive + 8);
      }
      return true;
    }
    return false;
  }

  draw(ctx) {
    if (!this.alive) return;
    ctx.save();

    const flash = this.hitFlash > 0;
    const cx = this.centerX;
    const cy = this.centerY;

    if (this.telegraphTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = this.type === 'sniper' ? 'rgba(255, 80, 0, 0.85)' : 'rgba(255, 220, 80, 0.55)';
      ctx.lineWidth = this.type === 'sniper' ? 2 : 1.5;
      if (this.type === 'sniper') {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(this.aimAngle) * 520, cy + Math.sin(this.aimAngle) * 520);
        ctx.stroke();
      }
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(this.aimAngle) * 14, cy + Math.sin(this.aimAngle) * 14, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (this.type === 'turret') {
      // Riveted steel bunker turret
      ctx.fillStyle = flash ? '#ffffff' : '#475569';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.x + 4, this.y + this.h);
      ctx.lineTo(this.x + 10, this.y + 14);
      ctx.lineTo(this.x + this.w - 10, this.y + 14);
      ctx.lineTo(this.x + this.w - 4, this.y + this.h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, this.y + 15);
      ctx.rotate(this.aimAngle);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, -4, 24, 8);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(16, -3, 10, 6);
      ctx.fillStyle = flash ? '#ffffff' : '#64748b';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (this.type === 'drone') {
      // Alien Cyber-Pod
      ctx.fillStyle = flash ? '#ffffff' : '#312e81';
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 17, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Mandibles
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(cx - 12, cy + 8, 5, 7);
      ctx.fillRect(cx + 7, cy + 8, 5, 7);
      // Central glowing alien eye
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.type === 'crawler') {
      // Bio-Alien Runner
      ctx.fillStyle = flash ? '#ffffff' : '#365314';
      ctx.strokeStyle = '#84cc16';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, this.w * 0.48, this.h * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Claws
      ctx.strokeStyle = '#bef264';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy + 6);
      ctx.lineTo(cx - 14, this.y + this.h);
      ctx.moveTo(cx + 10, cy + 6);
      ctx.lineTo(cx + 14, this.y + this.h);
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(cx + this.facing * 9, cy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Red Falcon Soldier / Heavy Exo / Sniper / Jetpack
      const stride = Math.abs(this.vx) > 5 ? Math.sin(this.animPhase * 2) * 5 : 0;
      ctx.strokeStyle = flash ? '#ffffff' : '#334155';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 4, this.y + this.h - 14);
      ctx.lineTo(cx - 5 - stride, this.y + this.h - 2);
      ctx.moveTo(cx + 4, this.y + this.h - 14);
      ctx.lineTo(cx + 5 + stride, this.y + this.h - 2);
      ctx.stroke();

      // Armor torso
      ctx.fillStyle = flash ? '#ffffff' : this.type === 'heavy' ? '#7f1d1d' : '#991b1b';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(this.x + 4, this.y + 12, this.w - 8, this.h - 24, 4);
      ctx.fill();
      ctx.stroke();

      // Helmet
      ctx.fillStyle = flash ? '#ffffff' : '#475569';
      ctx.beginPath();
      ctx.roundRect(this.x + 6, this.y, this.w - 12, 14, 4);
      ctx.fill();
      ctx.stroke();

      // Visor
      ctx.fillStyle = this.type === 'sniper' ? '#facc15' : '#ef4444';
      ctx.fillRect(this.facing === 1 ? cx : cx - 8, this.y + 4, 8, 4);

      // Rifle
      ctx.save();
      ctx.translate(cx, this.y + 20);
      ctx.rotate(this.aimAngle);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, -2.5, 20, 5);
      ctx.restore();

      if (this.type === 'jetpack') {
        ctx.fillStyle = '#64748b';
        ctx.fillRect(cx - this.facing * 12, this.y + 12, 6, 16);
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(cx - this.facing * 9, this.y + 32, 4 + Math.random() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (this.hp < this.maxHp) {
      const bw = this.w + 4;
      const ratio = clamp(this.hp / this.maxHp, 0, 1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
      ctx.fillRect(this.x - 2, this.y - 10, bw, 5);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(this.x - 2, this.y - 10, bw * ratio, 5);
    }

    ctx.restore();
  }
}

// ============================================================================
// BOSS (All 10 Galuga Sector Bosses — Multi-part Contra Fortresses & Mechs)
// ============================================================================
export class Boss {
  constructor(cfg = {}) {
    this.name = cfg.name || 'Iron Bastion';
    this.title = cfg.title || 'Sector Guardian';
    this.type = cfg.type || 'iron_bastion';
    this.color = cfg.color || '#ef4444';
    this.hp = cfg.hp || 1800;
    this.maxHp = this.hp;
    this.phases = cfg.phases || 3;

    this.w = this.type === 'iron_bastion' ? 148 : 128;
    this.h = this.type === 'iron_bastion' ? 210 : 152;
    this.x = (cfg.x || 3200) - this.w * 0.5;
    this.y = (cfg.y || 400) - this.h * 0.5;
    this.anchorX = this.x;
    this.anchorY = this.y;

    this.vx = 0;
    this.vy = 0;
    this.active = false;
    this.alive = true;
    this.currentPhase = 1;
    this.hitFlash = 0;
    this.attackTimer = 1.4;
    this.telegraphTimer = 0;
    this.patternIndex = 0;
    this.animTime = 0;
  }

  get centerX() {
    return this.x + this.w * 0.5;
  }

  get centerY() {
    return this.y + this.h * 0.5;
  }

  update(dt, players = [], projectiles = [], enemies = [], particles = [], floatingTexts = null, level = {}) {
    if (!this.alive || !this.active) return;

    this.animTime += dt;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);

    const hpRatio = this.hp / this.maxHp;
    const nextPhase = hpRatio <= 0.33 && this.phases >= 3 ? 3 : hpRatio <= 0.66 && this.phases >= 2 ? 2 : 1;
    if (nextPhase > this.currentPhase) {
      this.currentPhase = nextPhase;
      spawnExplosion(particles, this.centerX, this.centerY, this.color, 28, 320);
      if (floatingTexts) {
        floatingTexts.push(new FloatingText(this.centerX, this.y - 20, `PHASE ${this.currentPhase}!`, '#facc15', 18, 1.3));
      }
    }

    const mobileTypes = new Set([
      'valkyrie_red',
      'aegis_core',
      'hive_queen',
      'shadow_commander',
      'red_falcon_overmind',
      'goliath_x',
    ]);
    if (mobileTypes.has(this.type)) {
      const speedMult = 1 + (this.currentPhase - 1) * 0.25;
      if (this.type === 'valkyrie_red' || this.type === 'shadow_commander') {
        this.x = this.anchorX + Math.sin(this.animTime * 1.1 * speedMult) * 180;
        this.y = this.anchorY + Math.cos(this.animTime * 1.7 * speedMult) * 45;
      } else {
        this.x = this.anchorX + Math.sin(this.animTime * 0.8 * speedMult) * 90;
        this.y = this.anchorY + Math.sin(this.animTime * 1.6 * speedMult) * 28;
      }
    }

    let target = null;
    let bestDist = Infinity;
    for (const p of players) {
      if (!p || p.downed || p.lives <= 0) continue;
      const d = dist(this.centerX, this.centerY, p.centerX, p.centerY);
      if (d < bestDist) {
        bestDist = d;
        target = p;
      }
    }

    if (!target) return;

    const cadence = Math.max(0.75, 1.65 - (this.currentPhase - 1) * 0.3);
    if (this.telegraphTimer > 0) {
      this.telegraphTimer -= dt;
      if (this.telegraphTimer <= 0) {
        this._executeAttack(target, projectiles, enemies, particles, level);
        this.attackTimer = cadence;
      }
    } else {
      this.attackTimer -= dt;
      if (this.attackTimer <= 0) {
        this.telegraphTimer = 0.38;
      }
    }
  }

  _executeAttack(target, projectiles, enemies, particles, level) {
    const pattern = this.patternIndex % 4;
    this.patternIndex++;
    const baseAngle = Math.atan2(target.centerY - this.centerY, target.centerX - this.centerX);

    if (pattern === 0) {
      const count = 3 + this.currentPhase * 2;
      const arc = 0.75;
      for (let i = 0; i < count; i++) {
        const off = -arc * 0.5 + (arc * i) / (count - 1);
        const a = baseAngle + off;
        projectiles.push(
          new Projectile({
            x: this.centerX,
            y: this.centerY,
            vx: Math.cos(a) * 360,
            vy: Math.sin(a) * 360,
            radius: 7,
            damage: 18,
            owner: 'enemy',
            color: this.color,
            life: 2.8,
          })
        );
      }
    } else if (pattern === 1) {
      const spokes = 8 + this.currentPhase * 3;
      const offset = this.animTime;
      for (let i = 0; i < spokes; i++) {
        const a = offset + (i / spokes) * Math.PI * 2;
        projectiles.push(
          new Projectile({
            x: this.centerX,
            y: this.centerY,
            vx: Math.cos(a) * 290,
            vy: Math.sin(a) * 290,
            radius: 6,
            damage: 16,
            owner: 'enemy',
            color: '#facc15',
            life: 3.0,
          })
        );
      }
    } else if (pattern === 2) {
      const missiles = this.currentPhase + 1;
      for (let i = 0; i < missiles; i++) {
        const a = baseAngle + (i - (missiles - 1) * 0.5) * 0.45;
        projectiles.push(
          new Projectile({
            x: this.centerX,
            y: this.centerY - 20,
            vx: Math.cos(a) * 280,
            vy: Math.sin(a) * 280,
            radius: 7,
            damage: 20,
            owner: 'enemy',
            color: '#ff3d00',
            weaponType: 'missile',
            homing: true,
            turnRate: 2.4,
            life: 2.6,
          })
        );
      }
    } else {
      for (const off of [-0.08, 0, 0.08]) {
        const a = baseAngle + off;
        projectiles.push(
          new Projectile({
            x: this.centerX,
            y: this.centerY,
            vx: Math.cos(a) * 520,
            vy: Math.sin(a) * 520,
            radius: 6,
            damage: 20,
            owner: 'enemy',
            color: this.color,
            weaponType: 'laser',
            life: 2.2,
          })
        );
      }

      if (enemies && enemies.filter((e) => e.alive).length < 3) {
        const spawnType =
          this.type === 'hive_queen' || this.type === 'chimera_07'
            ? 'crawler'
            : this.type === 'valkyrie_red' || this.type === 'red_falcon_overmind'
              ? 'drone'
              : 'trooper';
        const groundY = (level && level.groundY) || 560;
        enemies.push(
          new Enemy({
            x: this.centerX - 60,
            y: spawnType === 'drone' ? this.y + 40 : groundY,
            type: spawnType,
          })
        );
      }
    }
  }

  takeDamage(amount, particles, floatingTexts, attacker) {
    if (!this.alive || !this.active) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlash = 0.08;

    if (particles && Math.random() < 0.45) {
      particles.push(
        new Particle({
          x: this.centerX + (Math.random() - 0.5) * this.w * 0.7,
          y: this.centerY + (Math.random() - 0.5) * this.h * 0.7,
          vx: (Math.random() - 0.5) * 140,
          vy: (Math.random() - 0.5) * 140,
          size: 3.5,
          color: '#ffffff',
          life: 0.22,
        })
      );
    }

    if (floatingTexts && Math.random() < 0.4) {
      floatingTexts.push(
        new FloatingText(
          this.centerX + (Math.random() - 0.5) * 50,
          this.y + 10,
          Math.round(amount),
          '#fde047',
          14,
          0.55
        )
      );
    }

    if (attacker) {
      attacker.overdrive = Math.min(100, attacker.overdrive + amount * 0.09);
    }

    if (this.hp <= 0) {
      this.alive = false;
      audio.playExplosion('lg');
      if (particles) {
        for (let i = 0; i < 4; i++) {
          spawnExplosion(
            particles,
            this.centerX + (Math.random() - 0.5) * 80,
            this.centerY + (Math.random() - 0.5) * 80,
            i % 2 === 0 ? this.color : '#facc15',
            26,
            340
          );
        }
      }
      if (attacker) {
        attacker.score += 2500;
        attacker.kills += 1;
      }
      return true;
    }
    return false;
  }

  draw(ctx) {
    if (!this.alive) return;
    ctx.save();
    const cx = this.centerX;
    const cy = this.centerY;
    const flash = this.hitFlash > 0;

    if (this.telegraphTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 78 + Math.sin(this.animTime * 30) * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (this.type === 'iron_bastion') {
      // Classic Stage 1 Contra Fortress Defense Wall!
      ctx.fillStyle = flash ? '#ffffff' : '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.fillRect(this.x + 12, this.y, this.w - 12, this.h);
      ctx.strokeRect(this.x + 12, this.y, this.w - 12, this.h);

      // Steel armor bands & rivets
      ctx.fillStyle = '#475569';
      ctx.fillRect(this.x + 16, this.y + 12, this.w - 20, 26);
      ctx.fillRect(this.x + 16, this.y + this.h - 40, this.w - 20, 28);

      // Upper Sniper Hatch
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(this.x + 2, this.y + 18, 22, 24);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(this.x + 6, this.y + 26, 8, 6);

      // Twin Heavy Wall Cannons
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(this.x - 16, this.y + 62, 42, 14);
      ctx.fillRect(this.x - 16, this.y + 92, 42, 14);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(this.x - 20, this.y + 65, 10, 8);
      ctx.fillRect(this.x - 20, this.y + 95, 10, 8);

      // Armored Core Housing
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(this.x + 48, cy + 20, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Pulsing Reactor Core
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(this.x + 48, cy + 20, 16 + Math.sin(this.animTime * 8) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(this.x + 48, cy + 20, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      return;
    }

    ctx.fillStyle = flash ? '#ffffff' : '#1e293b';
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 3;

    if (this.type === 'aegis_core' || this.type === 'red_falcon_overmind') {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + this.animTime * 0.5;
        const r = i % 2 === 0 ? 64 : 48;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      for (let i = 0; i < 3; i++) {
        const a = this.animTime * 2 + (i * Math.PI * 2) / 3;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 78, cy + Math.sin(a) * 78, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (this.type === 'valkyrie_red') {
      ctx.beginPath();
      ctx.moveTo(cx - 72, cy);
      ctx.lineTo(cx - 18, cy - 42);
      ctx.lineTo(cx + 68, cy - 16);
      ctx.lineTo(cx + 68, cy + 16);
      ctx.lineTo(cx - 18, cy + 42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (this.type === 'hive_queen' || this.type === 'chimera_07') {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 70, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 18, cy + 52);
        ctx.quadraticCurveTo(cx + i * 28, cy + 84, cx + i * 14, cy + 92);
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.roundRect(this.x + 6, this.y + 8, this.w - 12, this.h - 16, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#334155';
      ctx.fillRect(this.x - 10, this.y + 24, 24, 30);
      ctx.fillRect(this.x + this.w - 14, this.y + 24, 24, 30);
    }

    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(cx, cy, 18 + Math.sin(this.animTime * 6) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
