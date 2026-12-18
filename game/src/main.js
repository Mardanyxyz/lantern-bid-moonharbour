// main.js — Lantern Bid match flow: title → bid → six tricks → score → win/loss.
import { newMatch, dealRound, legalCards, trickWinner, roundScore, matchWinner, estimateTricks } from "./rules.js";
import { aiBid, aiPlay } from "./ai.js";
import { cardLabel } from "./deck.js";
import { renderTable, showOverlay, hideOverlay, titleHtml, endHtml } from "./render.js";
import { sfx } from "./audio.js";

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
let match, round, ui;

function freshUi() {
  return { phase: "title", legalIds: [], selected: 0, bidSelected: 3,
           message: "", hint: "", log: "", trickWinner: null,
           onCard: playHumanCard, onBid: placeBid };
}
function draw() { renderTable(match, round, ui); }
function say(message, log = "") { ui.message = message; if (log) ui.log = log; draw(); }

function startMatch(seed) {
  match = newMatch(seed);
  nextRound();
}
function nextRound() {
  round = dealRound(match);
  ui = freshUi(); ui.phase = "bid";
  ui.bidSelected = Math.round(estimateTricks(round.hands[0], round.trump));
  ui.hint = `hand strength ≈ ${estimateTricks(round.hands[0], round.trump).toFixed(1)} tricks`;
  hideOverlay(); sfx.deal();
  say("", `Round ${match.round + 1}: trump is ${round.trump}. Bid your exact tricks.`);
}

function placeBid(bid) {
  if (ui.phase !== "bid") return;
  round.bids[0] = bid;
  round.bids[1] = aiBid(round.hands[1], round.trump);
  ui.phase = "play";
  say(`You bid <b>${bid}</b> · Harbourmaster bids <b>${round.bids[1]}</b><small>${round.leader === 0 ? "You lead the first trick" : "Harbourmaster leads"}</small>`);
  setTimeout(() => { ui.message = ""; maybeAiTurn(); draw(); }, shot ? 0 : 1100);
}

function playHumanCard(card) {
  if (ui.phase !== "play" || round.turn !== 0) return;
  if (!legalCards(round.hands[0], round.trick).some((c) => c.id === card.id)) {
    say(`<small>⚠ You must follow the led suit if you can.</small>`); return;
  }
  applyPlay(0, card);
}

function applyPlay(player, card) {
  round.hands[player] = round.hands[player].filter((c) => c.id !== card.id);
  round.trick.push({ player, card });
  round.played.push(card.id);
  if (card.suit === round.trump) sfx.trump(); else sfx.play();
  ui.log = `${player === 0 ? "You play" : "Harbourmaster plays"} ${cardLabel(card)}`;
  if (round.trick.length === 2) return resolveTrick();
  round.turn = 1 - player;
  refreshLegal(); draw();
  maybeAiTurn();
}

function resolveTrick() {
  const winner = trickWinner(round.trick, round.trump);
  round.tricks[winner]++;
  ui.trickWinner = winner; ui.legalIds = [];
  if (winner === 0) sfx.trickWin(); else sfx.trickLose();
  const [a, b] = round.trick;
  say(`${winner === 0 ? "🏮 Trick yours!" : "⚓ Harbourmaster takes it"}` +
      `<small>${cardLabel(a.card)} vs ${cardLabel(b.card)} · tricks ${round.tricks[0]}–${round.tricks[1]}</small>`);
  setTimeout(() => {
    round.trick = []; ui.trickWinner = null; ui.message = "";
    round.leader = winner; round.turn = winner;
    if (round.hands[0].length === 0) return endRound();
    refreshLegal(); draw(); maybeAiTurn();
  }, shot ? 0 : 1250);
}

function maybeAiTurn() {
  if (ui.phase !== "play" || round.turn !== 1 || round.trick.length >= 2) return;
  setTimeout(() => { if (round.turn === 1 && ui.phase === "play") applyPlay(1, aiPlay(round, 1)); }, shot ? 0 : 650);
}

function refreshLegal() {
  ui.legalIds = round.turn === 0 ? legalCards(round.hands[0], round.trick).map((c) => c.id) : [];
  const need = round.bids[0] - round.tricks[0];
  ui.hint = round.bids[0] === null ? ui.hint :
    need <= 0 ? "bid met — duck!" : need >= round.hands[0].length ? "must win them all!" : `need ${need} of ${round.hands[0].length}`;
}

function endRound() {
  const points = [roundScore(round.bids[0], round.tricks[0]), roundScore(round.bids[1], round.tricks[1])];
  match.scores[0] += points[0]; match.scores[1] += points[1];
  match.history.push({ bids: [...round.bids], tricks: [...round.tricks], points });
  match.round++;
  const exact = round.bids[0] === round.tricks[0];
  if (exact) sfx.exact(); else sfx.miss();
  ui.phase = "roundEnd";
  say(`${exact ? "🎯 EXACT BID!" : "Bid missed"} <small>You ${points[0] >= 0 ? "+" : ""}${points[0]} · Harbourmaster ${points[1] >= 0 ? "+" : ""}${points[1]} — score ${match.scores[0]}–${match.scores[1]}</small>`);
  const winner = matchWinner(match.scores, match.round);
  setTimeout(() => winner === null ? nextRound() : endMatch(winner), shot ? 0 : 2100);
}

function endMatch(winner) {
  ui.phase = winner === 0 ? "win" : "loss";
  if (winner === 0) sfx.fanfare();
  draw();
  showOverlay(endHtml(winner === 0, match.scores, match.history));
  document.getElementById("again-btn").addEventListener("click", () => startMatch(Date.now() % 100000));
}

// Keyboard: 1-6 play / bid, arrows move selection, Enter confirms, R restarts.
document.addEventListener("keydown", (e) => {
  if (ui.phase === "title" && (e.key === "Enter" || e.key === " ")) return startMatch(Date.now() % 100000);
  if (e.key === "r" || e.key === "R") return startMatch(Date.now() % 100000);
  if (ui.phase === "bid") {
    if (/^[0-6]$/.test(e.key)) return placeBid(Number(e.key));
    if (e.key === "ArrowRight") ui.bidSelected = Math.min(6, ui.bidSelected + 1);
    if (e.key === "ArrowLeft") ui.bidSelected = Math.max(0, ui.bidSelected - 1);
    if (e.key === "Enter") return placeBid(ui.bidSelected);
    return draw();
  }
  if (ui.phase === "play" && round.turn === 0) {
    if (/^[1-6]$/.test(e.key)) { const c = round.hands[0][Number(e.key) - 1]; if (c) playHumanCard(c); }
    if (e.key === "ArrowRight") ui.selected = Math.min(round.hands[0].length - 1, ui.selected + 1);
    if (e.key === "ArrowLeft") ui.selected = Math.max(0, ui.selected - 1);
    if (e.key === "Enter") { const c = round.hands[0][ui.selected]; if (c) playHumanCard(c); }
    draw();
  }
});
document.getElementById("restart").addEventListener("click", () => startMatch(Date.now() % 100000));

// Fit the 1280x480 stage into any desktop window.
function fitStage() {
  const s = Math.min(innerWidth / 1280, innerHeight / 480, 1.6);
  document.getElementById("stage").style.transform = `scale(${s})`;
}
addEventListener("resize", fitStage); fitStage();

// Screenshot states (?shot=table|title|win|loss): real game states, seeded, for the dossier.
function bootShot() {
  startMatch(20261218);
  if (shot === "title") { ui.phase = "title"; draw(); showOverlay(titleHtml());
    document.getElementById("start-btn").addEventListener("click", () => startMatch(Date.now() % 100000)); return; }
  if (shot === "win" || shot === "loss") {
    match.scores = shot === "win" ? [64, 41] : [38, 67];
    match.history = [{ bids: [3, 2], tricks: [3, 3], points: [27, -3] }, { bids: [2, 4], tricks: [2, 4], points: [22, 32] },
                     { bids: [4, 1], tricks: [3, 3], points: [0, 3] }];
    match.round = 3; endMatch(shot === "win" ? 0 : 1); return;
  }
  // table: mid-round, bids placed, one trick on the felt, scores live.
  match.scores = [34, 27]; match.round = 2; round = dealRound(match);
  round.bids = [3, 2]; round.tricks = [1, 0];
  // One trick already played (you took it), Harbourmaster leads the second:
  // hands must show 5 vs 4 cards so bids, tricks and cards all agree.
  round.hands[0] = round.hands[0].slice(0, 5);
  const led = round.hands[1][2];
  round.hands[1] = round.hands[1].filter((c) => c.id !== led.id).slice(0, 4);
  round.trick = [{ player: 1, card: led }]; round.turn = 0;
  ui = freshUi(); ui.phase = "play"; refreshLegal();
  ui.log = `Harbourmaster leads ${cardLabel(led)} — follow suit, trump, or duck?`;
  draw();
}

if (shot) bootShot();
else {
  match = newMatch(7); round = dealRound(match); ui = freshUi();
  draw(); showOverlay(titleHtml());
  document.getElementById("start-btn").addEventListener("click", () => startMatch(Date.now() % 100000));
}
