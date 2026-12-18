// cards.js — the deck of Starweaver's Atlas: four star-suits told apart by
// colour AND shape, eight eclipse/omen cards, and the three rival cartographers.

export const SUITS = [
  { id: 'crown', name: 'Crown', shape: 'crown', color: '#ffc94d', deep: '#8a5a00', glow: 'rgba(255,201,77,.55)',
    note: 659.25, names: ['Crown of Embers', 'Little Sovereign', 'Gilded Antler', 'Throne Star', 'Coronet',
      'High Diadem', 'Sceptre Point', 'Royal Ember', 'The Ninth Crown'] },
  { id: 'comet', name: 'Comet', shape: 'comet', color: '#4dd8ff', deep: '#005f7a', glow: 'rgba(77,216,255,.55)',
    note: 783.99, names: ['Tailwind', 'Ice Runner', 'Swift Messenger', 'Frozen Arrow', 'Long Tail',
      'Winter Visitor', 'Glass Comet', 'Sky Darter', 'The Returning'] },
  { id: 'bloom', name: 'Bloom', shape: 'bloom', color: '#ff7eb0', deep: '#7a1440', glow: 'rgba(255,126,176,.55)',
    note: 880.0, names: ['First Petal', 'Night Rose', 'Pollen Star', 'Soft Anther', 'Garden Gate',
      'Velvet Bloom', 'Seed Lantern', 'Full Rosette', 'Queen of Petals'] },
  { id: 'veil', name: 'Veil', shape: 'veil', color: '#b79bff', deep: '#3d1a7a', glow: 'rgba(183,155,255,.55)',
    note: 587.33, names: ['Thin Curtain', 'Moth Wing', 'Dusk Shroud', 'Half Hidden', 'Silk Shadow',
      'Deepening Veil', 'Star Behind Silk', 'The Withheld', 'Last Veil'] },
];

export const ECLIPSE = { id: 'eclipse', name: 'Eclipse', shape: 'eclipse', color: '#e8ecff', deep: '#141a38',
  glow: 'rgba(180,190,255,.6)', note: 196.0 };

export const OMENS = [
  { id: 'nova', label: 'NOVA +2', text: '+2 when banked' },
  { id: 'twin', label: 'TWIN', text: 'draw 1 extra card' },
  { id: 'anchor', label: 'ANCHOR', text: 'cannot be eclipsed' },
];

let nextCardId = 1;

/** One star card: a suit, a value 1-9, and sometimes an omen. */
export function starCard(suitIndex, value, omen = null) {
  const suit = SUITS[suitIndex];
  return {
    id: nextCardId++, kind: 'star', suit: suitIndex, value, omen,
    name: suit.names[value - 1],
  };
}

/** An eclipse card: played on a rival's unbanked star to dim it out of their thread. */
export function eclipseCard() {
  return { id: nextCardId++, kind: 'eclipse', suit: -1, value: 0, omen: null, name: 'Eclipse' };
}

/**
 * The full 52-card atlas deck: 44 stars (each suit carries values 1-9 plus a
 * second copy of five of them, nine of the stars bearing omens) and 8 eclipses.
 */
export function buildDeck(rng) {
  const deck = [];
  for (let s = 0; s < 4; s++) {
    for (let v = 1; v <= 9; v++) deck.push(starCard(s, v));
    for (const v of [2, 4, 6, 8, 9]) deck.push(starCard(s, v));
  }
  // Nine omens scattered through the high stars.
  const omenSpots = [8, 17, 26, 35, 12, 21, 30, 39, 44];
  omenSpots.forEach((i, k) => { if (deck[i]) deck[i].omen = OMENS[k % OMENS.length]; });
  for (let i = 0; i < 8; i++) deck.push(eclipseCard());
  return shuffle(deck, rng);
}

export function shuffle(cards, rng) {
  const out = cards.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Deterministic little RNG so ?seed= games and screenshots repeat exactly. */
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const RIVALS = [
  { id: 'greedy', name: 'MIRA THE GREEDY', title: 'banks late, shines bright',
    blurb: 'Grows huge threads and banks them at the last moment.',
    bankAt: 20, eclipseAt: 99, color: '#ffc94d' },
  { id: 'spoiler', name: 'ORO THE SPOILER', title: 'eclipses first, asks later',
    blurb: 'Hunts your thread with every eclipse he draws.',
    bankAt: 13, eclipseAt: 2, color: '#b79bff' },
  { id: 'patient', name: 'SABLE THE PATIENT', title: 'small shapes, perfect timing',
    blurb: 'Banks tidy triangles before you can touch them.',
    bankAt: 11, eclipseAt: 4, color: '#4dd8ff' },
];
