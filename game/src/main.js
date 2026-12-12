// Emberfall's conductor: screens (title, map, combat, reward, shop,
// rest, event, summary), the frame loop, and turning combat events into
// damage numbers, particles and sound. Rules live in combat.js and
// run.js; pixels live in render.js; this file only conducts.

import { CARD_BY_ID, FLASK_BY_ID, RELIC_BY_ID } from './cards.js';
import {
  canPlay, endTurn, playCard, startCombat, useFlask,
} from './combat.js';
import {
  EVENTS, combatGold, gainRelic, reachableNodes, rollCardReward,
  rollFlaskDrop, rollRelic, rollShop, runScore, startRun, travelTo,
} from './run.js';
import {
  END_TURN_RECT, HERO_POS, TITLE_BUTTONS, VIEW_H, VIEW_W, choiceRects,
  drawChoice, drawCombat, drawDeck, drawHowTo, drawMap, drawPicker,
  drawReward, drawShop, drawSummary, drawTitle, enemyPos, handCardRects,
  mapNodePos, rewardCardRects, shopRects,
} from './render.js';
import { attachInput, inside } from './input.js';
import { initAudio, sfx, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || (Date.now() % 1000000000);

export const game = {
  screen: 'title',
  seed,
  run: null,
  combat: null,
  reward: null,
  shop: null,
  choice: null,
  picker: null,
  summary: null,
  reachable: [],
  floaters: [],
  particles: [],
  t: 0,
  ui: {
    hoverCard: -1, selectedCard: null, targetSlot: -1, hoverEndTurn: false,
    hoverButton: null, hoverNode: null, hoverReward: -1, hoverShop: null,
    hoverChoice: -1, hoverPicker: null, shake: 0, heroFlash: 0, message: '',
    pendingFlask: null,
  },
};

function newRun() {
  game.run = startRun(game.seed);
  game.reachable = reachableNodes(game.run);
  game.screen = 'map';
  sfx('bell');
}

function openNode(node) {
  const type = travelTo(game.run, node);
  game.ui.message = '';
  if (type === 'combat' || type === 'elite' || type === 'boss') {
    game.combat = startCombat(game.run, type);
    game.screen = 'combat';
    sfx(type === 'boss' ? 'bell' : 'card');
  } else if (type === 'shop') {
    game.shop = rollShop(game.run);
    game.screen = 'shop';
  } else if (type === 'rest') {
    game.choice = {
      icon: 'hearth', title: 'Rest Site',
      text: 'A hearth of banked coals, a whetstone, a moment to breathe. The bell is quiet here.',
      result: null,
      choices: [
        { label: 'Rest', detail: `Heal ${Math.floor(game.run.maxHp * 0.3)} HP (30% of max).`,
          apply: (run) => { run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3)); return 'You sleep beside the coals and wake steadier.'; } },
        { label: 'Smith', detail: 'Upgrade a card in your deck.',
          apply: () => { openPicker('Upgrade a card', true); return null; } },
      ],
    };
    game.screen = 'choice';
  } else if (type === 'treasure') {
    const relic = rollRelic(game.run);
    game.choice = {
      icon: 'chest', title: 'Treasure',
      text: 'A chest of black iron, warm to the touch. Inside, something that remembers fire.',
      result: null,
      choices: [
        { label: 'Open the chest', detail: relic ? `Gain the ${relic.name}.` : 'Gain 90 gold.',
          apply: (run) => {
            if (relic) { gainRelic(run, relic.id); return `${relic.name}: ${relic.text}`; }
            run.gold += 90; return 'Ninety gold coins, still warm.';
          } },
      ],
    };
    game.screen = 'choice';
  } else {
    const event = game.run.rng.pick(EVENTS);
    game.choice = { icon: 'spark', title: event.title, text: event.text, result: null, choices: event.choices };
    game.screen = 'choice';
  }
}

function backToMap() {
  game.reachable = reachableNodes(game.run);
  game.screen = 'map';
  game.ui.selectedCard = null;
  game.ui.pendingFlask = null;
}

function openPicker(title, previewUp) {
  game.picker = {
    title, previewUp,
    cards: game.run.deck.filter((c) => !previewUp || !c.up),
    rects: [],
  };
  game.screen = 'picker';
}

/** Combat finished: spoils, then the draft. */
function combatWon() {
  const run = game.run;
  const kind = game.combat.kind;
  run.kills += game.combat.enemies.length;
  if (run.relics.includes('emberheart')) {
    run.hp = Math.min(run.maxHp, run.hp + 6);
  }
  if (kind === 'boss') {
    game.summary = { victory: true, score: runScore(run, true) };
    game.screen = 'summary';
    sfx('victory');
    return;
  }
  const gold = combatGold(run, kind);
  run.gold += gold;
  let relic = null;
  if (kind === 'elite') {
    relic = rollRelic(run);
    if (relic) gainRelic(run, relic.id);
  }
  const flask = rollFlaskDrop(run);
  game.reward = {
    title: kind === 'elite' ? 'Elite Felled' : 'Victory',
    gold, relic, flask,
    choices: rollCardReward(run, kind),
  };
  game.screen = 'reward';
  sfx('gold');
}

function combatLost() {
  game.summary = { victory: false, score: runScore(game.run, false) };
  game.screen = 'summary';
  sfx('defeat');
}

/** Translate combat events into floaters, particles and sound. */
function drainEvents() {
  const combat = game.combat;
  if (!combat) return;
  for (const event of combat.events.splice(0)) {
    if (event.kind === 'dmg') {
      const pos = enemyPos(combat, event.slot);
      game.floaters.push({
        x: pos.x + (Math.random() - 0.5) * 40, y: pos.y - 190 * pos.scale,
        text: event.blocked >= event.amount && event.amount > 0 ? 'Blocked' : String(event.amount),
        color: event.burn ? '#ff9a3c' : '#fff3da', t: 0, big: event.amount >= 16,
      });
      burst(pos.x, pos.y - 110 * pos.scale, event.burn ? '#ff9a3c' : '#e4572e', 10);
      sfx(event.burn ? 'burn' : 'hit');
    } else if (event.kind === 'playerDmg') {
      game.floaters.push({
        x: HERO_POS.x, y: HERO_POS.y - 230,
        text: event.amount === 0 ? 'Blocked' : `-${event.amount}`,
        color: event.burn ? '#ff9a3c' : '#ff8a6a', t: 0, big: event.amount >= 14,
      });
      game.ui.heroFlash = 1;
      if (event.amount > 0) sfx('hit');
    } else if (event.kind === 'shake') {
      game.ui.shake = event.amount;
    } else if (event.kind === 'slash') {
      sfx('slash');
    } else if (event.kind === 'block') {
      game.floaters.push({ x: HERO_POS.x, y: HERO_POS.y - 210, text: 'Block', color: '#8fb8dd', t: 0 });
      sfx('block');
    } else if (event.kind === 'heal') {
      game.floaters.push({ x: HERO_POS.x, y: HERO_POS.y - 230, text: `+${event.amount}`, color: '#a8e6a1', t: 0 });
      sfx('heal');
    } else if (event.kind === 'death') {
      const pos = enemyPos(combat, event.slot);
      burst(pos.x, pos.y - 100 * pos.scale, '#ffb35c', 42);
      sfx('death');
    } else if (event.kind === 'revive') {
      burst(HERO_POS.x, HERO_POS.y - 120, '#ffd98a', 60);
      sfx('heal');
    } else if (event.kind === 'shuffle') {
      sfx('draw');
    }
  }
  if (combat.over === 'victory') { combat.over = null; setTimeout(combatWon, 650); }
  if (combat.over === 'defeat') { combat.over = null; setTimeout(combatLost, 650); }
}

function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 190;
    game.particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 60,
      r: 1.6 + Math.random() * 3, color, t: 0, life: 0.5 + Math.random() * 0.7,
    });
  }
}

function tryPlayCard(index, targetSlot) {
  const combat = game.combat;
  const card = combat.hand[index];
  if (!card || !canPlay(combat, card)) { sfx('click'); return; }
  const def = CARD_BY_ID[card.id];
  if (def.target === 'enemy' && targetSlot === undefined) {
    const alive = combat.enemies.filter((e) => e.alive);
    if (alive.length > 1) {
      game.ui.selectedCard = game.ui.selectedCard === index ? null : index;
      sfx('card');
      return;
    }
    targetSlot = alive[0]?.slot;
  }
  const target = targetSlot !== undefined ? combat.enemies[targetSlot] : null;
  if (playCard(game.run, combat, index, target)) {
    game.run.cardsPlayed += 1;
    game.ui.selectedCard = null;
    game.ui.hoverCard = -1;
    sfx('card');
    drainEvents();
  }
}

function flaskRect(i) {
  return { x: 1110 + i * 42, y: 64, w: 36, h: 40 };
}

function onClick(point) {
  initAudio();
  const ui = game.ui;
  if (game.screen === 'title') {
    for (const b of TITLE_BUTTONS) {
      if (inside(point, b)) {
        if (b.id === 'climb') newRun();
        else game.screen = 'howto';
        sfx('click');
      }
    }
    return;
  }
  if (game.screen === 'howto') { game.screen = 'title'; return; }
  if (game.screen === 'summary') {
    if (inside(point, { x: 490, y: 592, w: 300, h: 58 })) {
      game.seed = Date.now() % 1000000000;
      newRun();
    }
    return;
  }
  if (game.screen === 'deck') { game.screen = game.deckReturn ?? 'map'; return; }
  if (game.screen === 'picker') {
    for (const rect of game.picker.rects) {
      if (inside(point, rect)) {
        if (game.picker.previewUp) {
          rect.card.up = true;
          game.choice.result = `${CARD_BY_ID[rect.card.id].name} comes back keener.`;
          game.screen = 'choice';
        } else {
          const i = game.run.deck.indexOf(rect.card);
          if (i >= 0) game.run.deck.splice(i, 1);
          game.shop.removalUsed = true;
          game.ui.message = 'The merchant melts it down, humming.';
          game.screen = 'shop';
        }
        sfx('gold');
        return;
      }
    }
    return;
  }
  // Deck button works on run screens.
  if (game.run && inside(point, { x: 1086, y: 10, w: 118, h: 34 })
      && ['map', 'combat', 'shop', 'choice', 'reward'].includes(game.screen)) {
    game.deckReturn = game.screen;
    game.screen = 'deck';
    return;
  }
  if (game.screen === 'map') {
    for (const node of game.reachable) {
      const pos = mapNodePos(node);
      const r = node.type === 'boss' ? 40 : 30;
      if (Math.hypot(point.x - pos.x, point.y - pos.y) <= r) {
        sfx('click');
        openNode(node);
        return;
      }
    }
    return;
  }
  if (game.screen === 'combat') {
    const combat = game.combat;
    // Flasks.
    for (let i = 0; i < 3; i++) {
      if (game.run.flasks[i] && inside(point, flaskRect(i))) {
        const def = FLASK_BY_ID[game.run.flasks[i]];
        if (def.target === 'enemy' && combat.enemies.filter((e) => e.alive).length > 1) {
          ui.pendingFlask = i;
          ui.message = 'Choose a target for the flask';
        } else {
          useFlask(game.run, combat, i, null);
          sfx('flask');
          drainEvents();
        }
        return;
      }
    }
    if (inside(point, END_TURN_RECT)) {
      ui.selectedCard = null;
      endTurn(game.run, combat);
      sfx('bell');
      drainEvents();
      return;
    }
    // Enemy target?
    for (let i = 0; i < combat.enemies.length; i++) {
      const enemy = combat.enemies[i];
      if (!enemy.alive) continue;
      const pos = enemyPos(combat, i);
      if (Math.abs(point.x - pos.x) < 85 * pos.scale && point.y > pos.y - 260 * pos.scale && point.y < pos.y + 40) {
        if (ui.pendingFlask !== null) {
          useFlask(game.run, combat, ui.pendingFlask, enemy);
          ui.pendingFlask = null;
          sfx('flask');
          drainEvents();
        } else if (ui.selectedCard !== null) {
          tryPlayCard(ui.selectedCard, i);
        }
        return;
      }
    }
    // Hand cards (topmost last).
    const rects = handCardRects(combat.hand, ui.hoverCard);
    for (let i = rects.length - 1; i >= 0; i--) {
      if (inside(point, rects[i])) { tryPlayCard(i); return; }
    }
    ui.selectedCard = null;
    ui.pendingFlask = null;
    return;
  }
  if (game.screen === 'reward') {
    const rects = rewardCardRects();
    for (let i = 0; i < 3; i++) {
      if (inside(point, rects[i])) {
        game.run.deck.push(game.reward.choices[i]);
        sfx('card');
        backToMap();
        return;
      }
    }
    if (inside(point, { x: 545, y: 664, w: 190, h: 50 })) backToMap();
    return;
  }
  if (game.screen === 'shop') {
    for (const rect of shopRects(game.shop)) {
      if (!inside(point, rect)) continue;
      const run = game.run;
      if (rect.kind === 'leave') { backToMap(); return; }
      if (rect.kind === 'removal') {
        if (!game.shop.removalUsed && run.gold >= game.shop.removalPrice) {
          run.gold -= game.shop.removalPrice;
          openPicker('Remove a card', false);
        }
        return;
      }
      const item = rect.kind === 'card' ? game.shop.cards[rect.index]
        : rect.kind === 'relic' ? game.shop.relics[rect.index]
        : game.shop.flasks[rect.index];
      if (item.sold || run.gold < item.price) { ui.message = 'Not enough gold.'; return; }
      if (rect.kind === 'flask' && !run.flasks.includes(null)) { ui.message = 'Your flask belt is full.'; return; }
      run.gold -= item.price;
      item.sold = true;
      if (rect.kind === 'card') run.deck.push({ id: item.id, up: item.up });
      else if (rect.kind === 'relic') gainRelic(run, item.id);
      else run.flasks[run.flasks.indexOf(null)] = item.id;
      ui.message = 'A fine purchase, keeper.';
      sfx('gold');
      return;
    }
    return;
  }
  if (game.screen === 'choice') {
    if (game.choice.result) {
      if (inside(point, { x: 540, y: 540, w: 200, h: 54 })) backToMap();
      return;
    }
    const rects = choiceRects(game.choice.choices.length);
    for (let i = 0; i < rects.length; i++) {
      if (inside(point, rects[i])) {
        const choice = game.choice.choices[i];
        if (choice.can && !choice.can(game.run)) return;
        const result = choice.apply(game.run);
        if (result !== null && result !== undefined) game.choice.result = result;
        sfx('click');
        return;
      }
    }
  }
}

function onMove(point) {
  const ui = game.ui;
  ui.hoverButton = null;
  ui.hoverNode = null;
  ui.hoverShop = null;
  ui.hoverChoice = -1;
  ui.hoverPicker = null;
  ui.hoverReward = -1;
  ui.hoverEndTurn = false;
  ui.targetSlot = -1;
  if (game.screen === 'title') {
    for (const b of TITLE_BUTTONS) if (inside(point, b)) ui.hoverButton = b.id;
  } else if (game.screen === 'map') {
    for (const node of game.reachable) {
      const pos = mapNodePos(node);
      if (Math.hypot(point.x - pos.x, point.y - pos.y) <= 32) ui.hoverNode = node;
    }
  } else if (game.screen === 'combat') {
    ui.hoverEndTurn = inside(point, END_TURN_RECT);
    const rects = handCardRects(game.combat.hand, ui.hoverCard);
    ui.hoverCard = -1;
    for (let i = rects.length - 1; i >= 0; i--) {
      if (inside(point, rects[i])) { ui.hoverCard = i; break; }
    }
    if (ui.selectedCard !== null || ui.pendingFlask !== null) {
      game.combat.enemies.forEach((enemy, i) => {
        if (!enemy.alive) return;
        const pos = enemyPos(game.combat, i);
        if (Math.abs(point.x - pos.x) < 85 * pos.scale && point.y > pos.y - 260 * pos.scale && point.y < pos.y + 40) {
          ui.targetSlot = i;
        }
      });
    }
  } else if (game.screen === 'reward') {
    rewardCardRects().forEach((rect, i) => { if (inside(point, rect)) ui.hoverReward = i; });
    if (inside(point, { x: 545, y: 664, w: 190, h: 50 })) ui.hoverButton = 'skip';
  } else if (game.screen === 'shop') {
    for (const rect of shopRects(game.shop)) if (inside(point, rect)) ui.hoverShop = rect;
  } else if (game.screen === 'choice') {
    if (game.choice.result) {
      if (inside(point, { x: 540, y: 540, w: 200, h: 54 })) ui.hoverButton = 'continue';
    } else {
      choiceRects(game.choice.choices.length).forEach((rect, i) => {
        if (inside(point, rect)) ui.hoverChoice = i;
      });
    }
  } else if (game.screen === 'picker' && game.picker.rects) {
    for (const rect of game.picker.rects) if (inside(point, rect)) ui.hoverPicker = rect;
  } else if (game.screen === 'summary') {
    if (inside(point, { x: 490, y: 592, w: 300, h: 58 })) ui.hoverButton = 'again';
  }
}

function onKey(key) {
  initAudio();
  if (key === 'm' && game.run && game.screen === 'combat') return; // map is between rooms
  if (key === 'h') {
    if (game.screen === 'howto') game.screen = game.run ? 'map' : 'title';
    else if (game.screen === 'title' || game.screen === 'map') game.screen = 'howto';
    return;
  }
  if (key === 'd' && game.run) {
    if (game.screen === 'deck') game.screen = game.deckReturn ?? 'map';
    else if (['map', 'combat', 'shop', 'choice', 'reward'].includes(game.screen)) {
      game.deckReturn = game.screen;
      game.screen = 'deck';
    }
    return;
  }
  if (key === 'escape') {
    if (game.screen === 'deck') game.screen = game.deckReturn ?? 'map';
    else if (game.screen === 'picker') game.screen = game.picker.previewUp ? 'choice' : 'shop';
    else if (game.screen === 'howto') game.screen = game.run ? 'map' : 'title';
    else if (game.screen === 'combat') { game.ui.selectedCard = null; game.ui.pendingFlask = null; }
    return;
  }
  if (key === 'u') { toggleMute(); return; }
  if (game.screen === 'title' && (key === 'enter' || key === ' ')) { newRun(); return; }
  if (game.screen !== 'combat') return;
  if (key === 'e') {
    game.ui.selectedCard = null;
    endTurn(game.run, game.combat);
    sfx('bell');
    drainEvents();
    return;
  }
  const n = Number(key);
  if (n >= 1 && n <= 9) tryPlayCard(n - 1);
}

attachInput(canvas, { move: onMove, click: onClick, key: onKey });

// Screenshot staging: ?shot=cover|map|reward|boss plays a seeded run
// into that scene with the real rules, then holds it for the camera.
const shot = params.get('shot');
if (shot) stageShot(shot, game, { newRun, openNode, backToMap });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.t += dt;
  game.ui.shake = Math.max(0, game.ui.shake - dt * 26);
  game.ui.heroFlash = Math.max(0, game.ui.heroFlash - dt * 3);
  if (game.combat) {
    for (const enemy of game.combat.enemies) {
      enemy.flash = Math.max(0, enemy.flash - dt * 3);
      enemy.lunge = Math.max(0, enemy.lunge - dt * 2.2);
    }
  }
  for (const f of game.floaters) f.t += dt;
  game.floaters = game.floaters.filter((f) => f.t < 1.2);
  for (const p of game.particles) {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
  }
  game.particles = game.particles.filter((p) => p.t < p.life);
  switch (game.screen) {
    case 'title': drawTitle(ctx, game); break;
    case 'howto': drawHowTo(ctx, game); break;
    case 'map': drawMap(ctx, game); break;
    case 'combat': drawCombat(ctx, game); break;
    case 'reward': drawReward(ctx, game); break;
    case 'shop': drawShop(ctx, game); break;
    case 'choice': drawChoice(ctx, game); break;
    case 'deck': drawDeck(ctx, game); break;
    case 'picker': drawPicker(ctx, game); break;
    case 'summary': drawSummary(ctx, game); break;
    default: drawTitle(ctx, game);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
