// The game's rules and state, with no drawing and no browser in it: the seeded mountain
// of nine regions, the quest, the gear, the hazards, the enemies and their tactics, the
// pass that changes on the way back, and death and victory. Every turn is one player action
// followed by one enemy action, so the game is deterministic for a given seed and input.
import { ENEMIES, GEAR, MAP, PLAYER, QUESTS, REGIONS, STONES_START } from './config.js';
import { randInt } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_OVER = 1;
export const EVENT_QUEST = 2;

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function regionRect(index) {
  const col = index % 3;
  const row = Math.floor(index / 3);
  return { x0: col * 21 + 1, y0: row * 8 + 1, w: 19, h: 6 };
}

function regionCenter(index) {
  const r = regionRect(index);
  return { x: r.x0 + Math.floor(r.w / 2), y: r.y0 + Math.floor(r.h / 2) };
}

export function regionOf(x, y) {
  const col = Math.min(2, Math.floor(x / 21));
  const row = Math.min(2, Math.floor(y / 8));
  return row * 3 + col;
}

export function createWorld(random, seed) {
  const quest = QUESTS[((seed % 3) + 3) % 3];
  const state = {
    seed, quest, grid: [], player: { x: 0, y: 0, hp: PLAYER.maxHp, maxHp: PLAYER.maxHp },
    turn: 0, gear: [], stones: STONES_START, kills: 0, foesMet: 0,
    regionsVisited: [0], log: [], enemies: [], items: [],
    objective: null, exit: null, passChanged: false, questDone: false,
    over: null, encounter: null, chokeBonus: false,
  };

  function logLine(text) {
    state.log.push(text);
    if (state.log.length > 5) state.log.shift();
  }

  function carve(x, y, ch) {
    if (x >= 0 && x < MAP.cols && y >= 0 && y < MAP.rows) state.grid[y][x] = ch;
  }

  function tileAt(x, y) {
    if (x < 0 || x >= MAP.cols || y < 0 || y >= MAP.rows) return '#';
    return state.grid[y][x];
  }

  function hasGear(name) { return state.gear.includes(name); }

  function walkable(x, y) {
    const t = tileAt(x, y);
    if (t === '#') return false;
    if (t === '=' && !hasGear('rope')) return false;
    return true;
  }

  function enemyAt(x, y) {
    return state.enemies.find((e) => e.x === x && e.y === y && e.hp > 0) ?? null;
  }

  function randomFloorIn(region, tries = 40) {
    const r = regionRect(region);
    for (let i = 0; i < tries; i += 1) {
      const x = randInt(random, r.x0 + 1, r.x0 + r.w - 2);
      const y = randInt(random, r.y0 + 1, r.y0 + r.h - 2);
      if (tileAt(x, y) === '.' && !enemyAt(x, y) && !(state.player.x === x && state.player.y === y)) return { x, y };
    }
    return { x: r.x0 + 2, y: r.y0 + 2 };
  }

  function build() {
    state.grid = Array.from({ length: MAP.rows }, () => Array(MAP.cols).fill('#'));
    // Nine rooms, one per region, carved out of the mountain.
    for (let i = 0; i < 9; i += 1) {
      const r = regionRect(i);
      for (let y = r.y0; y < r.y0 + r.h; y += 1)
        for (let x = r.x0; x < r.x0 + r.w; x += 1) carve(x, y, '.');
    }
    // Corridors join neighbours so all nine regions connect.
    const link = (a, b) => {
      const ca = regionCenter(a); const cb = regionCenter(b);
      let { x, y } = ca;
      while (x !== cb.x) { carve(x, y, '.'); x += Math.sign(cb.x - x); }
      while (y !== cb.y) { carve(x, y, '.'); y += Math.sign(cb.y - y); }
      carve(cb.x, cb.y, '.');
    };
    for (let i = 0; i < 9; i += 1) {
      if (i % 3 < 2) link(i, i + 1);
      if (i < 6) link(i, i + 3);
    }
    // The chasm: a vertical cut across the summit region, east of its door.
    const summit = regionRect(8);
    const chasmX = summit.x0 + 9;
    for (let y = summit.y0; y < summit.y0 + summit.h; y += 1) carve(chasmX, y, '=');
    // Ice in the Ice Field, bramble in Torch Hollow.
    const ice = regionRect(5);
    for (let i = 0; i < 14; i += 1) carve(randInt(random, ice.x0, ice.x0 + ice.w - 1), randInt(random, ice.y0, ice.y0 + ice.h - 1), '%');
    const thor = regionRect(2);
    for (let i = 0; i < 10; i += 1) carve(randInt(random, thor.x0, thor.x0 + thor.w - 1), randInt(random, thor.y0, thor.y0 + thor.h - 1), 'x');

    const start = regionCenter(0);
    state.player.x = start.x; state.player.y = start.y;
    state.exit = { x: start.x - 3, y: start.y };
    carve(state.exit.x, state.exit.y, '>');
    // The objective waits east of the chasm in Region 9.
    const obj = { x: chasmX + 4, y: summit.y0 + 2 };
    state.objective = { x: obj.x, y: obj.y, kind: quest.type };
    if (quest.type !== 'beast') carve(obj.x, obj.y, quest.target);
    // Gear: Rope in Region 4, Crampons in Region 6, Torch in Region 3.
    const gearSpots = [['rope', 3], ['crampons', 5], ['torch', 2]];
    state.items = gearSpots.map(([name, region]) => {
      const p = randomFloorIn(region);
      carve(p.x, p.y, GEAR[name].char);
      return { x: p.x, y: p.y, kind: name, char: GEAR[name].char };
    });
    // Ordinary foes: two in each middle region, kinds with different behaviour.
    const kinds = ['raider', 'sniper', 'guard'];
    state.enemies = [];
    for (let region = 1; region <= 7; region += 1) {
      for (let k = 0; k < 2; k += 1) {
        const p = randomFloorIn(region);
        const kind = kinds[(region + k) % 3];
        state.enemies.push({ x: p.x, y: p.y, kind, hp: ENEMIES[kind].hp, maxHp: ENEMIES[kind].hp,
          dmg: ENEMIES[kind].dmg, style: ENEMIES[kind].style, distracted: 0, cool: 0,
          postX: p.x, postY: p.y });
      }
    }
    if (quest.type === 'beast') {
      state.enemies.push({ x: obj.x, y: obj.y + 1, kind: 'beast', hp: ENEMIES.beast.hp,
        maxHp: ENEMIES.beast.hp, dmg: ENEMIES.beast.dmg, style: 'chaser', distracted: 0, cool: 0,
        postX: obj.x, postY: obj.y + 1 });
    }
    logLine('The mountain calls. Find the way up.');
    logLine(`Quest: ${quest.verb}.`);
  }

  /** Breadth-first path; when `adjacent` is set, the goal is any tile next to the target. */
  function findPath(fromX, fromY, toX, toY, adjacent = false) {
    const key = (x, y) => y * MAP.cols + x;
    const prev = new Map([[key(fromX, fromY), null]]);
    const queue = [[fromX, fromY]];
    const isGoal = (x, y) => adjacent
      ? Math.abs(x - toX) + Math.abs(y - toY) === 1
      : x === toX && y === toY;
    if (isGoal(fromX, fromY)) return [];
    while (queue.length > 0) {
      const [x, y] = queue.shift();
      for (const [dx, dy] of DIRS) {
        const nx = x + dx; const ny = y + dy;
        if (!walkable(nx, ny) || enemyAt(nx, ny) || prev.has(key(nx, ny))) continue;
        prev.set(key(nx, ny), [x, y]);
        if (isGoal(nx, ny)) {
          const steps = [];
          let cur = [nx, ny];
          while (!(cur[0] === fromX && cur[1] === fromY)) {
            const p = prev.get(key(cur[0], cur[1]));
            steps.unshift([cur[0] - p[0], cur[1] - p[1]]);
            cur = p;
          }
          return steps;
        }
        queue.push([nx, ny]);
      }
    }
    return null;
  }

  function markRegion() {
    const r = regionOf(state.player.x, state.player.y);
    if (!state.regionsVisited.includes(r)) {
      state.regionsVisited.push(r);
      logLine(`Region ${r + 1}/9: ${REGIONS[r]}.`);
    }
  }

  function changePass() {
    if (state.passChanged) return;
    state.passChanged = true;
    // Landslide: the old trail between Region 8 and Region 9 is buried.
    const c7 = regionCenter(7); const r8 = regionRect(8);
    for (let x = c7.x + 1; x < r8.x0; x += 1) carve(x, c7.y, '#');
    // A new gap opens north out of the summit, toward the Ice Field.
    const c8 = regionCenter(8); const c5 = regionCenter(5);
    let y = c8.y;
    while (y !== c5.y) { if (tileAt(c8.x, y) === '#') carve(c8.x, y, '.'); y += Math.sign(c5.y - y); }
    logLine('The pass has changed: a landslide closed the old trail — a new gap opened to the north.');
  }

  function completeQuest() {
    state.questDone = true;
    logLine(quest.type === 'relic' ? 'You lift the Sun Relic. Now get back down!' :
      quest.type === 'curse' ? 'The curse breaks like thin ice. Now get back down!' :
      'The Pass Beast is driven out. Now get back down!');
    changePass();
  }

  function checkDeath() {
    if (state.player.hp <= 0) {
      state.player.hp = 0;
      state.over = { outcome: 'DEATH', title: 'THE MOUNTAIN KEEPS YOU' };
      logLine('You fall. The mountain keeps you.');
      return true;
    }
    return false;
  }

  function checkVictory() {
    if (state.questDone && state.player.x === state.exit.x && state.player.y === state.exit.y) {
      state.over = { outcome: 'VICTORY', title: 'YOU ANSWERED THE CALL' };
      logLine('You come down the pass, quest done.');
      return true;
    }
    return false;
  }

  function adjacentEnemy() {
    return state.enemies.find((e) => e.hp > 0 &&
      Math.abs(e.x - state.player.x) + Math.abs(e.y - state.player.y) === 1) ?? null;
  }

  function openEncounter() {
    const foe = adjacentEnemy();
    if (foe && !state.encounter) {
      state.encounter = foe;
      state.foesMet += 1;
      logLine(`A ${ENEMIES[foe.kind].name} blocks you! Choose: 1 attack, 2 fall back, 3 throw a stone, 4 torch.`);
    }
  }

  function enemyAct() {
    for (const e of state.enemies) {
      if (state.over || e.hp <= 0) continue;
      if (e.distracted > 0) { e.distracted -= 1; continue; }
      const dist = Math.abs(e.x - state.player.x) + Math.abs(e.y - state.player.y);
      if (dist === 1) {
        state.player.hp -= e.dmg;
        logLine(`The ${ENEMIES[e.kind].name} hits you (-${e.dmg} HP).`);
        if (checkDeath()) return;
        continue;
      }
      if (e.style === 'shooter' && dist <= 6 &&
        (e.x === state.player.x || e.y === state.player.y)) {
        // A sniper needs a turn to aim again after each shot.
        if (e.cool > 0) { e.cool -= 1; continue; }
        e.cool = 2;
        state.player.hp -= e.dmg;
        logLine(`The Sniper shoots from afar (-${e.dmg} HP).`);
        if (checkDeath()) return;
        continue;
      }
      if (e.style === 'guard' && dist > 3) {
        // A guard holds its post and only chases what comes close.
        if (Math.abs(e.x - e.postX) + Math.abs(e.y - e.postY) > 0) {
          const steps = findPath(e.x, e.y, e.postX, e.postY);
          if (steps && steps.length > 0) { e.x += steps[0][0]; e.y += steps[0][1]; }
        }
        continue;
      }
      if (e.style === 'chaser' || (e.style === 'shooter' && dist > 3) || (e.style === 'guard' && dist <= 3)) {
        const steps = findPath(e.x, e.y, state.player.x, state.player.y, true);
        if (steps && steps.length > 0) { e.x += steps[0][0]; e.y += steps[0][1]; }
      }
    }
    openEncounter();
  }

  function endTurn() {
    state.turn += 1;
    // The choke bonus is NOT cleared here: it survives the foe's move so the next
    // strike after falling back still hits harder; the attack itself spends it.
    if (!state.over) enemyAct();
    if (!state.over) checkVictory();
  }

  function stepOnTile() {
    const t = tileAt(state.player.x, state.player.y);
    const item = state.items.find((i) => i.x === state.player.x && i.y === state.player.y);
    if (item) {
      state.gear.push(item.kind);
      state.items = state.items.filter((i) => i !== item);
      carve(state.player.x, state.player.y, '.');
      logLine(`You take the ${GEAR[item.kind].name} — ${GEAR[item.kind].note}.`);
    }
    if (t === '%') {
      if (!hasGear('crampons')) { state.player.hp -= 2; logLine('You slip on the ice (-2 HP).'); }
      else logLine('Crampons bite the ice. Safe.');
    }
    if (t === 'x') {
      if (hasGear('torch')) { carve(state.player.x, state.player.y, '.'); logLine('Your torch burns the bramble away.'); }
      else { state.player.hp -= 1; logLine('Thorns scratch you (-1 HP).'); }
    }
    if (state.objective && state.player.x === state.objective.x && state.player.y === state.objective.y) {
      if (quest.type === 'relic') { carve(state.player.x, state.player.y, '.'); completeQuest(); }
      else if (quest.type === 'curse') { carve(state.player.x, state.player.y, '.'); completeQuest(); }
    }
    if (checkDeath()) return;
    checkVictory();
  }

  function move(dx, dy) {
    if (state.over || state.encounter) return EVENT_NONE;
    const nx = state.player.x + dx; const ny = state.player.y + dy;
    if (!walkable(nx, ny)) {
      logLine(tileAt(nx, ny) === '=' ? 'The chasm needs the Rope.' : 'The rock will not let you pass.');
      return EVENT_NONE;
    }
    if (enemyAt(nx, ny)) { openEncounter(); return EVENT_NONE; }
    state.player.x = nx; state.player.y = ny;
    markRegion();
    stepOnTile();
    if (!state.over) endTurn();
    if (!state.over) openEncounter();
    return state.over ? EVENT_OVER : EVENT_NONE;
  }

  function wait() {
    if (state.over || state.encounter) return EVENT_NONE;
    logLine('You wait, listening to the wind.');
    endTurn();
    return state.over ? EVENT_OVER : EVENT_NONE;
  }

  function rest() {
    if (state.over || state.encounter) return EVENT_NONE;
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + PLAYER.restHeal);
    logLine(`You rest and catch your breath (+${PLAYER.restHeal} HP).`);
    endTurn();
    return state.over ? EVENT_OVER : EVENT_NONE;
  }

  /** The encounter menu's four real choices; each one changes how the fight ends. */
  function chooseEncounter(n) {
    const foe = state.encounter;
    if (!foe || state.over) return EVENT_NONE;
    if (n === 1) {
      const dmg = PLAYER.damage + (state.chokeBonus ? PLAYER.chokeBonus : 0);
      state.chokeBonus = false;
      foe.hp -= dmg;
      logLine(`You strike the ${ENEMIES[foe.kind].name} (-${dmg} HP).`);
      if (foe.hp <= 0) {
        state.kills += 1;
        state.encounter = null;
        logLine(`The ${ENEMIES[foe.kind].name} falls.`);
        if (foe.kind === 'beast') completeQuest();
        endTurn();
      } else {
        state.player.hp -= foe.dmg;
        logLine(`It answers back (-${foe.dmg} HP).`);
        if (checkDeath()) return EVENT_OVER;
        endTurn();
      }
      return state.over ? EVENT_OVER : EVENT_NONE;
    }
    if (n === 2) {
      // Fall back toward where you came from: the foe follows into the narrow way,
      // where your next strike hits harder (choke bonus).
      const awayX = Math.sign(state.player.x - foe.x);
      const awayY = Math.sign(state.player.y - foe.y);
      let moved = 0;
      for (let i = 0; i < 2; i += 1) {
        const nx = state.player.x + awayX; const ny = state.player.y + awayY;
        if (walkable(nx, ny) && !enemyAt(nx, ny)) { state.player.x = nx; state.player.y = ny; moved += 1; }
        else break;
      }
      state.chokeBonus = true;
      state.encounter = null;
      logLine(moved > 0 ? 'You fall back to a choke point. Next strike +2.' : 'No room to fall back — you hold your ground.');
      markRegion();
      endTurn();
      return state.over ? EVENT_OVER : EVENT_NONE;
    }
    if (n === 3) {
      if (state.stones <= 0) { logLine('No stones left to throw.'); return EVENT_NONE; }
      state.stones -= 1;
      foe.distracted = 2;
      state.encounter = null;
      logLine('You throw a stone past it — it turns away, distracted.');
      endTurn();
      return state.over ? EVENT_OVER : EVENT_NONE;
    }
    if (n === 4) {
      if (!hasGear('torch')) { logLine('You have no Torch.'); return EVENT_NONE; }
      foe.distracted = 1;
      state.encounter = null;
      logLine('Your torch flares — the foe shrinks back.');
      endTurn();
      return state.over ? EVENT_OVER : EVENT_NONE;
    }
    return EVENT_NONE;
  }

  function reset() {
    state.player.hp = PLAYER.maxHp;
    state.turn = 0; state.gear = []; state.stones = STONES_START; state.kills = 0; state.foesMet = 0;
    state.regionsVisited = [0]; state.log = []; state.passChanged = false; state.questDone = false;
    state.over = null; state.encounter = null; state.chokeBonus = false;
    build();
  }

  build();
  return { state, reset, move, wait, rest, chooseEncounter, findPath, regionOf, tileAt, walkable };
}
