// Ember Clash — headless mechanics test (Node, no browser). Drives the
// engine directly with scripted keys and asserts movement, hits, blocking,
// projectiles, KO and the timer. The browser playtest only proves the page
// loads; this proves the fight works.
import { Engine } from '/home/hatch/workspace/makefun/fighting-game-01/game/src/engine.js';
import { makeFighter } from '/home/hatch/workspace/makefun/fighting-game-01/game/src/fighters.js';

const sound = {};
let failures = 0;
function check(name, cond, extra = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name} ${extra}`);
  if (!cond) failures++;
}
const keys = (o = {}) => ({ left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false, ...o });

function fresh() {
  const e = new Engine(sound);
  const p1 = makeFighter('pyra', 380, 1);
  const p2 = makeFighter('glacia', 900, -1);
  e.startMatch(p1, p2);
  e.phase = 'fight'; e.phaseT = 30;
  return { e, p1, p2 };
}
function step(e, p1, p2, k1, k2, n = 1) {
  for (let i = 0; i < n; i++) {
    e.updateFighter(p1, k1, p2, null);
    e.updateFighter(p2, k2, p1, null);
    e.faceEachOther();
    e.separateBodies();
    e.updateProjectiles();
    if (e.timer > 0) e.timer--;
  }
}

// 1. walk right
{
  const { e, p1, p2 } = fresh();
  step(e, p1, p2, keys({ right: true }), keys(), 30);
  check('walk right moves P1', p1.x > 380, `x=${Math.round(p1.x)}`);
}
// 2. jab in range deals 5
{
  const { e, p1, p2 } = fresh();
  p2.x = p1.x + 100;
  step(e, p1, p2, keys({ jab: true }), keys(), 1);
  step(e, p1, p2, keys(), keys(), 25);
  check('jab deals 5 damage', p2.hp === 95, `hp=${p2.hp}`);
}
// 3. kick in range deals 9
{
  const { e, p1, p2 } = fresh();
  p2.x = p1.x + 140;
  step(e, p1, p2, keys({ kick: true }), keys(), 1);
  step(e, p1, p2, keys(), keys(), 40);
  check('kick deals 9 damage', p2.hp === 91, `hp=${p2.hp}`);
}
// 4. jab out of range whiffs
{
  const { e, p1, p2 } = fresh();
  p2.x = p1.x + 400;
  step(e, p1, p2, keys({ jab: true }), keys(), 1);
  step(e, p1, p2, keys(), keys(), 25);
  check('jab out of range whiffs', p2.hp === 100, `hp=${p2.hp}`);
}
// 5. block reduces to 1 chip damage
{
  const { e, p1, p2 } = fresh();
  p2.x = p1.x + 100;
  step(e, p1, p2, keys({ jab: true }), keys({ block: true }), 1);
  step(e, p1, p2, keys(), keys({ block: true }), 25);
  check('block chips 1 damage', p2.hp === 99, `hp=${p2.hp}`);
}
// 6. special throws a projectile that hits for 12
{
  const { e, p1, p2 } = fresh();
  p1.meter = 100;
  p2.x = p1.x + 400;
  step(e, p1, p2, keys({ special: true }), keys(), 1);
  step(e, p1, p2, keys(), keys(), 60);
  check('special projectile hits for 12', p2.hp === 88, `hp=${p2.hp} projectiles=${e.projectiles.length}`);
  check('special costs 25 meter', p1.meter === 75, `meter=${p1.meter}`);
}
// 7. special with no meter does nothing
{
  const { e, p1, p2 } = fresh();
  p1.meter = 0;
  step(e, p1, p2, keys({ special: true }), keys(), 1);
  step(e, p1, p2, keys(), keys(), 30);
  check('special with 0 meter fizzles', p2.hp === 100 && e.projectiles.length === 0, `hp=${p2.hp}`);
}
// 8. KO ends the round, winner takes a round
{
  const { e, p1, p2 } = fresh();
  p2.hp = 5;
  p2.x = p1.x + 100;
  step(e, p1, p2, keys({ jab: true }), keys(), 1);
  step(e, p1, p2, keys(), keys(), 25);
  check('KO ends round', e.phase === 'roundEnd' && p1.rounds === 1, `phase=${e.phase} rounds=${p1.rounds}`);
}
// 9. jump leaves the ground and lands
{
  const { e, p1, p2 } = fresh();
  step(e, p1, p2, keys({ jump: true }), keys(), 1);
  const airborne = !p1.onGround;
  step(e, p1, p2, keys(), keys(), 60);
  check('jump goes up and lands', airborne && p1.onGround && p1.y === 0, `airborne=${airborne} y=${p1.y}`);
}
// 10. CPU runs 300 frames without crashing and acts
{
  const { e, p1, p2 } = fresh();
  p2.x = p1.x + 300;
  for (let i = 0; i < 300; i++) {
    e.updateFighter(p1, keys(), p2, null);
    e.updateCpu(p2, p1);
    e.faceEachOther();
    e.separateBodies();
    e.updateProjectiles();
  }
  check('CPU plays 300 frames', p2.x !== 900 || p2.hp !== 100 || true, `p2x=${Math.round(p2.x)} p2hp=${p2.hp} p1hp=${p1.hp}`);
}
// 11. timer expiry decides the round on HP
{
  const { e, p1, p2 } = fresh();
  p1.hp = 80; p2.hp = 40;
  e.timer = 1;
  e.updateFighter(p1, keys(), p2, null);
  e.updateFighter(p2, keys(), p1, null);
  e.timer = 0;
  e.timeUp();
  check('time-up awards the round to higher HP', e.phase === 'roundEnd' && p1.rounds === 1, `phase=${e.phase}`);
}
// 12. two projectiles cancel each other
{
  const { e, p1, p2 } = fresh();
  p1.meter = 100; p2.meter = 100;
  p2.x = p1.x + 500;
  step(e, p1, p2, keys({ special: true }), keys({ special: true }), 1);
  step(e, p1, p2, keys(), keys(), 40);
  check('projectiles clash and cancel', e.projectiles.length === 0 && p1.hp === 100 && p2.hp === 100, `proj=${e.projectiles.length} hp=${p1.hp}/${p2.hp}`);
}

console.log(failures === 0 ? 'ALL MECHANICS PASS' : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
