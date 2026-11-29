// Ember Clash — screenshot shots. ?shot=start|play|clash|ko (and &seed=)
// puts the game into a fixed, readable scene for the entry's screenshots,
// so every capture shows the game at its best without playing it by hand.
import { GROUND_Y } from './config.js';
import { MOVES } from './config.js';

export function parseShot() {
  const q = new URLSearchParams(window.location.search);
  return { shot: q.get('shot') || 'start', seed: Number(q.get('seed') || 1) };
}

// Deterministic scene setups. Each one leaves the engine in a stable state
// the renderer draws identically every load (particles are seeded below).
export function applyShot(game, shotName) {
  const e = game.engine;
  const { p1, p2 } = e;
  if (shotName === 'play') {
    game.screen = 'fight';
    game.frozen = true;
    game.mode = 'duel';
    e.startMatch(p1, p2);
    e.phase = 'fight'; e.phaseT = 30; e.announce = '';
    p1.x = 560; p2.x = 700;
    p1.hp = 65; p2.hp = 80;
    p1.meter = 55; p2.meter = 40;
    p1.state = 'attack'; p1.stateT = 0; p1.move = 'kick'; p1.moveT = MOVES.kick.startup + 2; p1.moveHit = false;
    p2.state = 'hit'; p2.stateT = 4; p2.stunT = 20; p2.flash = 0; p2.vx = 4;
    e.sparks(690, GROUND_Y - 95, '#ffb347', 12);
    e.timer = 42 * 60;
    return;
  }
  if (shotName === 'clash') {
    game.screen = 'fight';
    game.frozen = true;
    game.mode = 'duel';
    e.startMatch(p1, p2);
    e.phase = 'fight'; e.phaseT = 40; e.announce = '';
    p1.x = 430; p2.x = 850;
    p1.hp = 72; p2.hp = 58;
    p1.meter = 20; p2.meter = 15;
    p1.state = 'attack'; p1.stateT = 0; p1.move = 'special'; p1.moveT = MOVES.special.startup; p1.moveHit = false;
    p2.state = 'attack'; p2.stateT = 0; p2.move = 'special'; p2.moveT = MOVES.special.startup; p2.moveHit = false;
    e.spawnProjectile(p1);
    e.spawnProjectile(p2);
    e.projectiles[0].x = 590; e.projectiles[1].x = 690;
    e.timer = 35 * 60;
    return;
  }
  if (shotName === 'ko') {
    game.screen = 'matchEnd';
    game.frozen = true;
    game.mode = 'duel';
    e.startMatch(p1, p2);
    p1.rounds = 2; p2.rounds = 1;
    p1.hp = 38; p2.hp = 0;
    p1.x = 420; p2.x = 960;
    p1.state = 'win'; p1.stateT = 30;
    p2.state = 'ko'; p2.stateT = 30; p2.koFall = 1; p2.vx = 0;
    e.phase = 'matchEnd'; e.phaseT = 40; e.winner = p1;
    e.announce = 'PYRA WINS!';
    e.burst(960, GROUND_Y - 60, '#5fc7ff', 18);
    e.timer = 23 * 60;
    return;
  }
  // 'start' (default): the title screen with both spirits posed.
  game.screen = 'title';
  e.startMatch(p1, p2);
  e.phase = 'fight'; e.phaseT = 0;
}
