// Every tuning number, colour and piece of text in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. All art is ASCII text only: no images, no audio, no network.
export const FIELD = { width: 1280, height: 720 };
export const MAP = { cols: 64, rows: 26, x: 16, y: 16, cellW: 15, cellH: 22 };
export const PANEL = { x: 992, y: 16, width: 272 };

export const PLAYER = { maxHp: 30, damage: 4, chokeBonus: 2, restHeal: 4 };
export const STONES_START = 3;

export const QUESTS = [
  { type: 'relic', verb: 'RECOVER THE RELIC', target: '*', targetName: 'Sun Relic',
    clue: 'The Sun Relic waits in Region 9, beyond the chasm. The Rope in Region 4 gets you across.' },
  { type: 'curse', verb: 'BREAK THE CURSE', target: 'A', targetName: 'Curse Altar',
    clue: 'The Curse Altar stands in Region 9, beyond the chasm. The Rope in Region 4 gets you across.' },
  { type: 'beast', verb: 'DRIVE OUT THE BEAST', target: 'B', targetName: 'Pass Beast',
    clue: 'The Pass Beast lairs in Region 9, beyond the chasm. The Rope in Region 4 gets you across.' },
];

export const REGIONS = [
  'Trailhead', 'Pine Shelf', 'Torch Hollow', 'Rope Crag', 'Wind Gap',
  'Ice Field', 'Echo Stair', 'Old Quarry', 'High Summit',
];

export const GEAR = {
  rope: { char: 'R', name: 'Rope', note: 'cross the chasm (=)' },
  crampons: { char: 'C', name: 'Crampons', note: 'walk the ice (%) unhurt' },
  torch: { char: 'T', name: 'Torch', note: 'burn bramble (x), scare foes' },
};

export const ENEMIES = {
  raider: { char: 'r', name: 'Raider', hp: 6, dmg: 2, style: 'chaser' },
  sniper: { char: 's', name: 'Sniper', hp: 6, dmg: 2, style: 'shooter' },
  guard: { char: 'w', name: 'Guard', hp: 8, dmg: 3, style: 'guard' },
  beast: { char: 'B', name: 'Pass Beast', hp: 16, dmg: 3, style: 'chaser' },
};

export const PALETTE = {
  backdrop: '#0d0f14', panel: '#161a22', panelEdge: '#3a4152',
  text: '#f2f0e4', muted: '#9aa3b2', bright: '#ffd75e', hp: '#ff6b5e',
  wall: '#6b7280', floor: '#c9c2a8', chasm: '#4fc3f7', ice: '#9be7ff',
  bramble: '#7fb069', exit: '#ffd75e', relic: '#ffd75e', enemy: '#ff8a5c',
  player: '#ffffff', log: '#b8c0cc', menu: '#ffd75e', title: '#ffd75e',
};

export const FONT = '"Courier New", ui-monospace, monospace';
export const VERSION = '1.0.0';
export const CREDITS = 'Original game by seviragrup45 — ASCII only, no audio, no images';
