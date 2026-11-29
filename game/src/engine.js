// Ember Clash — engine. Physics, combat, projectiles, the CPU opponent and
// the match/round flow. One frame at a time, 60fps, fully deterministic
// given the same inputs (no Math.random in combat; particles may vary).
import {
  W, GROUND_Y, GRAVITY, WALK_SPEED, JUMP_V, FIGHTER_W, FIGHTER_H,
  ROUND_TIME, ROUNDS_TO_WIN, MAX_HP, MAX_METER, SPECIAL_COST,
  MOVES, PROJECTILE_SPEED, PROJECTILE_R,
} from './config.js';
import { gainMeter } from './fighters.js';

export const ARENA_LEFT = 90;
export const ARENA_RIGHT = W - 90;

export class Engine {
  constructor(sound) {
    this.sound = sound;
    this.p1 = null;
    this.p2 = null;
    this.projectiles = [];
    this.particles = [];
    this.floaters = []; // damage numbers / announcements
    this.shake = 0;
    this.slowmo = 0; // frames of half-speed after a KO
    this.timer = ROUND_TIME * 60;
    this.round = 1;
    this.phase = 'intro'; // intro | fight | roundEnd | matchEnd
    this.phaseT = 0;
    this.announce = '';
    this.winner = null;
    this.hitStop = 0; // freeze frames on a clean hit
    this.onEvent = null; // (name, data) — sound hooks, set by main.js
  }

  startMatch(p1, p2) {
    this.p1 = p1; this.p2 = p2;
    this.projectiles = []; this.particles = []; this.floaters = [];
    this.round = 1; this.winner = null;
    this.startRound();
  }

  startRound() {
    const { p1, p2 } = this;
    p1.x = 380; p2.x = W - 380;
    p1.facing = 1; p2.facing = -1;
    for (const f of [p1, p2]) {
      f.y = 0; f.vx = 0; f.vy = 0; f.hp = MAX_HP;
      f.state = 'idle'; f.stateT = 0; f.move = null; f.onGround = true;
      f.blocking = false; f.flash = 0; f.koFall = 0;
    }
    this.timer = ROUND_TIME * 60;
    this.phase = 'intro'; this.phaseT = 0;
    this.announce = `ROUND ${this.round}`;
    this.emit('bell');
  }

  emit(name, data) { if (this.onEvent) this.onEvent(name, data); }

  // ---- per-frame update -------------------------------------------------
  update(input, cpu) {
    this.phaseT++;
    this.updateParticles();
    if (this.shake > 0) this.shake *= 0.85;
    if (this.shake < 0.3) this.shake = 0;

    if (this.phase === 'intro') {
      this.updateFighterIdle(this.p1);
      this.updateFighterIdle(this.p2);
      if (this.phaseT === 50) this.announce = 'FIGHT!';
      if (this.phaseT > 70) { this.phase = 'fight'; this.announce = ''; }
      return;
    }
    if (this.phase === 'roundEnd' || this.phase === 'matchEnd') {
      this.updateFighterIdle(this.p1);
      this.updateFighterIdle(this.p2);
      if (this.slowmo > 0) this.slowmo--;
      return;
    }

    // fight phase
    if (this.hitStop > 0) { this.hitStop--; return; }
    if (this.timer > 0) {
      this.timer--;
      if (this.timer === 0) this.timeUp();
    }
    this.updateFighter(this.p1, input, this.p2, null);
    if (cpu) this.updateCpu(this.p2, this.p1);
    else this.updateFighter(this.p2, input, this.p1, null);
    this.faceEachOther();
    this.separateBodies();
    this.updateProjectiles();
  }

  updateFighterIdle(f) {
    f.stateT++;
    if (f.state === 'ko') { if (f.koFall < 1) f.koFall = Math.min(1, f.koFall + 0.05); return; }
    if (f.state === 'win') { f.stateT++; return; }
    f.state = 'idle';
    if (f.y !== 0) { f.y = 0; f.vy = 0; f.onGround = true; }
  }

  faceEachOther() {
    const { p1, p2 } = this;
    if (p1.state !== 'ko' && p2.state !== 'ko') {
      p1.facing = p2.x >= p1.x ? 1 : -1;
      p2.facing = p1.x >= p2.x ? 1 : -1;
    }
  }

  separateBodies() {
    const { p1, p2 } = this;
    const min = FIGHTER_W * 0.85;
    const d = p2.x - p1.x;
    if (Math.abs(d) < min) {
      const push = (min - Math.abs(d)) / 2;
      const dir = d >= 0 ? 1 : -1;
      p1.x = Math.max(ARENA_LEFT, p1.x - push * dir);
      p2.x = Math.min(ARENA_RIGHT, p2.x + push * dir);
    }
  }

  // input: {left, right, jump, block, jab, kick, special} booleans + hits
  updateFighter(f, input, foe, _unused) {
    const keys = input;
    f.stateT++;
    if (f.flash > 0) f.flash--;
    // gravity + landing
    if (!f.onGround) {
      f.vy += GRAVITY;
      f.y += f.vy;
      if (f.y >= 0) {
        f.y = 0; f.vy = 0; f.onGround = true;
        this.dust(f.x, GROUND_Y);
        if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; }
      }
    }
    // stun states count down on their own
    if (f.state === 'hit' || f.state === 'blockstun') {
      if (f.stateT > (f.stunT ?? 12)) { f.state = 'idle'; f.stateT = 0; }
      f.x += f.vx; f.vx *= 0.8;
      f.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f.x));
      return;
    }
    if (f.state === 'attack') {
      f.moveT++;
      const mv = MOVES[f.move];
      const total = mv.startup + mv.active + mv.recover;
      if (f.move === 'special' && f.moveT === mv.startup && !f.projSpawned) {
        f.projSpawned = true;
        this.spawnProjectile(f);
      }
      if (f.moveT >= mv.startup && f.moveT < mv.startup + mv.active && !f.moveHit) {
        this.tryHit(f, foe, mv);
      }
      if (f.moveT >= total) { f.state = 'idle'; f.stateT = 0; f.move = null; }
      return;
    }

    // grounded control
    const left = keys.left, right = keys.right;
    f.blocking = false;
    if (keys.block && f.onGround) {
      f.state = 'block'; f.blocking = true; f.vx = 0;
    } else if (keys.jab) this.startMove(f, 'jab');
    else if (keys.kick) this.startMove(f, 'kick');
    else if (keys.special) this.startMove(f, 'special');
    else if (keys.jump && f.onGround) {
      f.vy = JUMP_V; f.onGround = false; f.state = 'jump'; f.stateT = 0;
      this.emit('jump');
    } else if ((left || right) && f.onGround) {
      f.state = 'walk';
      f.walkPhase += 0.25;
      const dir = left ? -1 : 1;
      f.x += dir * WALK_SPEED;
      f.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f.x));
    } else if (f.onGround) {
      f.state = 'idle';
    }
  }

  startMove(f, moveId) {
    const mv = MOVES[moveId];
    if (moveId === 'special') {
      if (f.meter < SPECIAL_COST) { this.emit('deny'); return; }
      f.meter -= SPECIAL_COST;
      this.emit('special');
    } else {
      this.emit(moveId === 'jab' ? 'jab' : 'kick');
    }
    f.state = 'attack'; f.stateT = 0; f.move = moveId; f.moveT = 0; f.moveHit = false; f.projSpawned = false;
  }

  tryHit(att, def, mv) {
    const front = att.x + att.facing * (FIGHTER_W / 2);
    // The defender's edge nearest the attacker: facing points at the attacker.
    const defFront = def.x + def.facing * (FIGHTER_W / 2);
    const gap = att.facing === 1 ? defFront - front : front - defFront;
    const inAir = !att.onGround;
    const verticalOk = Math.abs(att.y - def.y) < 110 || inAir;
    if (gap <= mv.range && gap > -FIGHTER_W && verticalOk && def.state !== 'ko') {
      att.moveHit = true;
      this.applyHit(att, def, mv, gap);
    }
  }

  applyHit(att, def, mv, gap) {
    // Blocked when the defender is in block stance, grounded, and facing
    // the attacker (facing points toward the attacker).
    const blocked = def.blocking && def.state === 'block' && def.onGround
      && Math.sign(att.x - def.x) === def.facing;
    const dmg = blocked ? 1 : mv.damage;
    def.hp = Math.max(0, def.hp - dmg);
    def.flash = 5;
    gainMeter(att, mv.meter);
    gainMeter(def, Math.floor(mv.meter / 2));
    const kx = att.facing * (blocked ? mv.knockback * 0.4 : mv.knockback);
    if (blocked) {
      def.state = 'blockstun'; def.stateT = 0; def.stunT = mv.blockstun;
      def.vx = kx * 0.4;
      this.emit('block');
      this.sparks(def.x - def.facing * 20, GROUND_Y - 90, '#cfe8ff', 6);
    } else {
      def.state = 'hit'; def.stateT = 0; def.stunT = mv.hitstun;
      def.vx = kx;
      this.emit('hit');
      this.hitStop = 4;
      this.shake = Math.max(this.shake, 6);
      this.sparks(def.x, GROUND_Y - 95, att.def.accent, 14);
      this.floaters.push({ x: def.x, y: GROUND_Y - 170, text: `-${dmg}`, t: 0, color: '#ffd23d' });
    }
    if (def.hp <= 0) this.knockout(att, def);
  }

  knockout(winner, loser) {
    loser.state = 'ko'; loser.stateT = 0; loser.hp = 0;
    loser.vx = winner.facing * 8;
    winner.rounds++;
    this.emit('ko');
    this.shake = 14;
    this.slowmo = 40;
    this.burst(loser.x, GROUND_Y - 80, winner.def.accent, 30);
    if (winner.rounds >= ROUNDS_TO_WIN) {
      this.phase = 'matchEnd'; this.phaseT = 0;
      this.winner = winner;
      winner.state = 'win'; winner.stateT = 0;
      this.announce = `${winner.def.name} WINS!`;
    } else {
      this.phase = 'roundEnd'; this.phaseT = 0;
      this.announce = 'K.O.!';
    }
    // roundEnd auto-advances in main.js via phaseT
  }

  timeUp() {
    const { p1, p2 } = this;
    const winner = p1.hp === p2.hp ? (p1.x < p2.x ? p1 : p2) : (p1.hp > p2.hp ? p1 : p2);
    const loser = winner === p1 ? p2 : p1;
    winner.rounds++;
    loser.hp = Math.max(loser.hp, 0);
    this.emit('bell');
    if (winner.rounds >= ROUNDS_TO_WIN) {
      this.phase = 'matchEnd'; this.phaseT = 0;
      this.winner = winner; winner.state = 'win'; winner.stateT = 0;
      this.announce = `${winner.def.name} WINS!`;
    } else {
      this.phase = 'roundEnd'; this.phaseT = 0;
      this.announce = 'TIME UP!';
    }
  }

  nextRound() {
    if (this.phase === 'matchEnd') return false;
    this.round++;
    this.startRound();
    return true;
  }

  // ---- projectiles ------------------------------------------------------
  spawnProjectile(f) {
    this.projectiles.push({
      x: f.x + f.facing * 55, y: GROUND_Y - 95, vx: f.facing * PROJECTILE_SPEED,
      owner: f, color: f.def.specialColor, r: PROJECTILE_R, t: 0,
    });
  }

  updateProjectiles() {
    for (const pr of this.projectiles) {
      pr.t++;
      pr.x += pr.vx;
      if (Math.random() < 0.6) this.particles.push({ x: pr.x, y: pr.y + (Math.random() - 0.5) * 20, vx: -pr.vx * 0.2, vy: (Math.random() - 0.5) * 1.5, life: 18, max: 18, size: 4 + Math.random() * 4, color: pr.color });
    }
    // projectile vs fighter
    for (const pr of this.projectiles) {
      const foe = pr.owner === this.p1 ? this.p2 : this.p1;
      if (foe.state !== 'ko' && Math.abs(pr.x - foe.x) < FIGHTER_W / 2 + pr.r && Math.abs((GROUND_Y - 95) - (GROUND_Y + foe.y - 66)) < 80) {
        const mv = MOVES.special;
        this.applyHit(pr.owner, foe, mv, 0);
        pr.dead = true;
        this.burst(pr.x, pr.y, pr.color, 16);
      }
      if (pr.x < 40 || pr.x > W - 40) pr.dead = true;
    }
    // projectile vs projectile: they cancel in a burst
    for (let i = 0; i < this.projectiles.length; i++) {
      for (let j = i + 1; j < this.projectiles.length; j++) {
        const a = this.projectiles[i], b = this.projectiles[j];
        if (!a.dead && !b.dead && Math.abs(a.x - b.x) < 30 && Math.abs(a.y - b.y) < 30) {
          a.dead = b.dead = true;
          this.burst((a.x + b.x) / 2, (a.y + b.y) / 2, '#ffffff', 22);
          this.shake = Math.max(this.shake, 8);
          this.emit('clash');
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead);
  }

  // ---- CPU opponent -----------------------------------------------------
  updateCpu(f, foe) {
    // A simple but fair brain: approach, strike in range, block sometimes,
    // jump rarely, throw a special when the meter is full.
    const dist = Math.abs(foe.x - f.x);
    const keys = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
    const r = Math.random();
    if (f.state === 'attack' || f.state === 'hit' || f.state === 'blockstun' || f.state === 'block') {
      this.updateFighter(f, keys, foe, null);
      return;
    }
    const toward = foe.x > f.x ? 'right' : 'left';
    if (foe.state === 'attack' && dist < 200 && r < 0.3) keys.block = true;
    else if (dist > MOVES.kick.range) keys[toward] = true;
    else if (dist <= MOVES.kick.range) {
      if (f.meter >= SPECIAL_COST && r < 0.25) keys.special = true;
      else if (r < 0.45) keys.kick = true;
      else if (r < 0.75) keys.jab = true;
      else keys.block = true;
    }
    if (r < 0.03 && f.onGround) keys.jump = true;
    this.updateFighter(f, keys, foe, null);
  }

  // ---- particles ----------------------------------------------------------
  sparks(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 5;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life: 16 + Math.random() * 10, max: 26, size: 3 + Math.random() * 4, color });
    }
  }
  burst(x, y, color, n) { this.sparks(x, y, color, n); this.sparks(x, y, '#ffffff', Math.floor(n / 2)); }
  dust(x, y) {
    for (let i = 0; i < 6; i++) {
      this.particles.push({ x: x + (Math.random() - 0.5) * 40, y: y - 4, vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 1.5, life: 14, max: 14, size: 3 + Math.random() * 3, color: '#b99b78' });
    }
  }
  updateParticles() {
    for (const p of this.particles) { p.x += p.vx; p.y += p.vy; p.vy += 0.15; p.life--; }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const fl of this.floaters) { fl.y -= 1.2; fl.t++; }
    this.floaters = this.floaters.filter((fl) => fl.t < 45);
  }
}
