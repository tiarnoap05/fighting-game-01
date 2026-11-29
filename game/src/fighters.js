// Ember Clash — fighters. Each fighter is a spirit with a palette, a
// silhouette and a personality; the engine reads these definitions and the
// renderer draws them. No code here is copied from any other game.
import { FIGHTERS, MAX_HP, MAX_METER } from './config.js';

// A fresh fighter state. x is the center of the feet, y is the ground line
// the feet stand on. facing is +1 (right) or -1 (left).
export function makeFighter(defId, x, facing) {
  const def = FIGHTERS[defId];
  return {
    def, x, y: 0, vx: 0, vy: 0, facing,
    hp: MAX_HP, meter: 0, rounds: 0,
    state: 'idle', // idle | walk | jump | attack | block | hit | ko | win
    stateT: 0, // frames in this state
    move: null, // active move id: 'jab' | 'kick' | 'special'
    moveT: 0, // frames into the active move
    moveHit: false, // the active move already landed a hit
    onGround: true,
    blocking: false,
    walkPhase: 0,
    flash: 0, // white hit-flash frames
    koFall: 0,
    // cosmetic: embers/snow drift from the spirit
    motePhase: Math.random() * Math.PI * 2,
  };
}

export function resetFighter(f, x, facing) {
  f.x = x; f.y = 0; f.vx = 0; f.vy = 0; f.facing = facing;
  f.hp = MAX_HP; f.state = 'idle'; f.stateT = 0;
  f.move = null; f.moveT = 0; f.moveHit = false;
  f.onGround = true; f.blocking = false; f.flash = 0; f.koFall = 0;
}

export function gainMeter(f, amount) {
  f.meter = Math.min(MAX_METER, f.meter + amount);
}
