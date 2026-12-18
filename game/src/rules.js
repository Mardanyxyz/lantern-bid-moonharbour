// rules.js — Lantern Bid core loop: exact-trick bidding, follow-suit tricks, trump, Spark wrap.
// No lanes, no energy, no creatures: you win by predicting your own tricks, then steering them.
import { SUITS, buildDeck, shuffleDeck, sortHand, mulberry32 } from "./deck.js";

export const HAND_SIZE = 6;
export const ROUNDS = 6;
export const TARGET_SCORE = 60;

export function newMatch(seed = 1) {
  return {
    seed, rngState: seed, round: 0, scores: [0, 0], history: [],
    phase: "title", winner: null, leader: 0,
  };
}

// Deal one round: trump is the suit of the turned-up lantern card.
export function dealRound(match) {
  const rng = mulberry32(match.seed + match.round * 7919);
  const deck = shuffleDeck(buildDeck(), rng);
  const trump = deck[0].suit;
  const hands = [sortHand(deck.slice(1, 1 + HAND_SIZE), trump),
                 sortHand(deck.slice(1 + HAND_SIZE, 1 + 2 * HAND_SIZE), trump)];
  return {
    round: match.round, trump, lantern: deck[0], hands,
    bids: [null, null], tricks: [0, 0], trick: [], leader: match.round % 2,
    turn: match.round % 2, played: [], log: [],
  };
}

export function legalCards(hand, trick) {
  if (trick.length === 0) return [...hand];
  const led = trick[0].card.suit;
  const follow = hand.filter((c) => c.suit === led);
  return follow.length ? follow : [...hand];
}

// Strength inside a suit: 10 is highest — except the Spark (1) wraps and beats the 10,
// and only the 10. A 1 against a 9 still loses. That one wrap makes low cards live.
export function beatsInSuit(a, b) {
  if (a.value === 1 && b.value === 10) return true;
  if (b.value === 1 && a.value === 10) return false;
  return a.value > b.value;
}

// Who takes a completed two-card trick? Trump beats the led suit; off-suit never wins.
export function trickWinner(trick, trump) {
  const [first, second] = trick;
  if (second.card.suit === first.card.suit)
    return beatsInSuit(second.card, first.card) ? second.player : first.player;
  if (second.card.suit === trump) return second.player;
  return first.player;
}

// Exact bid pays big; missing costs by distance. Every trick also scores 1,
// so a hand can be steered late: duck a trick you must not take, steal one you need.
export function roundScore(bid, tricks) {
  const diff = Math.abs(bid - tricks);
  return tricks + (diff === 0 ? 12 + 4 * bid : -3 * diff);
}

export function matchWinner(scores, round) {
  if (round < ROUNDS && Math.max(...scores) < TARGET_SCORE) return null;
  if (scores[0] === scores[1]) return round >= ROUNDS ? 0 : null;
  return scores[0] > scores[1] ? 0 : 1;
}

// Hand-strength estimate shared by the AI bidder and the hint line.
export function estimateTricks(hand, trump) {
  let est = 0;
  for (const card of hand) {
    if (card.suit === trump) est += card.value >= 8 ? 0.95 : card.value >= 5 ? 0.62 : card.value === 1 ? 0.45 : 0.3;
    else est += card.value === 10 ? 0.78 : card.value === 9 ? 0.55 : card.value === 1 ? 0.28 : card.value >= 7 ? 0.3 : 0.08;
  }
  return est;
}

export function suitName(id) { return SUITS.find((s) => s.id === id).name; }
