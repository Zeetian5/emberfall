// Emberfall's combat engine: piles, energy, intents and statuses.
// Pure state transitions — render.js draws the state, input.js calls in,
// and every hit appends an event the renderer turns into damage numbers,
// flashes and shake. Nothing here touches the DOM.

import { CARD_BY_ID, ENEMIES, FLASK_BY_ID, encounterFor } from './cards.js';

/** Fresh combat against an encounter on the given floor. */
export function startCombat(run, kind) {
  const rng = run.rng;
  const ids = encounterFor(rng, run.floor, kind);
  const scale = kind === 'boss' ? 1 : 1 + Math.max(0, run.floor - 3) * 0.03;
  const enemies = ids.map((id, i) => {
    const def = ENEMIES[id];
    const hp = Math.round(rng.int(def.hp[0], def.hp[1]) * scale);
    return {
      id, def, name: def.name, kind: def.kind, slot: i,
      hp, maxHp: hp, block: 0, statuses: {}, intent: null,
      moveIndex: rng.int(0, def.moves.length - 1), alive: true,
      flash: 0, lunge: 0, bobSeed: rng.range(0, Math.PI * 2),
    };
  });
  const combat = {
    kind, enemies, turn: 0, energy: 0, maxEnergy: 3,
    drawPile: rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discardPile: [], exhaustPile: [],
    playerBlock: 0, playerStatuses: {}, powers: [],
    firstAttackBonus: run.relics.includes('glassflame') ? 8 : 0,
    events: [], over: null, log: [],
  };
  if (run.relics.includes('ashcrown')) combat.maxEnergy += 1;
  if (run.relics.includes('compass')) combat.playerBlock += 8;
  if (run.relics.includes('whetstone')) combat.playerStatuses.might = 1;
  if (run.relics.includes('tidepearl')) combat.playerStatuses.focus = 1;
  if (run.relics.includes('cinderboots')) {
    for (const e of enemies) e.statuses.burn = (e.statuses.burn ?? 0) + 3;
  }
  for (const e of enemies) rollIntent(run, combat, e);
  beginPlayerTurn(run, combat);
  return combat;
}

/** Choose an enemy's next move; the intent is shown before it lands. */
export function rollIntent(run, combat, enemy) {
  const moves = enemy.def.moves;
  // Boss enrages under half health: heavier tolls, no shroud.
  let pool = moves;
  if (enemy.def.boss && enemy.hp < enemy.maxHp / 2) {
    pool = moves.filter((m) => m.kind !== 'block');
  }
  enemy.moveIndex = (enemy.moveIndex + 1) % pool.length;
  const move = { ...pool[enemy.moveIndex] };
  const scale = enemy.def.boss ? 1 : 1 + Math.max(0, run.floor - 3) * 0.025;
  if (move.dmg) move.dmg = Math.round(move.dmg * scale);
  enemy.intent = move;
}

/** Damage an enemy would deal right now, statuses included. */
export function intentDamage(combat, enemy) {
  const m = enemy.intent;
  if (!m || !m.dmg) return 0;
  let dmg = m.dmg + (enemy.statuses.might ?? 0);
  if (enemy.statuses.dimmed) dmg = Math.floor(dmg * 0.75);
  return Math.max(0, dmg);
}

function pushEvent(combat, event) {
  combat.events.push({ t: 0, ...event });
}

/** Deal damage to an enemy through Block; returns HP lost. */
export function damageEnemy(run, combat, enemy, raw, source) {
  if (!enemy.alive) return 0;
  let dmg = raw;
  if (source === 'attack' && enemy.statuses.cracked) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const lost = Math.min(enemy.hp, dmg - blocked);
  enemy.hp -= lost;
  enemy.flash = 1;
  pushEvent(combat, { kind: 'dmg', slot: enemy.slot, amount: dmg, blocked, burn: source === 'burn' });
  if (enemy.hp <= 0) {
    enemy.alive = false;
    pushEvent(combat, { kind: 'death', slot: enemy.slot });
    combat.log.push(`${enemy.name} crumbles to ash.`);
  }
  return lost;
}

/** Deal damage to the player through Block; Thorns answers back. */
export function damagePlayer(run, combat, raw, attacker) {
  let dmg = raw;
  if (combat.playerStatuses.cracked) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(combat.playerBlock, dmg);
  combat.playerBlock -= blocked;
  const lost = Math.min(run.hp, dmg - blocked);
  run.hp -= lost;
  pushEvent(combat, { kind: 'playerDmg', amount: dmg, blocked });
  if (lost > 0) pushEvent(combat, { kind: 'shake', amount: Math.min(10, 3 + lost) });
  const thorns = combat.playerStatuses.thorns ?? 0;
  if (thorns > 0 && attacker && attacker.alive) {
    damageEnemy(run, combat, attacker, thorns, 'thorns');
  }
  if (run.hp <= 0) {
    if (run.relics.includes('phoenixfeather') && !run.featherUsed) {
      run.featherUsed = true;
      run.hp = Math.ceil(run.maxHp * 0.3);
      combat.log.push('The Phoenix Feather burns — you rise!');
      pushEvent(combat, { kind: 'revive' });
    } else {
      combat.over = 'defeat';
    }
  }
  return lost;
}

function applyStatus(combat, target, status, amt) {
  target.statuses[status] = (target.statuses[status] ?? 0) + amt;
}

/** Draw n cards, reshuffling the discard when the deck runs dry. */
export function drawCards(run, combat, n) {
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= 10) return;
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = run.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      pushEvent(combat, { kind: 'shuffle' });
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

/** Start of the player's turn: Block fades, Burn ticks, energy refills. */
export function beginPlayerTurn(run, combat) {
  combat.turn += 1;
  combat.playerBlock = 0;
  // Your Burn ticks at the start of your turn, then fades by one.
  const burn = combat.playerStatuses.burn ?? 0;
  if (burn > 0) {
    run.hp -= burn;
    pushEvent(combat, { kind: 'playerDmg', amount: burn, blocked: 0, burn: true });
    combat.playerStatuses.burn = burn - 1;
    if (run.hp <= 0) { combat.over = 'defeat'; return; }
  }
  for (const s of ['cracked', 'dimmed']) {
    if (combat.playerStatuses[s]) combat.playerStatuses[s] -= 1;
  }
  combat.energy = combat.maxEnergy;
  if (combat.turn === 1 && run.relics.includes('bellowsrelic')) combat.energy += 1;
  let draw = 5 + (run.relics.includes('lantern') ? 1 : 0);
  for (const power of combat.powers) {
    if (power.id === 'kilnheart') { combat.energy += power.amt; draw += 1; }
    if (power.id === 'wildfire') {
      for (const e of combat.enemies) if (e.alive) applyStatus(combat, e, 'burn', power.amt);
    }
  }
  drawCards(run, combat, draw);
}

/** Can this hand card be played right now? */
export function canPlay(combat, card) {
  const def = CARD_BY_ID[card.id];
  if (def.type === 'curse') return false;
  return def.cost <= combat.energy;
}

/** Play hand[index] at an enemy (or null for self/all cards). */
export function playCard(run, combat, index, target) {
  const card = combat.hand[index];
  if (!card || !canPlay(combat, card)) return false;
  const def = CARD_BY_ID[card.id];
  combat.energy -= def.cost;
  combat.hand.splice(index, 1);
  const fx = card.up && def.up ? def.up : def.fx;
  const targets = def.target === 'all'
    ? combat.enemies.filter((e) => e.alive)
    : def.target === 'enemy' ? [target ?? combat.enemies.find((e) => e.alive)] : [];
  let firstHit = true;
  for (const [verb, amt, extra] of fx) {
    switch (verb) {
      case 'dmg': {
        const hits = extra ?? 1;
        for (let h = 0; h < hits; h++) {
          for (const enemy of targets) {
            if (!enemy || !enemy.alive) continue;
            let dmg = amt + (combat.playerStatuses.might ?? 0);
            if (combat.playerStatuses.dimmed) dmg = Math.floor(dmg * 0.75);
            if (firstHit && combat.firstAttackBonus) {
              dmg += combat.firstAttackBonus;
              combat.firstAttackBonus = 0;
            }
            damageEnemy(run, combat, enemy, Math.max(0, dmg), 'attack');
          }
          firstHit = false;
        }
        pushEvent(combat, { kind: 'slash', slot: targets[0]?.slot ?? -1 });
        break;
      }
      case 'block': combat.playerBlock += amt + (combat.playerStatuses.focus ?? 0); pushEvent(combat, { kind: 'block' }); break;
      case 'draw': drawCards(run, combat, amt); break;
      case 'energy': combat.energy += amt; break;
      case 'heal': run.hp = Math.min(run.maxHp, run.hp + amt); pushEvent(combat, { kind: 'heal', amount: amt }); break;
      case 'gold': run.gold += amt; break;
      case 'burn': for (const e of targets) if (e?.alive) applyStatus(combat, e, 'burn', amt); break;
      case 'cracked': for (const e of targets) if (e?.alive) applyStatus(combat, e, 'cracked', amt); break;
      case 'dimmed': for (const e of targets) if (e?.alive) applyStatus(combat, e, 'dimmed', amt); break;
      case 'might': combat.playerStatuses.might = (combat.playerStatuses.might ?? 0) + amt; break;
      case 'focus': combat.playerStatuses.focus = (combat.playerStatuses.focus ?? 0) + amt; break;
      case 'thorns': combat.playerStatuses.thorns = (combat.playerStatuses.thorns ?? 0) + amt; break;
      case 'loseHp': run.hp -= amt; pushEvent(combat, { kind: 'playerDmg', amount: amt, blocked: 0 }); break;
      case 'power': combat.powers.push({ id: amt, amt: extra }); break;
      default: break;
    }
  }
  if (def.type === 'power' || def.exhaust) combat.exhaustPile.push(card);
  else combat.discardPile.push(card);
  combat.log.push(`Played ${def.name}${card.up ? '+' : ''}.`);
  checkVictory(run, combat);
  return true;
}

/** Drink a flask from the belt. */
export function useFlask(run, combat, slot, target) {
  const flaskId = run.flasks[slot];
  if (!flaskId) return false;
  const def = FLASK_BY_ID[flaskId];
  run.flasks[slot] = null;
  if (def.id === 'emberflask') {
    const enemy = target ?? combat.enemies.find((e) => e.alive);
    if (enemy) damageEnemy(run, combat, enemy, 20, 'flask');
  } else if (def.id === 'wardflask') combat.playerBlock += 12;
  else if (def.id === 'surgeflask') { combat.energy += 2; drawCards(run, combat, 2); }
  else if (def.id === 'mendingflask') run.hp = Math.min(run.maxHp, run.hp + 15);
  else if (def.id === 'sootflask') {
    for (const e of combat.enemies) if (e.alive) applyStatus(combat, e, 'dimmed', 3);
  }
  combat.log.push(`Drank ${def.name}.`);
  checkVictory(run, combat);
  return true;
}

function checkVictory(run, combat) {
  if (!combat.over && combat.enemies.every((e) => !e.alive)) {
    combat.over = 'victory';
  }
}

/**
 * End the player's turn: hand discards, enemies act on their intents
 * (Burn ticks first), then a fresh turn begins.
 */
export function endTurn(run, combat) {
  if (combat.over) return;
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  for (const enemy of combat.enemies) {
    if (!enemy.alive || combat.over) continue;
    enemy.block = 0;
    const burn = enemy.statuses.burn ?? 0;
    if (burn > 0) {
      damageEnemy(run, combat, enemy, burn, 'burn');
      enemy.statuses.burn = burn - 1;
      if (!enemy.alive) continue;
    }
    for (const s of ['cracked', 'dimmed']) {
      if (enemy.statuses[s]) enemy.statuses[s] -= 1;
    }
    const move = enemy.intent;
    enemy.lunge = 1;
    if (move.kind === 'attack' || move.kind === 'attackDebuff') {
      const hits = move.hits ?? 1;
      for (let h = 0; h < hits; h++) {
        damagePlayer(run, combat, intentDamage(combat, enemy), enemy);
        if (combat.over) return;
      }
      if (move.kind === 'attackDebuff') {
        combat.playerStatuses[move.status] = (combat.playerStatuses[move.status] ?? 0) + move.amt;
      }
    } else if (move.kind === 'block') {
      enemy.block += move.amt;
    } else if (move.kind === 'buff') {
      enemy.statuses[move.status] = (enemy.statuses[move.status] ?? 0) + move.amt;
    } else if (move.kind === 'debuff') {
      combat.playerStatuses[move.status] = (combat.playerStatuses[move.status] ?? 0) + move.amt;
    }
    combat.log.push(`${enemy.name}: ${move.label}.`);
    rollIntent(run, combat, enemy);
  }
  checkVictory(run, combat);
  if (!combat.over) beginPlayerTurn(run, combat);
}
