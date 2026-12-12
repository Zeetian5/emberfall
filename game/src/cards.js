// Emberfall's card pool, relics, flasks and the things that live in the
// Ashen Spire. Everything is data: combat.js reads the effect lists, so a
// card is one row here and its rules text is generated from the same row —
// the words on the card can never disagree with what it does.
//
// Effect verbs: dmg (extra = hits), block, draw, energy, heal, gold,
// burn / cracked / dimmed (applied to the target), might / focus /
// thorns (applied to you), loseHp, discardRandom, exhaustRandom.
// Statuses: Burn ticks damage each turn and fades; Cracked takes +50%
// attack damage; Dimmed deals 25% less; Might adds attack damage;
// Focus adds Block; Thorns answers every hit.

export const RARITY = {
  starter: { label: 'Starter', frame: '#8a7a5f', gem: '#c9b48a' },
  common: { label: 'Common', frame: '#9aa3ad', gem: '#d7dee6' },
  uncommon: { label: 'Uncommon', frame: '#3f9db8', gem: '#8fe3f5' },
  rare: { label: 'Rare', frame: '#d9a441', gem: '#ffd98a' },
  curse: { label: 'Curse', frame: '#6d4a7a', gem: '#c79ad6' },
};

export const CARDS = [
  // ---- starter deck ----
  { id: 'strike', name: 'Ember Strike', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', art: 'blade', fx: [['dmg', 6]], up: [['dmg', 9]], flavor: 'The first lesson of the kiln.' },
  { id: 'guard', name: 'Ashen Guard', cost: 1, type: 'skill', rarity: 'starter', target: 'self', art: 'shield', fx: [['block', 5]], up: [['block', 8]], flavor: 'Ash remembers being a wall.' },
  { id: 'kindle', name: 'Kindle', cost: 0, type: 'skill', rarity: 'starter', target: 'enemy', art: 'spark', fx: [['burn', 2]], up: [['burn', 4]], flavor: 'A small fire, patiently kept.' },
  // ---- commons ----
  { id: 'cleave', name: 'Cinder Cleave', cost: 1, type: 'attack', rarity: 'common', target: 'all', art: 'arc', fx: [['dmg', 7]], up: [['dmg', 10]], flavor: 'One swing, every throat.' },
  { id: 'flurry', name: 'Spark Flurry', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', art: 'sparks', fx: [['dmg', 3, 3]], up: [['dmg', 4, 3]], flavor: 'Too many to swat.' },
  { id: 'shove', name: 'Bell Shove', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', art: 'bell', fx: [['dmg', 8], ['dimmed', 1]], up: [['dmg', 11], ['dimmed', 2]], flavor: 'The tower answers back.' },
  { id: 'brace', name: 'Brace', cost: 1, type: 'skill', rarity: 'common', target: 'self', art: 'shield', fx: [['block', 8]], up: [['block', 11]], flavor: 'Feet planted. Breath held.' },
  { id: 'stoke', name: 'Stoke the Coals', cost: 1, type: 'skill', rarity: 'common', target: 'self', art: 'coals', fx: [['energy', 1], ['draw', 1]], up: [['energy', 1], ['draw', 2]], flavor: 'Breathe in. Glow brighter.' },
  { id: 'soot', name: 'Soot Veil', cost: 1, type: 'skill', rarity: 'common', target: 'all', art: 'veil', fx: [['dimmed', 2]], up: [['dimmed', 3]], flavor: 'Eyes sting. Blades wander.' },
  { id: 'hammer', name: 'Slag Hammer', cost: 2, type: 'attack', rarity: 'common', target: 'enemy', art: 'hammer', fx: [['dmg', 14]], up: [['dmg', 18]], flavor: 'It was a door once.' },
  { id: 'crack', name: 'Hairline Crack', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', art: 'crack', fx: [['cracked', 2]], up: [['cracked', 3]], flavor: 'Everything breaks somewhere first.' },
  { id: 'sweep', name: 'Chimney Sweep', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', art: 'broom', fx: [['dmg', 4]], up: [['dmg', 6]], flavor: 'Down with the soot.' },
  { id: 'tithe', name: 'Coal Tithe', cost: 0, type: 'skill', rarity: 'common', target: 'self', art: 'coin', fx: [['gold', 12]], up: [['gold', 20]], exhaust: true, flavor: 'The spire pays its keepers.' },
  { id: 'ward', name: 'Hearth Ward', cost: 2, type: 'skill', rarity: 'common', target: 'self', art: 'hearth', fx: [['block', 14]], up: [['block', 18]], flavor: 'Home, carried on one arm.' },
  // ---- uncommons ----
  { id: 'backdraft', name: 'Backdraft', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', art: 'flame', fx: [['dmg', 10], ['burn', 3]], up: [['dmg', 13], ['burn', 4]], flavor: 'Open the wrong door, once.' },
  { id: 'pyre', name: 'Funeral Pyre', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', art: 'pyre', fx: [['dmg', 12], ['burn', 5]], up: [['dmg', 16], ['burn', 7]], flavor: 'Burn what you cannot bury.' },
  { id: 'anvil', name: 'Anvil Chorus', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', art: 'anvil', fx: [['might', 2]], up: [['might', 3]], flavor: 'Every strike lands heavier.' },
  { id: 'mantle', name: 'Mantle of Cinders', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', art: 'cloak', fx: [['thorns', 3]], up: [['thorns', 5]], flavor: 'Touch, and be remembered.' },
  { id: 'bellows', name: 'Great Bellows', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', art: 'bellows', fx: [['energy', 2]], up: [['energy', 2], ['draw', 1]], exhaust: true, flavor: 'The whole room inhales.' },
  { id: 'quench', name: 'Quench', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', art: 'droplet', fx: [['block', 7], ['heal', 4]], up: [['block', 9], ['heal', 6]], flavor: 'Steam, then stillness.' },
  { id: 'fan', name: 'Fan the Flames', cost: 1, type: 'skill', rarity: 'uncommon', target: 'enemy', art: 'fan', fx: [['burn', 6]], up: [['burn', 9]], flavor: 'What smoulders, roars.' },
  { id: 'riposte', name: 'Ember Riposte', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', art: 'blade', fx: [['dmg', 7], ['block', 7]], up: [['dmg', 10], ['block', 10]], flavor: 'Answer in the same breath.' },
  { id: 'shatter', name: 'Shatterpoint', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', art: 'shatter', fx: [['dmg', 16], ['cracked', 2]], up: [['dmg', 20], ['cracked', 3]], flavor: 'Strike the flaw, not the wall.' },
  { id: 'draft', name: 'Updraft', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', art: 'wind', fx: [['draw', 2]], up: [['draw', 3]], exhaust: true, flavor: 'Rise on borrowed heat.' },
  { id: 'focus', name: 'Kiln Focus', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', art: 'eye', fx: [['focus', 2]], up: [['focus', 3]], flavor: 'Steady hands, thicker walls.' },
  { id: 'bloodcoal', name: 'Bloodcoal', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', art: 'coal', fx: [['loseHp', 3], ['energy', 2]], up: [['loseHp', 2], ['energy', 2]], exhaust: true, flavor: 'It burns what you feed it.' },
  { id: 'wildfire', name: 'Wildfire', cost: 2, type: 'power', rarity: 'uncommon', target: 'self', art: 'wildfire', fx: [['power', 'wildfire', 2]], up: [['power', 'wildfire', 3]], flavor: 'At turn start, everything smoulders.' },
  // ---- rares ----
  { id: 'immolate', name: 'Immolate', cost: 3, type: 'attack', rarity: 'rare', target: 'all', art: 'inferno', fx: [['dmg', 21], ['burn', 4]], up: [['dmg', 27], ['burn', 6]], flavor: 'The spire, briefly, is a sun.' },
  { id: 'heart', name: 'Heart of the Kiln', cost: 2, type: 'power', rarity: 'rare', target: 'self', art: 'heart', fx: [['power', 'kilnheart', 2]], up: [['power', 'kilnheart', 3]], flavor: 'Each turn: energy and cards.' },
  { id: 'execution', name: 'Last Bell', cost: 2, type: 'attack', rarity: 'rare', target: 'enemy', art: 'bell', fx: [['dmg', 24]], up: [['dmg', 32]], flavor: 'It tolls once. For them.' },
  { id: 'phoenix', name: 'Phoenix Mantle', cost: 2, type: 'skill', rarity: 'rare', target: 'self', art: 'phoenix', fx: [['block', 12], ['heal', 8]], up: [['block', 16], ['heal', 12]], exhaust: true, flavor: 'Ash is just a beginning.' },
  { id: 'storm', name: 'Cinder Storm', cost: 2, type: 'attack', rarity: 'rare', target: 'all', art: 'storm', fx: [['dmg', 6, 3]], up: [['dmg', 8, 3]], flavor: 'The sky comes down burning.' },
  { id: 'forge', name: 'Living Forge', cost: 3, type: 'power', rarity: 'rare', target: 'self', art: 'forge', fx: [['might', 3], ['focus', 3]], up: [['might', 4], ['focus', 4]], flavor: 'You are the workshop now.' },
  { id: 'nova', name: 'Supernova Seed', cost: 0, type: 'attack', rarity: 'rare', target: 'all', art: 'nova', fx: [['dmg', 9]], up: [['dmg', 13]], exhaust: true, flavor: 'Small. Bright. Final.' },
  { id: 'judgement', name: 'Ashen Judgement', cost: 3, type: 'attack', rarity: 'rare', target: 'enemy', art: 'scales', fx: [['dmg', 18], ['cracked', 3], ['dimmed', 2]], up: [['dmg', 24], ['cracked', 4], ['dimmed', 3]], flavor: 'Weighed, and found flammable.' },
  // ---- curses (events can add these) ----
  { id: 'damp', name: 'Damp Ash', cost: 1, type: 'curse', rarity: 'curse', target: 'self', art: 'ash', fx: [], flavor: 'It clings. It weighs.' },
  { id: 'regret', name: 'Old Regret', cost: 0, type: 'curse', rarity: 'curse', target: 'self', art: 'ash', fx: [['loseHp', 2]], flavor: 'Some coals never cool.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

/** The deck every climb starts with: 5 strikes, 4 guards, 1 kindle. */
export function starterDeck() {
  return [
    ...Array(5).fill('strike'),
    ...Array(4).fill('guard'),
    'kindle',
  ].map((id) => ({ id, up: false }));
}

/** Rules text generated from the effect list — always true to the card. */
export function describeCard(card, up) {
  const fx = up && card.up ? card.up : card.fx;
  const lines = [];
  for (const [verb, amt, extra] of fx) {
    switch (verb) {
      case 'dmg': lines.push(extra > 1 ? `Deal ${amt} damage ${extra} times${card.target === 'all' ? ' to ALL' : ''}.` : `Deal ${amt} damage${card.target === 'all' ? ' to ALL enemies' : ''}.`); break;
      case 'block': lines.push(`Gain ${amt} Block.`); break;
      case 'draw': lines.push(`Draw ${amt} card${amt > 1 ? 's' : ''}.`); break;
      case 'energy': lines.push(`Gain ${amt} Energy.`); break;
      case 'heal': lines.push(`Heal ${amt} HP.`); break;
      case 'gold': lines.push(`Gain ${amt} gold.`); break;
      case 'burn': lines.push(`Apply ${amt} Burn${card.target === 'all' ? ' to ALL' : ''}.`); break;
      case 'cracked': lines.push(`Apply ${amt} Cracked.`); break;
      case 'dimmed': lines.push(`Apply ${amt} Dimmed${card.target === 'all' ? ' to ALL' : ''}.`); break;
      case 'might': lines.push(`Gain ${amt} Might.`); break;
      case 'focus': lines.push(`Gain ${amt} Focus.`); break;
      case 'thorns': lines.push(`Gain ${amt} Thorns.`); break;
      case 'loseHp': lines.push(`Lose ${amt} HP.`); break;
      case 'power':
        lines.push(extra === 'wildfire' || amt === 'wildfire'
          ? `At turn start, apply ${extra} Burn to ALL.`
          : `At turn start, gain ${extra} Energy, draw 1.`);
        break;
      default: break;
    }
  }
  if (card.type === 'curse' && lines.length === 0) lines.push('Unplayable. Clogs your hand.');
  if (card.exhaust) lines.push('Exhaust.');
  return lines;
}

// ---------------------------------------------------------------- relics
export const RELICS = [
  { id: 'emberheart', name: 'Ember Heart', icon: 'heart', text: 'Heal 6 HP after each combat.' },
  { id: 'compass', name: 'Brass Compass', icon: 'compass', text: 'Start each combat with 8 Block.' },
  { id: 'bellowsrelic', name: 'Pocket Bellows', icon: 'bellows', text: '+1 Energy on your first turn.' },
  { id: 'whetstone', name: 'Whetstone', icon: 'blade', text: 'Start each combat with 1 Might.' },
  { id: 'lantern', name: 'Storm Lantern', icon: 'lantern', text: 'Draw 1 extra card each turn.' },
  { id: 'purse', name: 'Merchant’s Purse', icon: 'coin', text: 'Gain 25% more gold.' },
  { id: 'phoenixfeather', name: 'Phoenix Feather', icon: 'phoenix', text: 'Once per run, revive at 30% HP.' },
  { id: 'ironbark', name: 'Ironbark Charm', icon: 'shield', text: '+12 Max HP.' },
  { id: 'cinderboots', name: 'Cinder Boots', icon: 'boot', text: 'Enemies start combat with 3 Burn.' },
  { id: 'glassflame', name: 'Glass Flame', icon: 'flame', text: 'Your first attack each combat deals +8.' },
  { id: 'tidepearl', name: 'Tide Pearl', icon: 'pearl', text: 'Start each combat with 1 Focus.' },
  { id: 'ashcrown', name: 'Ashen Crown', icon: 'crown', text: '+1 Energy every turn. -10 Max HP.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

// ---------------------------------------------------------------- flasks
export const FLASKS = [
  { id: 'emberflask', name: 'Ember Flask', icon: 'flame', text: 'Deal 20 damage to an enemy.', target: 'enemy' },
  { id: 'wardflask', name: 'Ward Flask', icon: 'shield', text: 'Gain 12 Block.', target: 'self' },
  { id: 'surgeflask', name: 'Surge Flask', icon: 'spark', text: 'Gain 2 Energy. Draw 2.', target: 'self' },
  { id: 'mendingflask', name: 'Mending Flask', icon: 'heart', text: 'Heal 15 HP.', target: 'self' },
  { id: 'sootflask', name: 'Soot Flask', icon: 'veil', text: 'Apply 3 Dimmed to ALL.', target: 'all' },
];
export const FLASK_BY_ID = Object.fromEntries(FLASKS.map((f) => [f.id, f]));

// ---------------------------------------------------------------- enemies
// moves: attack (dmg x hits), block, buff (self status), debuff (you),
// attackDebuff, summon is boss-only. `seq` cycles; `pool` is weighted.
export const ENEMIES = {
  cinderimp: { name: 'Cinder Imp', kind: 'imp', hp: [24, 30], moves: [
    { kind: 'attack', dmg: 6, label: 'Scratch' }, { kind: 'attack', dmg: 4, hits: 2, label: 'Twin Claws' },
    { kind: 'debuff', status: 'dimmed', amt: 1, label: 'Ash Spit' }] },
  sootbat: { name: 'Soot Bat', kind: 'bat', hp: [18, 24], moves: [
    { kind: 'attack', dmg: 5, label: 'Dive' }, { kind: 'attack', dmg: 3, hits: 3, label: 'Flurry' }] },
  slaghound: { name: 'Slag Hound', kind: 'hound', hp: [32, 40], moves: [
    { kind: 'attack', dmg: 9, label: 'Molten Bite' }, { kind: 'buff', status: 'might', amt: 2, label: 'Stoke' },
    { kind: 'attack', dmg: 7, label: 'Lunge' }] },
  ashwraith: { name: 'Ash Wraith', kind: 'wraith', hp: [36, 44], moves: [
    { kind: 'attackDebuff', dmg: 7, status: 'cracked', amt: 1, label: 'Grave Chill' },
    { kind: 'block', amt: 10, label: 'Shroud' }, { kind: 'attack', dmg: 11, label: 'Wail' }] },
  kilngolem: { name: 'Kiln Golem', kind: 'golem', hp: [58, 68], moves: [
    { kind: 'attack', dmg: 12, label: 'Kiln Slam' }, { kind: 'block', amt: 14, label: 'Firebrick' },
    { kind: 'attack', dmg: 6, hits: 2, label: 'Double Fist' }] },
  bellacolyte: { name: 'Bell Acolyte', kind: 'acolyte', hp: [40, 48], moves: [
    { kind: 'debuff', status: 'dimmed', amt: 2, label: 'Tolling' }, { kind: 'attack', dmg: 9, label: 'Clapper' },
    { kind: 'buff', status: 'might', amt: 2, label: 'Resonance' }] },
  emberwitch: { name: 'Ember Witch', kind: 'witch', hp: [46, 54], moves: [
    { kind: 'attack', dmg: 8, label: 'Hex Bolt' }, { kind: 'debuff', status: 'burn', amt: 3, label: 'Curse of Coals' },
    { kind: 'block', amt: 9, label: 'Smoke Step' }] },
  // elites
  slagknight: { name: 'Slag Knight', kind: 'knight', hp: [95, 110], elite: true, moves: [
    { kind: 'attack', dmg: 13, label: 'Greatsword' }, { kind: 'block', amt: 16, label: 'Tower Guard' },
    { kind: 'attack', dmg: 7, hits: 3, label: 'Ember Waltz' }, { kind: 'buff', status: 'might', amt: 2, label: 'Oath' }] },
  pyremother: { name: 'Pyre Mother', kind: 'witch', hp: [85, 98], elite: true, moves: [
    { kind: 'attackDebuff', dmg: 10, status: 'burn', amt: 2, label: 'Kindling Kiss' },
    { kind: 'attack', dmg: 6, hits: 2, label: 'Cinder Rain' }, { kind: 'buff', status: 'might', amt: 3, label: 'Feed the Pyre' }] },
  // boss
  bellkeeper: { name: 'The Bellkeeper', kind: 'keeper', hp: [230, 230], boss: true, moves: [
    { kind: 'attack', dmg: 14, label: 'Final Toll' }, { kind: 'debuff', status: 'cracked', amt: 2, label: 'Hairline Peal' },
    { kind: 'attack', dmg: 8, hits: 3, label: 'Triple Chime' }, { kind: 'block', amt: 20, label: 'Bronze Shroud' },
    { kind: 'buff', status: 'might', amt: 3, label: 'The Hour Approaches' }] },
};

/** Encounter tables by floor band; each entry is enemy ids. */
export function encounterFor(rng, floor, kind) {
  if (kind === 'boss') return ['bellkeeper'];
  if (kind === 'elite') return [rng.pick(['slagknight', 'pyremother'])];
  const early = [['cinderimp'], ['sootbat', 'sootbat'], ['cinderimp', 'sootbat'], ['slaghound']];
  const mid = [['slaghound', 'cinderimp'], ['ashwraith'], ['kilngolem'], ['bellacolyte', 'sootbat'], ['emberwitch'], ['cinderimp', 'cinderimp', 'sootbat']];
  const late = [['kilngolem', 'ashwraith'], ['emberwitch', 'bellacolyte'], ['slaghound', 'slaghound'], ['ashwraith', 'ashwraith'], ['kilngolem', 'cinderimp', 'cinderimp']];
  const table = floor <= 4 ? early : floor <= 9 ? mid : late;
  return rng.pick(table);
}
