// sim.mjs — AI-vs-AI balance simulation for Lantern Bid (300 matches).
// Both seats use the Harbourmaster brain; seat 0 leads round 1, leader alternates.
import { newMatch, dealRound, legalCards, trickWinner, roundScore, matchWinner } from "./game/src/rules.js";
import { aiBid, aiPlay } from "./game/src/ai.js";

let wins = [0, 0], roundsTotal = 0, tricksTotal = 0, exact = [0, 0], bidsTotal = 0;
for (let seed = 1; seed <= 300; seed++) {
  const match = newMatch(seed * 131);
  let guard = 0;
  while (matchWinner(match.scores, match.round) === null && guard++ < 50) {
    const round = dealRound(match);
    round.bids = [aiBid(round.hands[0], round.trump), aiBid(round.hands[1], round.trump)];
    const dealt = [...round.hands[0], ...round.hands[1]].map((c) => c.id);
    if (new Set(dealt).size !== 12) throw new Error("duplicate card dealt");
    while (round.hands[0].length > 0) {
      for (let turn = 0; turn < 2; turn++) {
        const player = turn === 0 ? round.leader : 1 - round.leader;
        const card = aiPlay(round, player);
        if (!legalCards(round.hands[player], round.trick).some((c) => c.id === card.id))
          throw new Error("illegal card played");
        round.hands[player] = round.hands[player].filter((c) => c.id !== card.id);
        round.trick.push({ player, card });
      }
      const winner = trickWinner(round.trick, round.trump);
      round.tricks[winner]++; round.leader = winner; round.trick = []; tricksTotal++;
    }
    if (round.tricks[0] + round.tricks[1] !== 6) throw new Error("trick count invariant broken");
    for (let p = 0; p < 2; p++) {
      match.scores[p] += roundScore(round.bids[p], round.tricks[p]);
      if (round.bids[p] === round.tricks[p]) exact[p]++;
    }
    bidsTotal += 2; match.round++; roundsTotal++;
  }
  if (guard >= 50) throw new Error("match did not terminate");
  wins[matchWinner(match.scores, match.round)]++;
}
console.log(JSON.stringify({
  games: 300, firstPlayerWins: wins[0], secondPlayerWins: wins[1],
  firstPlayerWinRate: +(wins[0] / 300).toFixed(4),
  avgRounds: +(roundsTotal / 300).toFixed(2), avgTricksPerMatch: +(tricksTotal / 300).toFixed(1),
  exactBidRate: +((exact[0] + exact[1]) / bidsTotal).toFixed(4),
  invariants: "12 unique cards/round, legal plays only, 6 tricks/round, all terminate",
}, null, 1));
