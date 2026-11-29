// Ember Clash — render. Every pixel is drawn with Canvas 2D from code:
// the dusk bridge arena, two spirit fighters with procedural poses, hit
// sparks, embers and snow, and the full HUD. No images, no fonts loaded.
import { W, H, GROUND_Y, COLORS, FIGHTERS } from './config.js';

const TAU = Math.PI * 2;

export class Renderer {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.dispHp = { p1: 100, p2: 100 };
    this.dispMeter = { p1: 0, p2: 0 };
    this.time = 0;
    this.buttons = []; // {id, x, y, w, h} for the title screen
    // deterministic stars and lanterns so screenshots are stable
    this.stars = [];
    let s = 12345;
    const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let i = 0; i < 90; i++) this.stars.push({ x: rnd() * W, y: rnd() * 260, r: 0.6 + rnd() * 1.6, tw: rnd() * TAU });
    this.lanterns = [180, 420, 700, 950, 1160].map((x, i) => ({ x, y: 96 + (i % 2) * 26, sway: rnd() * TAU }));
  }

  // ---- frame ------------------------------------------------------------
  draw(game) {
    const { ctx } = this;
    this.time++;
    ctx.save();
    if (game.engine.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * game.engine.shake, (Math.random() - 0.5) * game.engine.shake);
    }
    this.drawSky();
    this.drawArena();
    if (game.screen === 'title') {
      this.drawTitleFighters(game);
      this.drawTitle(game);
    } else {
      this.drawFighter(game.engine.p2, game);
      this.drawFighter(game.engine.p1, game);
      this.drawProjectiles(game.engine);
      this.drawParticles(game.engine);
      this.drawFloaters(game.engine);
      this.drawHud(game);
      if (game.screen === 'howto') this.drawHowTo(game);
      if (game.screen === 'matchEnd') this.drawMatchEnd(game);
      if (game.engine.announce && game.engine.phase !== 'matchEnd') this.drawAnnounce(game.engine.announce, game.engine.phaseT);
    }
    ctx.restore();
  }

  // ---- background ---------------------------------------------------------
  drawSky() {
    const { ctx } = this;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, COLORS.skyTop);
    g.addColorStop(0.45, COLORS.skyMid);
    g.addColorStop(0.75, COLORS.skyLow);
    g.addColorStop(1, '#2a1a2e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // stars
    for (const st of this.stars) {
      ctx.globalAlpha = 0.4 + 0.4 * Math.sin(this.time * 0.02 + st.tw);
      ctx.fillStyle = '#fff8e0';
      ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // moon with glow
    const mg = ctx.createRadialGradient(1050, 110, 10, 1050, 110, 120);
    mg.addColorStop(0, 'rgba(255,233,176,0.9)');
    mg.addColorStop(0.35, 'rgba(255,233,176,0.25)');
    mg.addColorStop(1, 'rgba(255,233,176,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(920, 0, 260, 240);
    ctx.fillStyle = COLORS.moon;
    ctx.beginPath(); ctx.arc(1050, 110, 52, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(214,178,110,0.5)';
    ctx.beginPath(); ctx.arc(1032, 96, 10, 0, TAU); ctx.arc(1066, 126, 7, 0, TAU); ctx.arc(1058, 88, 5, 0, TAU); ctx.fill();
    // mountains
    ctx.fillStyle = COLORS.mountainFar;
    ctx.beginPath(); ctx.moveTo(0, 480);
    ctx.lineTo(180, 300); ctx.lineTo(330, 430); ctx.lineTo(520, 280); ctx.lineTo(700, 440);
    ctx.lineTo(880, 320); ctx.lineTo(1060, 460); ctx.lineTo(1280, 340); ctx.lineTo(1280, 720); ctx.lineTo(0, 720);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = COLORS.mountainNear;
    ctx.beginPath(); ctx.moveTo(0, 540);
    ctx.lineTo(240, 400); ctx.lineTo(430, 520); ctx.lineTo(640, 390); ctx.lineTo(860, 530);
    ctx.lineTo(1080, 420); ctx.lineTo(1280, 520); ctx.lineTo(1280, 720); ctx.lineTo(0, 720);
    ctx.closePath(); ctx.fill();
    // pagoda silhouette on the far ridge
    ctx.fillStyle = '#1c1433';
    ctx.fillRect(96, 452, 74, 62);
    ctx.beginPath(); ctx.moveTo(86, 452); ctx.lineTo(133, 428); ctx.lineTo(180, 452); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(92, 428); ctx.lineTo(133, 408); ctx.lineTo(174, 428); ctx.closePath(); ctx.fill();
  }

  drawArena() {
    const { ctx } = this;
    // bridge deck
    ctx.fillStyle = COLORS.bridge;
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    ctx.fillStyle = COLORS.bridgeEdge;
    ctx.fillRect(0, GROUND_Y, W, 10);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    for (let x = 0; x < W; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, GROUND_Y + 10); ctx.lineTo(x, H); ctx.stroke();
    }
    ctx.fillStyle = COLORS.groundLine;
    ctx.fillRect(0, GROUND_Y, W, 3);
    // hanging lanterns with warm glow
    for (const L of this.lanterns) {
      const sway = Math.sin(this.time * 0.015 + L.sway) * 5;
      const x = L.x + sway;
      ctx.strokeStyle = '#20140c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(L.x, 0); ctx.lineTo(x, L.y - 14); ctx.stroke();
      const glow = ctx.createRadialGradient(x, L.y, 4, x, L.y, 46);
      glow.addColorStop(0, 'rgba(255,180,80,0.55)');
      glow.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 46, L.y - 46, 92, 92);
      ctx.fillStyle = '#ff9d2e';
      ctx.beginPath(); ctx.ellipse(x, L.y, 13, 17, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffd23d';
      ctx.beginPath(); ctx.ellipse(x, L.y, 8, 12, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7a3d10';
      ctx.fillRect(x - 8, L.y - 21, 16, 5);
      ctx.fillRect(x - 8, L.y + 16, 16, 5);
    }
    // drifting embers and snow motes
    for (let i = 0; i < 26; i++) {
      const t = (this.time * 0.4 + i * 47) % 720;
      const x = (i * 137 + Math.sin(t * 0.01 + i) * 30 + W) % W;
      const y = 660 - t * 0.9;
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = i % 2 === 0 ? '#ffb347' : '#cfe8ff';
      ctx.beginPath(); ctx.arc(x, y, i % 2 === 0 ? 2.4 : 1.8, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ---- fighters -----------------------------------------------------------
  limb(x1, y1, x2, y2, w, color) {
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  drawFighter(f, game) {
    const { ctx } = this;
    if (!f) return;
    const def = f.def;
    const flash = f.flash > 0;
    const ko = f.state === 'ko';
    const rot = ko ? f.facing * f.koFall * 1.45 : 0;
    const bob = f.state === 'idle' ? Math.sin(this.time * 0.06 + f.motePhase) * 3 : 0;
    const gy = GROUND_Y - (ko ? 8 : 0);
    ctx.save();
    ctx.translate(f.x, gy + f.y);
    if (rot !== 0) ctx.rotate(rot);
    ctx.scale(f.facing, 1);
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(0, 2, 46, 9, 0, 0, TAU); ctx.fill();
    const C = flash ? '#ffffff' : def.color;
    const D = flash ? '#ffe9c9' : def.dark;
    const L = flash ? '#ffffff' : def.light;
    const t = f.stateT;
    const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
    // tail (behind body)
    const tailSway = Math.sin(this.time * 0.05 + f.motePhase) * 8;
    ctx.strokeStyle = C; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18, -52);
    ctx.quadraticCurveTo(-52, -70 + tailSway, -58, -100 + tailSway);
    ctx.stroke();
    ctx.strokeStyle = L; ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-30, -60);
    ctx.quadraticCurveTo(-50, -74 + tailSway, -55, -96 + tailSway);
    ctx.stroke();
    // legs
    if (f.state === 'attack' && f.move === 'kick') {
      const ext = Math.min(1, f.moveT / MOVES_KICK_EXT) * 46;
      this.limb(-6, -42, -14, 0, 11, D);
      this.limb(6, -42, 6 + ext, -34, 11, D);
      ctx.fillStyle = D;
      ctx.beginPath(); ctx.arc(6 + ext, -34, 8, 0, TAU); ctx.fill();
    } else if (!f.onGround) {
      this.limb(-6, -42, -20, -8, 11, D);
      this.limb(6, -42, 20, -14, 11, D);
    } else {
      this.limb(-6, -42, -12 + walkSwing, 0, 11, D);
      this.limb(6, -42, 12 - walkSwing, 0, 11, D);
    }
    // torso
    ctx.fillStyle = C;
    ctx.beginPath(); ctx.ellipse(0, -68, 26, 34, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = L;
    ctx.beginPath(); ctx.ellipse(8, -62, 14, 22, 0, 0, TAU); ctx.fill();
    // arms by pose
    const shoulderY = -88;
    if (f.state === 'attack' && f.move === 'jab') {
      const ext = Math.min(1, f.moveT / 6) * 44;
      this.limb(10, shoulderY, 10 + ext, shoulderY + 2, 10, C);
      ctx.fillStyle = C;
      ctx.beginPath(); ctx.arc(10 + ext, shoulderY + 2, 8, 0, TAU); ctx.fill();
      this.limb(-8, shoulderY, -22, shoulderY + 12, 10, D);
    } else if (f.state === 'attack' && f.move === 'special') {
      this.limb(8, shoulderY, 40, shoulderY - 4, 10, C);
      this.limb(-6, shoulderY, 30, shoulderY + 10, 10, D);
      const glow = ctx.createRadialGradient(46, shoulderY - 4, 2, 46, shoulderY - 4, 22);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.4, def.specialColor);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(46, shoulderY - 4, 22, 0, TAU); ctx.fill();
    } else if (f.state === 'block' || f.state === 'blockstun') {
      this.limb(8, shoulderY, 26, shoulderY - 22, 10, C);
      this.limb(-6, shoulderY, 18, shoulderY - 26, 10, D);
      ctx.strokeStyle = 'rgba(207,232,255,0.7)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(30, shoulderY - 12, 26, -1.2, 1.2); ctx.stroke();
    } else if (f.state === 'win') {
      const wave = Math.sin(this.time * 0.12) * 8;
      this.limb(10, shoulderY, 26, shoulderY - 44 + wave, 10, C);
      this.limb(-8, shoulderY, -20, shoulderY + 12, 10, D);
    } else if (f.state === 'hit') {
      this.limb(10, shoulderY, 30, shoulderY - 18, 10, C);
      this.limb(-8, shoulderY, -28, shoulderY - 10, 10, D);
    } else {
      const swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 8 : Math.sin(this.time * 0.06 + f.motePhase) * 3;
      this.limb(10, shoulderY, 20, shoulderY + 26 + swing, 10, C);
      this.limb(-8, shoulderY, -16, shoulderY + 24 - swing, 10, D);
    }
    // head
    const hy = -112 + bob;
    ctx.fillStyle = C;
    ctx.beginPath(); ctx.arc(4, hy, 24, 0, TAU); ctx.fill();
    // ears / horns per spirit
    ctx.fillStyle = D;
    if (def.id === 'pyra') {
      ctx.beginPath(); ctx.moveTo(-12, hy - 16); ctx.lineTo(-18, hy - 42); ctx.lineTo(-2, hy - 24); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(10, hy - 18); ctx.lineTo(16, hy - 44); ctx.lineTo(24, hy - 22); ctx.closePath(); ctx.fill();
      ctx.fillStyle = L;
      ctx.beginPath(); ctx.moveTo(-12, hy - 20); ctx.lineTo(-15, hy - 34); ctx.lineTo(-6, hy - 24); ctx.closePath(); ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(-14, hy - 14); ctx.lineTo(-22, hy - 34); ctx.lineTo(-6, hy - 22); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(8, hy - 18); ctx.lineTo(12, hy - 40); ctx.lineTo(22, hy - 22); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#dff3ff';
      ctx.beginPath(); ctx.moveTo(26, hy - 8); ctx.lineTo(38, hy - 14); ctx.lineTo(28, hy + 2); ctx.closePath(); ctx.fill();
    }
    // snout, eye, cheek
    ctx.fillStyle = L;
    ctx.beginPath(); ctx.ellipse(20, hy + 6, 12, 8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#241a12';
    ctx.beginPath(); ctx.arc(30, hy + 4, 3.4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(10, hy - 6, 6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1a1210';
    ctx.beginPath(); ctx.arc(12, hy - 6, 3, 0, TAU); ctx.fill();
    if (def.id === 'pyra') {
      ctx.fillStyle = '#ff5a1f';
      ctx.beginPath(); ctx.moveTo(-14, hy + 12); ctx.lineTo(-24, hy + 22); ctx.lineTo(-8, hy + 18); ctx.closePath(); ctx.fill();
    }
    // hit flash veil
    if (flash) {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(0, -68, 30, 62, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  drawProjectiles(engine) {
    const { ctx } = this;
    for (const pr of engine.projectiles) {
      const glow = ctx.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, pr.r * 2.4);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.35, pr.color);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r * 2.4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r * 0.45, 0, TAU); ctx.fill();
    }
  }

  drawParticles(engine) {
    const { ctx } = this;
    for (const p of engine.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (p.life / p.max), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFloaters(engine) {
    const { ctx } = this;
    ctx.textAlign = 'center';
    for (const fl of engine.floaters) {
      ctx.globalAlpha = Math.max(0, 1 - fl.t / 45);
      ctx.font = 'bold 26px Trebuchet MS, sans-serif';
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;
  }

  // ---- HUD ---------------------------------------------------------------
  bar(x, y, w, h, frac, color, bg = 'rgba(0,0,0,0.55)') {
    const { ctx } = this;
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, Math.max(0, frac))), h - 4);
    ctx.strokeStyle = 'rgba(255,246,230,0.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  }

  drawHud(game) {
    const { ctx } = this;
    const e = game.engine;
    const p1 = e.p1, p2 = e.p2;
    // lagging displayed hp
    this.dispHp.p1 += (p1.hp - this.dispHp.p1) * 0.08;
    this.dispHp.p2 += (p2.hp - this.dispHp.p2) * 0.08;
    this.dispMeter.p1 += (p1.meter - this.dispMeter.p1) * 0.1;
    this.dispMeter.p2 += (p2.meter - this.dispMeter.p2) * 0.1;
    const hpColor = (hp) => (hp > 50 ? COLORS.hpFull : hp > 25 ? COLORS.hpLow : COLORS.hpCrit);
    // P1 panel
    ctx.textAlign = 'left';
    ctx.font = 'bold 26px Trebuchet MS, sans-serif';
    ctx.fillStyle = COLORS.text;
    ctx.fillText(p1.def.name, 44, 40);
    ctx.font = '15px Trebuchet MS, sans-serif';
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText(p1.def.title, 44, 60);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(44, 66, 470, 10);
    ctx.fillStyle = hpColor(this.dispHp.p1);
    ctx.fillRect(44, 66, 470 * Math.max(0, this.dispHp.p1 / 100), 10);
    this.bar(44, 82, 470, 22, this.dispMeter.p1 / 100, COLORS.meter);
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    ctx.fillText('METER — H: EMBER BOLT', 48, 97);
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = i < p1.rounds ? '#ffd23d' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(60 + i * 26, 122, 8, 0, TAU); ctx.fill();
    }
    // P2 panel (mirrored)
    ctx.textAlign = 'right';
    ctx.font = 'bold 26px Trebuchet MS, sans-serif';
    ctx.fillStyle = COLORS.text;
    ctx.fillText(p2.def.name, W - 44, 40);
    ctx.font = '15px Trebuchet MS, sans-serif';
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText(p2.def.title, W - 44, 60);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(W - 514, 66, 470, 10);
    ctx.fillStyle = hpColor(this.dispHp.p2);
    ctx.fillRect(W - 514 + 470 * (1 - Math.max(0, this.dispHp.p2 / 100)), 66, 470 * Math.max(0, this.dispHp.p2 / 100), 10);
    this.bar(W - 514, 82, 470, 22, this.dispMeter.p2 / 100, COLORS.meter);
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    ctx.fillText('METER — /: FROST SHARD', W - 48, 97);
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = i < p2.rounds ? '#ffd23d' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(W - 60 - i * 26, 122, 8, 0, TAU); ctx.fill();
    }
    // timer
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath(); ctx.arc(W / 2, 58, 34, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ffd23d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(W / 2, 58, 34, 0, TAU); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff6e6';
    ctx.font = 'bold 30px Trebuchet MS, sans-serif';
    ctx.fillText(String(Math.ceil(e.timer / 60)), W / 2, 68);
    ctx.font = 'bold 12px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#ffd23d';
    ctx.fillText(`ROUND ${e.round}`, W / 2, 108);
    // controls hint
    ctx.font = '14px Trebuchet MS, sans-serif';
    ctx.fillStyle = 'rgba(255,246,230,0.75)';
    ctx.textAlign = 'left';
    ctx.fillText('P1 — A/D move · W jump · S block · F jab · G kick · H special', 44, H - 18);
    ctx.textAlign = 'right';
    ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · , jab · . kick · / special', W - 44, H - 18);
  }

  drawAnnounce(text, phaseT) {
    const { ctx } = this;
    const pop = phaseT < 12 ? 0.6 + (phaseT / 12) * 0.4 : 1;
    ctx.save();
    ctx.translate(W / 2, 300);
    ctx.scale(pop, pop);
    ctx.textAlign = 'center';
    ctx.font = 'bold 84px Trebuchet MS, sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(20,8,4,0.85)';
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = text.includes('WINS') ? '#ffd23d' : '#fff6e6';
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  // ---- title ----------------------------------------------------------------
  drawTitleFighters(game) {
    // The two spirits face off on the bridge behind the menu.
    const e = game.engine;
    if (!e.p1 || !e.p2) return;
    const t = this.time;
    e.p1.x = 380; e.p1.y = 0; e.p1.facing = 1; e.p1.state = 'idle'; e.p1.stateT = t; e.p1.motePhase = 0;
    e.p2.x = W - 380; e.p2.y = 0; e.p2.facing = -1; e.p2.state = 'idle'; e.p2.stateT = t; e.p2.motePhase = 2;
    this.drawFighter(e.p2, game);
    this.drawFighter(e.p1, game);
    this.drawParticles(e);
  }

  drawTitle(game) {
    const { ctx } = this;
    const input = game.input;
    ctx.fillStyle = 'rgba(16,8,32,0.45)';
    ctx.fillRect(0, 0, W, 210);
    ctx.fillRect(0, 470, W, 250);
    ctx.textAlign = 'center';
    ctx.font = 'bold 96px Trebuchet MS, sans-serif';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(20,8,4,0.9)';
    ctx.strokeText('EMBER CLASH', W / 2, 118);
    const grad = ctx.createLinearGradient(0, 40, 0, 130);
    grad.addColorStop(0, '#ffd23d');
    grad.addColorStop(0.5, '#ff7a2f');
    grad.addColorStop(1, '#ff4d4d');
    ctx.fillStyle = grad;
    ctx.fillText('EMBER CLASH', W / 2, 118);
    ctx.font = 'bold 26px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#cfe8ff';
    ctx.fillText('— DUEL OF THE LANTERN SPIRITS —', W / 2, 162);
    ctx.font = '17px Trebuchet MS, sans-serif';
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText('Pyra the Ember Fox  vs  Glacia the Frost Wolf  ·  Best of 3 rounds  ·  60 seconds a round', W / 2, 196);
    // buttons
    this.buttons = [];
    const defs = [
      { id: 'duel', label: '2-PLAYER DUEL  [1]', sub: 'Two players, one keyboard' },
      { id: 'cpu', label: 'VS CPU  [2]', sub: 'Fight Glacia, driven by the game' },
      { id: 'howto', label: 'HOW TO PLAY  [3]', sub: 'Moves, ranges and meters' },
    ];
    const bw = 400, bh = 64, gap = 18;
    const totalW = bw * 3 + gap * 2;
    let x = (W - totalW) / 2;
    const y = 540;
    for (const b of defs) {
      const hover = input.hoverIn(x, y, bw, bh);
      ctx.fillStyle = hover ? 'rgba(255,210,61,0.95)' : 'rgba(20,10,6,0.78)';
      ctx.fillRect(x, y, bw, bh);
      ctx.strokeStyle = hover ? '#fff6e6' : '#ffd23d';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, bw, bh);
      ctx.fillStyle = hover ? '#241408' : '#ffd23d';
      ctx.font = 'bold 22px Trebuchet MS, sans-serif';
      ctx.fillText(b.label, x + bw / 2, y + 28);
      ctx.fillStyle = hover ? '#5a3a10' : COLORS.textDim;
      ctx.font = '14px Trebuchet MS, sans-serif';
      ctx.fillText(b.sub, x + bw / 2, y + 50);
      this.buttons.push({ id: b.id, x, y, w: bw, h: bh });
      x += bw + gap;
    }
    ctx.font = '15px Trebuchet MS, sans-serif';
    ctx.fillStyle = 'rgba(255,246,230,0.7)';
    ctx.fillText('Click a button or press 1 / 2 / 3 — M toggles sound', W / 2, 648);
  }

  drawHowTo(game) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(10,6,20,0.82)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23d';
    ctx.font = 'bold 44px Trebuchet MS, sans-serif';
    ctx.fillText('HOW TO PLAY', W / 2, 110);
    ctx.fillStyle = COLORS.text;
    ctx.font = '20px Trebuchet MS, sans-serif';
    const rows = [
      ['Move', 'P1 — A / D', 'P2 — ← / →'],
      ['Jump', 'P1 — W', 'P2 — ↑'],
      ['Block (no chip but 1)', 'P1 — S', 'P2 — ↓'],
      ['Jab — fast, short range', 'P1 — F', 'P2 — ,'],
      ['Kick — slower, long range', 'P1 — G', 'P2 — .'],
      ['Special — projectile, 25 meter', 'P1 — H', 'P2 — /'],
    ];
    let y = 170;
    for (const [a, b, c] of rows) {
      ctx.textAlign = 'left'; ctx.fillText(a, 300, y);
      ctx.textAlign = 'center'; ctx.fillText(b, 640, y);
      ctx.textAlign = 'right'; ctx.fillText(c, 980, y);
      y += 44;
    }
    ctx.textAlign = 'center';
    ctx.font = '18px Trebuchet MS, sans-serif';
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText('Landing hits builds meter. Blocking stops most damage but not all of it.', W / 2, y + 20);
    ctx.fillText('First spirit to win 2 rounds takes the duel. Click anywhere or press Esc to go back.', W / 2, y + 52);
    ctx.fillStyle = '#ffd23d';
    ctx.font = 'bold 20px Trebuchet MS, sans-serif';
    ctx.fillText('— click or press Esc —', W / 2, y + 100);
  }

  drawMatchEnd(game) {
    const { ctx } = this;
    const e = game.engine;
    ctx.fillStyle = 'rgba(10,6,20,0.45)';
    ctx.fillRect(0, 0, W, 190);
    ctx.fillRect(0, 520, W, 200);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23d';
    ctx.font = 'bold 64px Trebuchet MS, sans-serif';
    ctx.fillText(`${e.winner.def.name} WINS THE DUEL`, W / 2, 120);
    ctx.fillStyle = COLORS.text;
    ctx.font = '22px Trebuchet MS, sans-serif';
    ctx.fillText(`${e.winner.def.title} takes it ${e.winner.rounds} – ${e.winner === e.p1 ? e.p2.rounds : e.p1.rounds} over ${e.winner === e.p1 ? e.p2.def.name : e.p1.def.name}`, W / 2, 162);
    ctx.font = 'bold 20px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#fff6e6';
    ctx.fillText('Press R for a rematch  ·  Esc for the menu  ·  or click REMATCH below', W / 2, 590);
    const bx = W / 2 - 130, by = 610, bw = 260, bh = 56;
    const hover = game.input.hoverIn(bx, by, bw, bh);
    ctx.fillStyle = hover ? '#ffd23d' : 'rgba(20,10,6,0.85)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#ffd23d'; ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.fillStyle = hover ? '#241408' : '#ffd23d';
    ctx.font = 'bold 24px Trebuchet MS, sans-serif';
    ctx.fillText('REMATCH', W / 2, by + 38);
    game.rematchBtn = { x: bx, y: by, w: bw, h: bh };
  }
}

// Kick leg extension (px) used by the renderer; kept here so the pose and
// the engine's range stay in step.
export const MOVES_KICK_EXT = 8;
