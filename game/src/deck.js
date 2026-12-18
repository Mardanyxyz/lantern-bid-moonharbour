// deck.js — the Moonharbour deck: four original suits, seeded shuffle, dealing.
// Suits are told apart by colour AND shape, never by text alone.
export const SUITS = [
  { id: "ember", name: "Ember", glyph: "▲", color: "#ff5a3c", soft: "#ffd9cf", ink: "#7a1d0c" },
  { id: "tide",  name: "Tide",  glyph: "≈", color: "#1e9bd7", soft: "#cdeffb", ink: "#084a6b" },
  { id: "leaf",  name: "Leaf",  glyph: "◆", color: "#2fbf71", soft: "#d2f5df", ink: "#0d5c31" },
  { id: "star",  name: "Star",  glyph: "★", color: "#f2b01e", soft: "#ffefc2", ink: "#7a5200" },
];
export const suitById = (id) => SUITS.find((s) => s.id === id);

// Deterministic RNG so screenshots and simulations replay exactly.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 40 cards: values 1..10 in each suit. The 1 is the "Spark": it wraps and beats a 10.
export function buildDeck() {
  const cards = [];
  for (const suit of SUITS)
    for (let value = 1; value <= 10; value++)
      cards.push({ id: `${suit.id}-${value}`, suit: suit.id, value });
  return cards;
}

export function shuffleDeck(cards, rng) {
  const deck = [...cards];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Sort a hand for display: trump first, then suit, then value high to low.
export function sortHand(hand, trump) {
  const order = Object.fromEntries(SUITS.map((s, i) => [s.id, i]));
  return [...hand].sort((a, b) =>
    (b.suit === trump) - (a.suit === trump) ||
    order[a.suit] - order[b.suit] ||
    b.value - a.value);
}

export function cardLabel(card) {
  const suit = suitById(card.suit);
  return `${card.value} of ${suit.name} ${suit.glyph}`;
}

export function cardNickname(card) {
  if (card.value === 1) return "Spark · beats 10";
  if (card.value === 10) return "Beacon";
  if (card.value === 9) return "Keeper";
  return "";
}
