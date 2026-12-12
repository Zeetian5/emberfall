// Screenshot staging: each scene is reached by actually playing a
// seeded climb with a greedy bot — drafting cards, taking elites,
// drinking the spoils — so every screenshot is a real render of real
// state: the deck, relics, HP and map path are earned, never painted.

import { CARD_BY_ID } from './cards.js';
import { canPlay, endTurn, playCard, startCombat } from './combat.js';
import {
  combatGold, gainRelic, reachableNodes, rollCardReward, rollFlaskDrop,
  rollRelic, startRun, travelTo,
} from './run.js';

/** Greedy bot: biggest attack first, block when hurt, else end turn. */
function botPlayTurn(game) {
  const { run, combat } = game;
  let guard = 0;
  while (!combat.over && guard++ < 24) {
    const playable = combat.hand
      .map((card, i) => ({ card, i, def: CARD_BY_ID[card.id] }))
      .filter(({ card }) => canPlay(combat, card));
    if (!playable.length) break;
    const attacks = playable.filter(({ def }) => def.type === 'attack')
      .sort((a, b) => b.def.cost - a.def.cost);
    const blocks = playable.filter(({ def }) => def.fx.some(([v]) => v === 'block'));
    const others = playable.filter(({ def }) => def.type !== 'attack');
    // Read the intents: block when the incoming hit is real.
    const incoming = combat.enemies.filter((e) => e.alive)
      .reduce((sum, e) => sum + (e.intent?.dmg ?? 0) * (e.intent?.hits ?? 1), 0);
    const pick = (incoming >= 11 && combat.playerBlock < incoming ? blocks[0] : null)
      ?? attacks[0] ?? blocks[0] ?? others[0];
    if (!pick) break;
    const target = combat.enemies.filter((e) => e.alive)
      .sort((a, b) => a.hp - b.hp)[0];
    if (!playCard(run, combat, pick.i, target)) break;
  }
  if (!combat.over) endTurn(run, combat);
}

/** Fight the current combat to the end; collect spoils like main.js. */
function botFight(game, draft = true) {
  const { run, combat } = game;
  let turns = 0;
  while (!combat.over && turns++ < 40) botPlayTurn(game);
  if (combat.over !== 'victory') return false;
  run.kills += combat.enemies.length;
  if (run.relics.includes('emberheart')) run.hp = Math.min(run.maxHp, run.hp + 6);
  run.gold += combatGold(run, combat.kind);
  if (combat.kind === 'elite') {
    const relic = rollRelic(run);
    if (relic) gainRelic(run, relic.id);
  }
  rollFlaskDrop(run);
  if (draft) {
    const choices = rollCardReward(run, combat.kind);
    const best = choices.sort((a, b) =>
      ({ rare: 3, uncommon: 2, common: 1 })[CARD_BY_ID[b.id].rarity]
      - ({ rare: 3, uncommon: 2, common: 1 })[CARD_BY_ID[a.id].rarity])[0];
    run.deck.push(best);
  }
  combat.events.length = 0;
  return true;
}

/** Choose the bot's next room: elites and fights, rest when bleeding. */
function botPickNode(game) {
  const options = reachableNodes(game.run);
  const rank = (node) => {
    if (node.type === 'boss') return -1;
    if (node.type === 'rest') return game.run.hp < game.run.maxHp * 0.45 ? 90 : 10;
    return { elite: 80, treasure: 70, combat: 60, shop: 40, event: 30 }[node.type] ?? 0;
  };
  return options.sort((a, b) => rank(b) - rank(a))[0];
}

/** Climb `floors` rooms with the bot; false if the keeper dies. */
function botClimb(game, floors) {
  for (let f = 0; f < floors; f++) {
    const node = botPickNode(game);
    if (!node || node.type === 'boss') return false;
    const type = travelTo(game.run, node);
    if (type === 'combat' || type === 'elite') {
      game.combat = startCombat(game.run, type);
      if (!botFight(game)) return false;
    } else if (type === 'treasure') {
      const relic = rollRelic(game.run);
      if (relic) gainRelic(game.run, relic.id);
    } else if (type === 'rest') {
      game.run.hp = Math.min(game.run.maxHp,
        game.run.hp + Math.floor(game.run.maxHp * 0.3));
    } else if (type === 'shop') {
      const choices = rollCardReward(game.run, 'elite');
      if (game.run.gold >= 70) { game.run.gold -= 70; game.run.deck.push(choices[0]); }
    }
    // Events: the bot walks away; the climb is the point.
  }
  return game.run.hp > 0;
}

/**
 * Settle the scene to a clean rest moment: the exchange already
 * happened (HP, statuses and piles show it), but no damage numbers
 * hang mid-air colliding with the scenery.
 */
function drainToFloaters(game) {
  for (const e of game.combat.enemies) { e.flash = 0; e.lunge = 0; }
  game.ui.heroFlash = 0;
  game.combat.events.length = 0;
  game.floaters = [];
  game.particles = [];
}

/** Filled flasks on the belt — staged shots show a belt worth reading. */
function filledFlasks(run) {
  return run.flasks.filter(Boolean).length;
}

/**
 * Stage one named scene on a fresh seeded climb. Seeds are searched
 * deterministically until the scene shows the game at its best (two
 * enemies with intents, relics on the belt, a hand worth reading).
 */
export function stageShot(name, game) {
  for (let seed = 11; seed < 3000; seed++) {
    game.seed = seed;
    game.run = startRun(seed);
    game.floaters = [];
    game.particles = [];
    game.t = 3.7;
    if (name === 'cover') {
      if (!botClimb(game, 7)) continue;
      if (game.run.hp < 42 || game.run.relics.length < 1 || filledFlasks(game.run) < 2) continue;
      // Next fight must be exactly two enemies with readable intents.
      const node = botPickNode(game);
      if (!node || (node.type !== 'combat' && node.type !== 'elite')) continue;
      travelTo(game.run, node);
      game.combat = startCombat(game.run, node.type);
      if (game.combat.enemies.length !== 2) continue;
      botPlayTurn(game); // one full exchange: damage dealt and taken
      if (game.combat.over) continue;
      // The hand on show must read as a decision: mixed types, no dupes
      // of the same card side by side, every card playable-looking.
      const handTypes = new Set(game.combat.hand.map((c) => CARD_BY_ID[c.id].type));
      const handIds = game.combat.hand.map((c) => c.id);
      if (game.combat.hand.length < 4 || handTypes.size < 2) continue;
      if (new Set(handIds).size < handIds.length - 1) continue;
      drainToFloaters(game);
      game.screen = 'combat';
      return game;
    }
    if (name === 'map') {
      if (!botClimb(game, 7)) continue;
      if (game.run.relics.length < 2 || filledFlasks(game.run) < 2 || game.run.hp < 35) continue;
      game.reachable = reachableNodes(game.run);
      game.screen = 'map';
      return game;
    }
    if (name === 'reward') {
      if (!botClimb(game, 7)) continue;
      const node = botPickNode(game);
      if (!node || (node.type !== 'combat' && node.type !== 'elite')) continue;
      travelTo(game.run, node);
      game.combat = startCombat(game.run, node.type);
      const kind = game.combat.kind;
      if (!botFight(game, false)) continue;
      const gold = combatGold(game.run, kind);
      game.run.gold += gold;
      let relic = null;
      if (kind === 'elite') {
        relic = rollRelic(game.run);
        if (relic) gainRelic(game.run, relic.id);
      }
      const choices = rollCardReward(game.run, 'elite');
      if (!choices.some((c) => CARD_BY_ID[c.id].rarity === 'rare')) continue;
      game.reward = { title: kind === 'elite' ? 'Elite Felled' : 'Victory', gold, relic, flask: null, choices };
      game.ui.hoverReward = 1;
      game.screen = 'reward';
      return game;
    }
    if (name === 'boss') {
      if (!botClimb(game, 13)) continue;
      if (game.run.hp < 30) continue;
      // Walk the last rooms to the Bellkeeper.
      let guard = 0;
      while (game.run.at?.type !== 'boss' && guard++ < 4) {
        const options = reachableNodes(game.run);
        const bossNode = options.find((n) => n.type === 'boss');
        const node = bossNode ?? botPickNode(game);
        if (!node) break;
        const type = travelTo(game.run, node);
        if (type === 'combat' || type === 'elite') {
          game.combat = startCombat(game.run, type);
          if (!botFight(game)) break;
        } else if (type === 'rest') {
          game.run.hp = Math.min(game.run.maxHp,
            game.run.hp + Math.floor(game.run.maxHp * 0.3));
        }
      }
      if (game.run.at?.type !== 'boss' || game.run.hp <= 0) continue;
      if (game.run.relics.length < 2 || filledFlasks(game.run) < 2) continue;
      game.combat = startCombat(game.run, 'boss');
      botPlayTurn(game);
      if (game.combat.over) continue;
      const bossHandIds = game.combat.hand.map((c) => c.id);
      if (game.combat.hand.length < 4 || new Set(bossHandIds).size < bossHandIds.length) continue;
      drainToFloaters(game);
      game.screen = 'combat';
      return game;
    }
  }
  // Fallback: a plain first fight still shows the game honestly.
  game.run = startRun(11);
  const node = reachableNodes(game.run)[0];
  travelTo(game.run, node);
  game.combat = startCombat(game.run, 'combat');
  game.screen = 'combat';
  return game;
}
