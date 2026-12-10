// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred. The map is drawn as ASCII text on a
// grid; the side panel always shows seed, region, quest, clue, gear, HP and turn, plus
// the log, the encounter menu when open, and the credits line at the bottom.
import { CREDITS, ENEMIES, FIELD, FONT, MAP, PALETTE, PANEL, REGIONS } from './config.js';
import { encounterMenuLines } from './encounter.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const TILE_COLORS = {
  '#': PALETTE.wall, '.': PALETTE.floor, '=': PALETTE.chasm, '%': PALETTE.ice,
  x: PALETTE.bramble, '>': PALETTE.exit, '*': PALETTE.relic, A: PALETTE.relic,
  R: PALETTE.bright, C: PALETTE.bright, T: PALETTE.bright,
};

function wrap(text, width) {
  const words = text.split(' ');
  const lines = [''];
  for (const w of words) {
    if (lines[lines.length - 1].length + w.length + 1 > width) lines.push(w);
    else lines[lines.length - 1] += (lines[lines.length - 1] ? ' ' : '') + w;
  }
  return lines;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();
  function font(size, bold = false) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? 'bold ' : ''}${size}px ${FONT}`);
    return fonts.get(key);
  }
  function text(value, x, y, size, color, align = 'left', bold = false) {
    context.font = font(size, bold);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'top';
    context.fillText(value, x, y);
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }

  function drawMap(state) {
    context.font = font(17, true);
    context.textAlign = 'left';
    context.textBaseline = 'top';
    for (let y = 0; y < MAP.rows; y += 1) {
      for (let x = 0; x < MAP.cols; x += 1) {
        const ch = state.grid[y][x];
        context.fillStyle = TILE_COLORS[ch] ?? PALETTE.floor;
        context.fillText(ch, MAP.x + x * MAP.cellW, MAP.y + y * MAP.cellH);
      }
    }
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      context.fillStyle = PALETTE.enemy;
      context.fillText(ENEMIES[e.kind].char, MAP.x + e.x * MAP.cellW, MAP.y + e.y * MAP.cellH);
    }
    context.fillStyle = PALETTE.player;
    context.fillText('@', MAP.x + state.player.x * MAP.cellW, MAP.y + state.player.y * MAP.cellH);
    // Legend under the map.
    text('@ you   r Raider (chases)   s Sniper (shoots)   w Guard (holds post)   B Beast', MAP.x, MAP.y + MAP.rows * MAP.cellH + 8, 15, PALETTE.muted);
    text('# wall   . trail   = chasm (Rope)   % ice (Crampons)   x bramble (Torch)   > way down', MAP.x, MAP.y + MAP.rows * MAP.cellH + 30, 15, PALETTE.muted);
  }

  function drawPanel(state, screen) {
    const px = PANEL.x; const pw = PANEL.width;
    context.fillStyle = PALETTE.panel;
    context.fillRect(px - 8, 8, pw + 16, FIELD.height - 16);
    context.strokeStyle = PALETTE.panelEdge;
    context.strokeRect(px - 8, 8, pw + 16, FIELD.height - 16);
    let y = 22;
    text('WHEN THE MOUNTAIN CALLS', px, y, 17, PALETTE.title, 'left', true); y += 26;
    text(`Seed ${state.seed}`, px, y, 16, PALETTE.text); y += 24;
    const region = state.regionsVisited.length;
    const cur = (state.player ? regionOfPlayer(state) : 0);
    text(`Region ${cur + 1}/9 — ${REGIONS[cur]}`, px, y, 16, PALETTE.text); y += 24;
    text(`Regions seen: ${region}/9`, px, y, 15, PALETTE.muted); y += 26;
    text('QUEST', px, y, 14, PALETTE.muted, 'left', true); y += 20;
    for (const line of wrap(state.quest.verb + (state.questDone ? ' — DONE, head down!' : ''), 30)) { text(line, px, y, 16, PALETTE.bright, 'left', true); y += 21; }
    text('CLUE', px, y, 14, PALETTE.muted, 'left', true); y += 20;
    for (const line of wrap(state.quest.clue, 30)) { text(line, px, y, 15, PALETTE.text); y += 19; }
    y += 6;
    text(`Gear: ${state.gear.length ? state.gear.join(', ') : 'none yet'}`, px, y, 16, PALETTE.text); y += 24;
    text(`Stones: ${state.stones}    Foes beaten: ${state.kills}`, px, y, 15, PALETTE.text); y += 26;
    const hpColor = state.player.hp <= 6 ? PALETTE.hp : PALETTE.text;
    text(`HP ${state.player.hp}/${state.player.maxHp}`, px, y, 18, hpColor, 'left', true); y += 26;
    context.fillStyle = '#2a3040';
    context.fillRect(px, y, pw, 12);
    context.fillStyle = PALETTE.hp;
    context.fillRect(px, y, pw * (state.player.hp / state.player.maxHp), 12);
    y += 22;
    text(`Turn ${state.turn}`, px, y, 16, PALETTE.text); y += 28;
    if (state.passChanged) { text('THE PASS HAS CHANGED', px, y, 15, PALETTE.bright, 'left', true); y += 22; }
    text('LOG', px, y, 14, PALETTE.muted, 'left', true); y += 20;
    // While an encounter menu is open, keep the log short so the menu fits the panel.
    const shownLog = state.encounter ? state.log.slice(-2) : state.log.slice(-4);
    for (const line of shownLog) {
      for (const w of wrap(line, 30)) { text(w, px, y, 14, PALETTE.log); y += 18; }
    }
    y += 8;
    if (state.encounter && screen === SCREEN_PLAY) {
      text('— ENCOUNTER —', px, y, 15, PALETTE.menu, 'left', true); y += 22;
      for (const line of encounterMenuLines(state.encounter, state.stones, state.gear.includes('torch'), state.chokeBonus)) {
        for (const w of wrap(line, 32)) { text(w, px, y, 13, PALETTE.menu); y += 16; }
      }
    } else if (screen === SCREEN_PLAY) {
      text('Move: arrows / WASD / vi-keys', px, y, 14, PALETTE.muted); y += 19;
      text('. wait    R rest (+4 HP)', px, y, 14, PALETTE.muted); y += 19;
      text('1-4 in an encounter', px, y, 14, PALETTE.muted); y += 19;
    }
    // The credits line is wrapped to the panel so it never runs off the edge.
    // While an encounter menu fills the panel, the credits wait — the title and
    // run-over screens always show them.
    if (!state.encounter) {
      const creditLines = wrap(CREDITS, 30);
      creditLines.forEach((line, i) => text(line, px, FIELD.height - 30 - (creditLines.length - 1 - i) * 15, 12, PALETTE.muted));
    }
  }

  function regionOfPlayer(state) {
    const col = Math.min(2, Math.floor(state.player.x / 21));
    const row = Math.min(2, Math.floor(state.player.y / 8));
    return row * 3 + col;
  }

  // The title and run-over overlays cover only the map area, never the side panel:
  // the cover must show the title AND the full panel (seed, region, quest, clue, gear).
  const MAP_AREA_W = PANEL.x - 8;
  const MAP_CX = MAP_AREA_W / 2;

  function drawTitle(state, best) {
    context.fillStyle = 'rgba(13,15,20,0.88)';
    context.fillRect(0, 0, MAP_AREA_W, FIELD.height);
    text('WHEN THE MOUNTAIN CALLS', MAP_CX, 120, 52, PALETTE.title, 'center', true);
    text('THE ASCII ROGUELIKE', MAP_CX, 190, 28, PALETTE.text, 'center', true);
    text('Nine regions. One @. One quest per mountain.', MAP_CX, 250, 20, PALETTE.muted, 'center');
    text(`Seed ${state.seed} — Quest: ${state.quest.verb}`, MAP_CX, 290, 20, PALETTE.bright, 'center', true);
    for (const [i, line] of wrap(state.quest.clue, 46).entries())
      text(line, MAP_CX, 326 + i * 26, 19, PALETTE.text, 'center');
    text('Move: arrows / WASD / vi-keys — . wait — R rest', MAP_CX, 420, 19, PALETTE.text, 'center');
    text('Foes give you a real choice: attack, fall back, throw a stone, flare the torch.', MAP_CX, 452, 19, PALETTE.text, 'center');
    text('Death ends the run. Finish the quest, then walk back down to >.', MAP_CX, 484, 19, PALETTE.text, 'center');
    text('Nine regions, one true clue, gear that opens the way.', MAP_CX, 512, 19, PALETTE.muted, 'center');
    text('Press Space or click to climb', MAP_CX, 540, 22, PALETTE.bright, 'center', true);
    text(CREDITS, MAP_CX, 640, 14, PALETTE.muted, 'center');
  }

  function drawOver(state) {
    context.fillStyle = 'rgba(13,15,20,0.90)';
    context.fillRect(0, 0, MAP_AREA_W, FIELD.height);
    const won = state.over.outcome === 'VICTORY';
    text(state.over.outcome, MAP_CX, 130, 56, won ? PALETTE.bright : PALETTE.hp, 'center', true);
    text(state.over.title, MAP_CX, 205, 26, PALETTE.text, 'center', true);
    const stats = [
      `Seed ${state.seed} — Quest: ${state.quest.verb} (${state.questDone ? 'done' : 'not done'})`,
      `Turns ${state.turn} — Regions seen ${state.regionsVisited.length}/9 — Foes beaten ${state.kills}`,
      `Gear found: ${state.gear.length ? state.gear.join(', ') : 'none'} — HP ${state.player.hp}/${state.player.maxHp}`,
    ];
    stats.forEach((s, i) => text(s, MAP_CX, 280 + i * 32, 20, PALETTE.text, 'center'));
    text('Press Space or click to climb again', MAP_CX, 430, 22, PALETTE.bright, 'center', true);
    text(CREDITS, MAP_CX, 640, 14, PALETTE.muted, 'center');
  }

  function draw(state, screen) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawMap(state);
    drawPanel(state, screen);
    if (screen === SCREEN_TITLE) drawTitle(state);
    else if (screen === SCREEN_OVER) drawOver(state);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
