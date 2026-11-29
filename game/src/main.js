// Ember Clash — boot and game loop. Screens: title, howto, fight, matchEnd.
// The engine owns the fight itself; this file wires input, sound and the
// renderer together and advances rounds.
import { W, H, ROUND_TIME } from './config.js';
import { Input, P1_KEYS, P2_KEYS } from './input.js';
import { Sound } from './audio.js';
import { makeFighter } from './fighters.js';
import { Engine } from './engine.js';
import { Renderer } from './render.js';
import { parseShot, applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;

const input = new Input(canvas);
const sound = new Sound();
const renderer = new Renderer(canvas);
const engine = new Engine(sound);

const game = {
  screen: 'title', // title | howto | fight | matchEnd
  mode: 'duel', // duel | cpu
  engine, input, renderer, sound,
  rematchBtn: null,
  beforeTitle: 'title',
};
window.__game = game;

engine.p1 = makeFighter('pyra', 380, 1);
engine.p2 = makeFighter('glacia', W - 380, -1);

engine.onEvent = (name) => {
  const s = sound;
  if (name === 'jab') s.jab();
  else if (name === 'kick') s.kick();
  else if (name === 'block') s.block();
  else if (name === 'jump') s.jump();
  else if (name === 'special') s.special();
  else if (name === 'hit') s.hit();
  else if (name === 'ko') s.ko();
  else if (name === 'bell') s.bell();
  else if (name === 'clash') { s.special(); s.hit(); }
  else if (name === 'deny') s.block();
};

// Build one player's control state from the keyboard: held for movement and
// blocking, pressed-this-frame for jumps and attacks.
function playerKeys(map) {
  return {
    left: input.anyDown(map.left),
    right: input.anyDown(map.right),
    jump: input.anyHit(map.jump),
    block: input.anyDown(map.block),
    jab: input.anyHit(map.jab),
    kick: input.anyHit(map.kick),
    special: input.anyHit(map.special),
  };
}

function startDuel(mode) {
  sound.unlock();
  sound.select();
  game.mode = mode;
  engine.p1.rounds = 0;
  engine.p2.rounds = 0;
  engine.startMatch(engine.p1, engine.p2);
  game.screen = 'fight';
}

function rematch() {
  sound.unlock();
  engine.p1.rounds = 0;
  engine.p2.rounds = 0;
  engine.startMatch(engine.p1, engine.p2);
  game.screen = 'fight';
}

function toMenu() {
  game.screen = 'title';
  engine.startMatch(engine.p1, engine.p2);
  engine.phase = 'fight';
}

let firstFrame = true;

function frame() {
  // global keys
  if (input.hit('m') || input.hit('M')) sound.muted = !sound.muted;
  if (input.mouse.clicked) sound.unlock();

  // Shot scenes (?shot=play|clash|ko) are frozen tableaus: render only.
  if (!game.frozen) {
  if (game.screen === 'title') {
    if (input.hit('1')) startDuel('duel');
    else if (input.hit('2')) startDuel('cpu');
    else if (input.hit('3')) { game.beforeTitle = 'title'; game.screen = 'howto'; }
    else if (input.hit('Enter')) startDuel('duel');
    else {
      for (const b of renderer.buttons) {
        if (input.clickedIn(b.x, b.y, b.w, b.h)) {
          if (b.id === 'duel') startDuel('duel');
          else if (b.id === 'cpu') startDuel('cpu');
          else if (b.id === 'howto') { game.beforeTitle = 'title'; game.screen = 'howto'; }
        }
      }
    }
  } else if (game.screen === 'howto') {
    if (input.hit('Escape') || input.hit('3') || input.mouse.clicked) game.screen = game.beforeTitle;
  } else if (game.screen === 'fight') {
    const k1 = playerKeys(P1_KEYS);
    if (game.mode === 'cpu') {
      engine.update(k1, true);
    } else {
      // Player 2's keys are translated in the engine call below via a shim:
      // the engine reads the same shape, so pass p2's keys as the second
      // argument by temporarily swapping: engine.update handles p1 with the
      // given keys and p2 with updateFighter directly.
      engine.updateDuel(k1, playerKeys(P2_KEYS));
    }
    if (engine.phase === 'roundEnd' && engine.phaseT > 110) engine.nextRound();
    if (engine.phase === 'matchEnd') game.screen = 'matchEnd';
  } else if (game.screen === 'matchEnd') {
    engine.updateFighterIdle(engine.p1);
    engine.updateFighterIdle(engine.p2);
    engine.updateParticles();
    if (input.hit('r') || input.hit('R')) rematch();
    else if (input.hit('Escape')) toMenu();
    else if (game.rematchBtn && input.clickedIn(game.rematchBtn.x, game.rematchBtn.y, game.rematchBtn.w, game.rematchBtn.h)) rematch();
  }
  }

  renderer.draw(game);
  input.endFrame();
  if (firstFrame) {
    firstFrame = false;
    window.__emberReady = true;
    document.title = 'Ember Clash — ready';
  }
  requestAnimationFrame(frame);
}

// Two-human update: the engine's update() drives p1 and the CPU; this
// companion drives p1 and p2 from two key maps.
Engine.prototype.updateDuel = function (k1, k2) {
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
  if (this.hitStop > 0) { this.hitStop--; return; }
  if (this.timer > 0) {
    this.timer--;
    if (this.timer === 0) this.timeUp();
  }
  this.updateFighter(this.p1, k1, this.p2, null);
  this.updateFighter(this.p2, k2, this.p1, null);
  this.faceEachOther();
  this.separateBodies();
  this.updateProjectiles();
};

// Screenshot mode: a fixed scene from ?shot=, no play needed.
const { shot } = parseShot();
if (shot !== 'start' || new URLSearchParams(window.location.search).has('shot')) {
  applyShot(game, shot);
} else {
  engine.startMatch(engine.p1, engine.p2);
  engine.phase = 'fight';
}

requestAnimationFrame(frame);
