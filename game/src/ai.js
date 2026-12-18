// ai.js — the Harbourmaster: bids from hand strength, then plays to land EXACTLY on the bid.
// Its intent is printed on the table, so its choices can be read and countered.
import { legalCards, trickWinner, estimateTricks, HAND_SIZE } from "./rules.js";

export function aiBid(hand, trump) {
  return Math.max(0, Math.min(HAND_SIZE, Math.round(estimateTricks(hand, trump))));
}

export function aiIntent(state, me) {
  const need = state.bids[me] - state.tricks[me];
  const left = state.hands[me].length;
  if (need <= 0) return "bid met — ducking every trick";
  if (need >= left) return "must take every trick left";
  return `needs ${need} of ${left} — hunting cheap wins`;
}

// Pick a card: win as cheaply as possible while tricks are still needed;
// once the bid is met, shed the highest safe card that still loses.
export function aiPlay(state, me) {
  const hand = state.hands[me];
  const legal = legalCards(hand, state.trick);
  const need = state.bids[me] - state.tricks[me];
  const left = hand.length;
  const mustWin = need >= left;
  const wantsWin = need > 0;
  const byValue = [...legal].sort((a, b) => a.value - b.value);

  if (state.trick.length === 1) {
    const led = state.trick[0];
    const winners = legal.filter((c) =>
      trickWinner([led, { player: me, card: c }], state.trump) === me);
    const losers = legal.filter((c) => !winners.includes(c));
    if (wantsWin && winners.length) return cheapestWin(winners, state.trump);
    if (!wantsWin && losers.length) return shedCard(losers);
    if (mustWin && winners.length) return cheapestWin(winners, state.trump);
    return shedCard(legal);
  }
  // Leading: cash a sure winner when tricks are needed, else lead low off-suit.
  if (wantsWin) {
    const sure = byValue.filter((c) =>
      (c.suit === state.trump && c.value >= 9) || c.value === 10);
    if (sure.length && (mustWin || need >= left - 1)) return sure[sure.length - 1];
    const mid = byValue.filter((c) => c.value >= 6 && c.value <= 8);
    if (mid.length) return mid[0];
  }
  return byValue.find((c) => c.suit !== state.trump && c.value > 1) || byValue[0];
}

function cheapestWin(winners, trump) {
  // Prefer winning in the led suit; save trump, and save the Spark for a 10.
  return [...winners].sort((a, b) =>
    (a.suit === trump) - (b.suit === trump) ||
    (a.value === 1) - (b.value === 1) ||
    a.value - b.value)[0];
}

function shedCard(cards) {
  // Dump the most dangerous card that still loses — it can only hurt later.
  return [...cards].sort((a, b) => b.value - a.value)[0];
}
