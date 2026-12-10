// The encounter menu: what an ordinary fight offers and what each choice does.
// Every choice is real — it changes the fight's ending, not just its flavour text.
// 1 attacks, 2 falls back to a choke point (next strike +2), 3 throws a stone to
// distract the foe for two turns, 4 flares the Torch to drive it back.
import { ENEMIES } from './config.js';

export const ENCOUNTER_CHOICES = [
  { key: '1', name: 'Attack', detail: 'Strike now (-4 HP, +2 at choke)' },
  { key: '2', name: 'Fall back', detail: 'Retreat; next strike +2' },
  { key: '3', name: 'Throw a stone', detail: 'Distract the foe for 2 turns' },
  { key: '4', name: 'Flare the Torch', detail: 'Drive the foe back (needs Torch)' },
];

/** The menu lines render.js draws while an encounter is open. */
export function encounterMenuLines(foe, stones, hasTorch, chokeBonus) {
  const lines = [
    `${ENEMIES[foe.kind].name} (${foe.hp}/${foe.maxHp} HP) — ${ENEMIES[foe.kind].style}`,
    chokeBonus ? 'You hold a choke point: next strike +2.' : 'Choose wisely:',
  ];
  for (const c of ENCOUNTER_CHOICES) {
    let note = c.detail;
    if (c.key === '3') note += ` — ${stones} left`;
    if (c.key === '4' && !hasTorch) note += ' — you have none';
    lines.push(`  [${c.key}] ${c.name} — ${note}`);
  }
  return lines;
}

/** One line naming the foe for the log and the panel. */
export function describeFoe(foe) {
  return `${ENEMIES[foe.kind].name} (${foe.hp} HP, ${ENEMIES[foe.kind].style})`;
}

/** True when the player can still use the stone choice. */
export function canThrowStone(stones) {
  return stones > 0;
}
