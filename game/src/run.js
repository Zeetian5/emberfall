// The climb itself: run state, the branching map of the Ashen Spire,
// and everything that happens between fights — card rewards, relics,
// the merchant, rest sites and strange little events.

import { CARDS, FLASKS, RELICS, starterDeck } from './cards.js';
import { createRandom } from './random.js';

export const MAP_ROWS = 15; // row 14 is the Bellkeeper
export const MAP_COLS = 7;

export const NODE = {
  combat: { label: 'Combat', icon: 'blade' },
  elite: { label: 'Elite', icon: 'crown' },
  rest: { label: 'Rest Site', icon: 'hearth' },
  shop: { label: 'Merchant', icon: 'coin' },
  event: { label: 'Unknown', icon: 'spark' },
  treasure: { label: 'Treasure', icon: 'chest' },
  boss: { label: 'The Bellkeeper', icon: 'bell' },
};

/** A fresh climb: 75 HP, the starter deck, 99 gold, a new map. */
export function startRun(seed) {
  const rng = createRandom(seed);
  const run = {
    seed, rng, floor: 0, hp: 75, maxHp: 75, gold: 99,
    deck: starterDeck(), relics: [], flasks: [null, null, null],
    featherUsed: false, map: generateMap(rng), at: null,
    visited: [], kills: 0, cardsPlayed: 0, startedAt: Date.now(),
  };
  return run;
}

/**
 * Branching map: six paths wander up 15 rows, merging and splitting,
 * so every climb offers real route choices. Row 8 is treasure, row 13
 * is a rest site before the boss, elites and shops are sprinkled with
 * rules (no elite before floor 5, no rest in the first rows).
 */
export function generateMap(rng) {
  const nodes = [];
  const byKey = new Map();
  const key = (row, col) => `${row}:${col}`;
  const nodeAt = (row, col) => {
    const k = key(row, col);
    if (!byKey.has(k)) {
      const node = { row, col, type: 'combat', next: [], x: 0, y: 0 };
      byKey.set(k, node);
      nodes.push(node);
    }
    return byKey.get(k);
  };
  for (let path = 0; path < 6; path++) {
    let col = rng.int(0, MAP_COLS - 1);
    let prev = nodeAt(0, col);
    for (let row = 1; row < MAP_ROWS - 1; row++) {
      col = Math.max(0, Math.min(MAP_COLS - 1, col + rng.int(-1, 1)));
      const node = nodeAt(row, col);
      if (!prev.next.includes(node)) prev.next.push(node);
      prev = node;
    }
  }
  const boss = nodeAt(MAP_ROWS - 1, 3);
  boss.type = 'boss';
  for (const node of nodes) {
    if (node.row === MAP_ROWS - 2 && !node.next.includes(boss)) node.next.push(boss);
  }
  for (const node of nodes) {
    if (node.type === 'boss') continue;
    if (node.row === 0) node.type = 'combat';
    else if (node.row === 8) node.type = 'treasure';
    else if (node.row === MAP_ROWS - 2) node.type = 'rest';
    else {
      node.type = rng.weighted([
        ['combat', 46], ['event', 20], ['elite', node.row >= 5 ? 13 : 0],
        ['rest', node.row >= 3 ? 11 : 0], ['shop', 10],
      ]);
    }
    node.x = node.col + rng.range(-0.18, 0.18);
    node.y = node.row + rng.range(-0.12, 0.12);
  }
  boss.x = 3; boss.y = MAP_ROWS - 1;
  return { nodes, boss };
}

/** Nodes the player may travel to next (row 0 at the start). */
export function reachableNodes(run) {
  if (!run.at) return run.map.nodes.filter((n) => n.row === 0);
  return run.at.next;
}

/** Travel to a node; returns its type so main.js can open the screen. */
export function travelTo(run, node) {
  run.at = node;
  run.floor = node.row + 1;
  run.visited.push(node);
  return node.type;
}

/** Roll a card reward: rarity by floor and fight kind, 3 choices. */
export function rollCardReward(run, kind) {
  const pool = CARDS.filter((c) => ['common', 'uncommon', 'rare'].includes(c.rarity));
  const choices = [];
  const seen = new Set();
  while (choices.length < 3) {
    const rarity = run.rng.weighted([
      ['common', kind === 'elite' ? 30 : 58],
      ['uncommon', 34],
      ['rare', kind === 'elite' ? 22 : 8],
    ]);
    const card = run.rng.pick(pool.filter((c) => c.rarity === rarity));
    if (seen.has(card.id)) continue;
    seen.add(card.id);
    choices.push({ id: card.id, up: run.rng.chance(0.12) });
  }
  return choices;
}

/** A relic the player does not own yet, or null when the shelf is bare. */
export function rollRelic(run) {
  const left = RELICS.filter((r) => !run.relics.includes(r.id));
  return left.length ? run.rng.pick(left) : null;
}

/** Grant a relic, applying its one-time effects. */
export function gainRelic(run, relicId) {
  run.relics.push(relicId);
  if (relicId === 'ironbark') { run.maxHp += 12; run.hp += 12; }
  if (relicId === 'ashcrown') { run.maxHp -= 10; run.hp = Math.min(run.hp, run.maxHp); }
}

/** Gold for winning a fight, Merchant's Purse included. */
export function combatGold(run, kind) {
  let gold = kind === 'elite' ? run.rng.int(35, 55)
    : kind === 'boss' ? 120 : run.rng.int(12, 24);
  if (run.relics.includes('purse')) gold = Math.round(gold * 1.25);
  return gold;
}

/** Maybe drop a flask after combat (40%, into an empty belt slot). */
export function rollFlaskDrop(run) {
  const slot = run.flasks.indexOf(null);
  if (slot < 0 || !run.rng.chance(0.4)) return null;
  const flask = run.rng.pick(FLASKS);
  run.flasks[slot] = flask.id;
  return flask;
}

/** The merchant's stock: 5 cards, 2 relics, 2 flasks, card removal. */
export function rollShop(run) {
  const cards = rollCardReward(run, 'elite')
    .concat(rollCardReward(run, 'combat'))
    .slice(0, 5)
    .map((c) => ({ ...c, price: run.rng.int(45, 95), sold: false }));
  const relics = [];
  const left = RELICS.filter((r) => !run.relics.includes(r.id));
  for (const relic of run.rng.sample(left, Math.min(2, left.length))) {
    relics.push({ id: relic.id, price: run.rng.int(130, 190), sold: false });
  }
  const flasks = run.rng.sample(FLASKS, 2)
    .map((f) => ({ id: f.id, price: run.rng.int(40, 65), sold: false }));
  return { cards, relics, flasks, removalPrice: 75, removalUsed: false };
}

export const EVENTS = [
  {
    id: 'shrine', title: 'Shrine of Cold Ash',
    text: 'A shrine of grey ash, still warm at the centre. An offering bowl waits, empty for a century.',
    choices: [
      { label: 'Offer 40 gold', detail: 'Gain a random relic.', can: (run) => run.gold >= 40,
        apply: (run) => { run.gold -= 40; const r = rollRelic(run); if (r) gainRelic(run, r.id); return r ? `The ash parts. You take the ${r.name}.` : 'The ash is silent.'; } },
      { label: 'Kneel and rest', detail: 'Heal 18 HP.',
        apply: (run) => { run.hp = Math.min(run.maxHp, run.hp + 18); return 'Warmth seeps back into your bones.'; } },
      { label: 'Walk away', detail: 'Nothing happens.', apply: () => 'You climb on.' },
    ],
  },
  {
    id: 'forge', title: 'The Abandoned Forge',
    text: 'Bellows sigh on their own. The anvil is hot, the tools laid out as if the smith stepped away a moment ago.',
    choices: [
      { label: 'Work the anvil', detail: 'Upgrade a random card.',
        apply: (run) => { const c = run.rng.pick(run.deck.filter((d) => !d.up)); if (c) c.up = true; return c ? 'Sparks fly. A card comes back keener.' : 'Nothing left to sharpen.'; } },
      { label: 'Melt your burdens', detail: 'Remove a random starter card.',
        apply: (run) => { const i = run.deck.findIndex((d) => d.id === 'strike' || d.id === 'guard'); if (i >= 0) run.deck.splice(i, 1); return 'The slag takes it. You feel lighter.'; } },
      { label: 'Leave it be', detail: 'Nothing happens.', apply: () => 'The bellows sigh behind you.' },
    ],
  },
  {
    id: 'gambler', title: 'The Cinder Gambler',
    text: 'A figure of bundled rags shakes a cup of glowing dice. "Double or ash, keeper. The spire loves a wager."',
    choices: [
      { label: 'Wager 50 gold', detail: '50%: win 110 gold. Else lose it.', can: (run) => run.gold >= 50,
        apply: (run) => { if (run.rng.chance(0.5)) { run.gold += 60; return 'The dice land bright. The gambler pays, grinning.'; } run.gold -= 50; return 'Ash. The gambler bows and is gone.'; } },
      { label: 'Decline', detail: 'Nothing happens.', apply: () => '"Another floor, then."' },
    ],
  },
  {
    id: 'library', title: 'The Burnt Library',
    text: 'Shelves of fused glass. One book survived, its pages edged in gold leaf that never tarnished.',
    choices: [
      { label: 'Read the surviving book', detail: 'Add a random rare card.',
        apply: (run) => { const rares = CARDS.filter((c) => c.rarity === 'rare'); const c = run.rng.pick(rares); run.deck.push({ id: c.id, up: false }); return `You memorise ${c.name}.`; } },
      { label: 'Take the gold leaf', detail: 'Gain 70 gold. Gain a curse.',
        apply: (run) => { run.gold += 70; run.deck.push({ id: 'damp', up: false }); return 'Rich, and somehow heavier.'; } },
    ],
  },
];

/** Score shown on the victory / defeat summary. */
export function runScore(run, victory) {
  return run.floor * 40 + run.kills * 25 + run.deck.length * 5
    + run.relics.length * 60 + (victory ? 500 + run.hp * 4 : 0);
}
