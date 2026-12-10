// The screenshot scenes behind ?shot=start|encounter|return|end. Each one plays the real
// rules forward from a fresh world, steered by a simple autopilot (breadth-first paths to
// the rope, the objective and the way down; attack when an encounter opens), so the frame
// is what a short game really looks like and the same seed always gives the same frame.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const MAX_STEPS = 900;

function nearestEnemy(world) {
  const s = world.state;
  let best = null; let bestLen = Infinity;
  for (const e of s.enemies) {
    if (e.hp <= 0) continue;
    const p = world.findPath(s.player.x, s.player.y, e.x, e.y, true);
    if (p && p.length < bestLen) { best = e; bestLen = p.length; }
  }
  return best;
}

/** Fight whatever encounter is open, by attacking, until it closes or the run ends.
 *  Hurt and holding stones, the pilot throws one first to buy two quiet turns. */
function fightOpen(world) {
  const s = world.state;
  let guard = 0;
  while (s.encounter && !s.over && guard < 12) {
    if (s.player.hp <= 8 && s.stones > 0) world.chooseEncounter(3);
    else world.chooseEncounter(1);
    guard += 1;
  }
}

/** Walk the autopilot to (tx, ty), fighting foes that block the way. Returns true on arrival. */
function goTo(world, tx, ty) {
  const s = world.state;
  for (let step = 0; step < MAX_STEPS && !s.over; step += 1) {
    if (s.player.x === tx && s.player.y === ty) return true;
    fightOpen(world);
    if (s.over) return false;
    let path = world.findPath(s.player.x, s.player.y, tx, ty);
    if (!path) {
      // A foe may be standing on the only way through: go and clear it.
      const foe = nearestEnemy(world);
      if (!foe) return false;
      const approach = world.findPath(s.player.x, s.player.y, foe.x, foe.y, true);
      if (!approach || approach.length === 0) { fightOpen(world); continue; }
      world.move(approach[0][0], approach[0][1]);
      continue;
    }
    if (path.length === 0) return true;
    world.move(path[0][0], path[0][1]);
    if (s.player.hp <= 12 && !s.encounter) world.rest();
  }
  return s.player.x === tx && s.player.y === ty;
}

/** Walk a few steps back toward the exit, to show the changed pass behind you. */
function walkBack(world, steps) {
  const s = world.state;
  for (let i = 0; i < steps && !s.over; i += 1) {
    fightOpen(world);
    if (s.over) return;
    if (s.player.hp <= 6 && !s.encounter) world.rest();
    const path = world.findPath(s.player.x, s.player.y, s.exit.x, s.exit.y);
    if (!path || path.length === 0) return;
    world.move(path[0][0], path[0][1]);
  }
}

/**
 * Set `world` to the named scene (start, encounter, return or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  const s = world.state;
  world.reset();
  if (name === 'encounter') {
    // Walk up to the nearest ordinary foe until its encounter menu opens.
    for (let step = 0; step < 300 && !s.over && !s.encounter; step += 1) {
      const foe = nearestEnemy(world);
      if (!foe) break;
      const path = world.findPath(s.player.x, s.player.y, foe.x, foe.y, true);
      if (!path || path.length === 0) break;
      world.move(path[0][0], path[0][1]);
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'return' || name === 'end') {
    // Fetch the Rope, cross the chasm, finish the quest — the pass changes behind you.
    const rope = s.items.find((i) => i.kind === 'rope');
    if (rope) goTo(world, rope.x, rope.y);
    if (!s.over && s.objective) goTo(world, s.objective.x, s.objective.y);
    if (name === 'return') {
      walkBack(world, 6);
      return { screen: SCREEN_PLAY };
    }
    if (!s.over) goTo(world, s.exit.x, s.exit.y);
    return { screen: s.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  return { screen: SCREEN_TITLE };
}
