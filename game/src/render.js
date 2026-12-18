// render.js — draws the Moonharbour table: hands, trick, bids, scores, overlays.
import { suitById, cardNickname } from "./deck.js";
import { TARGET_SCORE, ROUNDS } from "./rules.js";
import { aiIntent } from "./ai.js";

const $ = (id) => document.getElementById(id);

export function cardElement(card, { trump, legal = false, dim = false, delay = 0 } = {}) {
  const suit = suitById(card.suit);
  const el = document.createElement("div");
  el.className = "card" + (legal ? " legal" : "") + (dim ? " dim" : "") + (card.value === 1 ? " spark" : "");
  el.style.background = `linear-gradient(160deg,#fffdf4,${suit.soft})`;
  el.style.color = suit.ink;
  el.style.animationDelay = `${delay}ms`;
  el.dataset.cardId = card.id;
  el.title = `${card.value} of ${suit.name}${card.suit === trump ? " (trump)" : ""}`;
  el.innerHTML =
    `<span class="corner tl">${card.value}<br>${suit.glyph}</span>` +
    `<span class="big" style="color:${suit.color}">${suit.glyph}</span>` +
    (cardNickname(card) ? `<span class="nick">${cardNickname(card)}</span>` : "") +
    `<span class="corner br">${card.value}<br>${suit.glyph}</span>` +
    (card.suit === trump ? `<span class="trump-tag">TRUMP</span>` : "");
  return el;
}

function pips(tricks, bid) {
  const won = "🏮".repeat(tricks);
  const need = bid === null ? "" : `<br>bid <b>${bid}</b> · ${tricks === bid ? "exact!" : tricks < bid ? `needs ${bid - tricks} more` : `${tricks - bid} over`}`;
  return `<b>Tricks ${tricks}</b> ${won}${need}`;
}

export function renderTable(match, round, ui) {
  $("score-you").textContent = match.scores[0];
  $("score-foe").textContent = match.scores[1];
  $("bar-you").style.width = `${Math.min(100, match.scores[0] / TARGET_SCORE * 100)}%`;
  $("bar-foe").style.width = `${Math.min(100, match.scores[1] / TARGET_SCORE * 100)}%`;
  $("round-label").textContent = `Round ${Math.min(match.round + 1, ROUNDS)} / ${ROUNDS}`;
  const trump = suitById(round.trump);
  const badge = $("trump-badge");
  badge.innerHTML = `TRUMP&nbsp; <span style="color:${trump.color};font-size:24px">${trump.glyph}</span> ${trump.name}`;
  badge.style.borderColor = trump.color; badge.style.color = "#f4e9d0";

  const foeHand = $("foe-hand"); foeHand.innerHTML = "";
  round.hands[1].forEach((c, i) => foeHand.append(cardElement(c, { trump: round.trump, delay: i * 60 })));
  const youHand = $("you-hand"); youHand.innerHTML = "";
  round.hands[0].forEach((c, i) => {
    const legal = ui.phase === "play" && round.turn === 0 && ui.legalIds.includes(c.id);
    const el = cardElement(c, { trump: round.trump, legal, dim: ui.phase === "play" && round.turn === 0 && !legal, delay: i * 60 });
    if (i === ui.selected) el.classList.add("selected");
    el.addEventListener("click", () => ui.onCard(c));
    youHand.append(el);
  });

  $("foe-bid").textContent = round.bids[1] === null ? "bid: ?" : `bid: ${round.bids[1]} tricks`;
  $("you-bid").textContent = round.bids[0] === null ? "bid: choose below ↓" : `bid: ${round.bids[0]} tricks`;
  $("foe-intent").textContent = round.bids[1] === null ? "watching your bid…" : aiIntent(round, 1);
  $("you-hint").textContent = ui.hint || "";
  $("foe-tricks").innerHTML = pips(round.tricks[1], round.bids[1]);
  $("you-tricks").innerHTML = pips(round.tricks[0], round.bids[0]);
  $("log").textContent = ui.log || "";

  const area = $("trick-area"); area.innerHTML = "";
  for (const play of round.trick) {
    const slot = document.createElement("div");
    slot.className = "trick-slot" + (ui.trickWinner === play.player ? " winning" : "");
    slot.append(cardElement(play.card, { trump: round.trump }));
    const label = document.createElement("label");
    label.textContent = play.player === 0 ? "YOU LED / PLAYED" : "HARBOURMASTER";
    slot.append(label); area.append(slot);
  }
  $("message").innerHTML = ui.message || "";

  const panel = $("bid-panel"); panel.innerHTML = "";
  if (ui.phase === "bid") {
    const q = document.createElement("span"); q.className = "bid-q";
    q.textContent = "🎯 Bid your exact tricks:"; panel.append(q);
    for (let b = 0; b <= 6; b++) {
      const btn = document.createElement("button");
      btn.className = "bid-btn" + (b === ui.bidSelected ? " selected" : "");
      btn.textContent = b; btn.type = "button";
      btn.addEventListener("click", () => ui.onBid(b));
      panel.append(btn);
    }
  }
}

export function showOverlay(html) {
  const ov = $("overlay"); ov.innerHTML = html; ov.classList.add("show");
  return ov;
}
export function hideOverlay() { $("overlay").classList.remove("show"); $("overlay").innerHTML = ""; }

export function titleHtml() {
  return `<div class="panel"><div class="big-lantern">🏮</div>
    <h2>LANTERN BID</h2><h3>exact-trick bidding at Moonharbour — out-predict the Harbourmaster</h3>
    <div class="suits-line"><span style="color:#ff5a3c">▲ Ember</span> · <span style="color:#1e9bd7">≈ Tide</span> ·
      <span style="color:#2fbf71">◆ Leaf</span> · <span style="color:#f2b01e">★ Star</span> &nbsp; values 1–10</div>
    <div class="rules">
      <div class="rule"><b>🎯 1 · Bid exactly</b>See both hands, trump is lit. Bid how many of the 6 tricks you will take. Exact = 12 + 4×bid. Miss = −3 per trick off.</div>
      <div class="rule"><b>🃏 2 · Follow suit</b>Follow the led suit if you can. Trump beats the led suit. The Spark <b>1 wraps and beats the 10</b> — low cards stay dangerous.</div>
      <div class="rule"><b>🏮 3 · Steer the count</b>Every trick scores 1, but overshooting your bid costs. Duck tricks you must not take; steal the one you need. First to 60.</div>
    </div>
    <button class="play-btn" id="start-btn" type="button">▶ &nbsp;Deal the lanterns</button>
    <p style="margin-top:8px;color:#bfe3ee">mouse or keys 1–6 · the Harbourmaster's hand and intent are always face-up</p></div>`;
}

export function endHtml(won, scores, history) {
  const confetti = won ? Array.from({ length: 26 }, (_, i) =>
    `<span class="confetti" style="left:${(i * 53) % 1240}px;animation-delay:${(i % 9) * 0.28}s">${["🏮", "★", "✦", "◆"][i % 4]}</span>`).join("") : "";
  const rows = history.map((h, i) => `R${i + 1}: bid ${h.bids[0]}→${h.tricks[0]} (${h.points[0] >= 0 ? "+" : ""}${h.points[0]})`).join(" &nbsp;·&nbsp; ");
  return `${confetti}<div class="panel"><div class="big-lantern">${won ? "🏆" : "🌧️"}</div>
    <h2>${won ? "HARBOR CHAMPION!" : "THE LANTERNS DIM…"}</h2>
    <h3>${won ? "You read every trick and landed your bids — the harbour lights are yours." :
      "The Harbourmaster read you this time. Bid bolder, duck smarter, guard your Sparks."}</h3>
    <div class="final-score">YOU <b>${scores[0]}</b> &nbsp;—&nbsp; <i>${scores[1]}</i> HARBOURMASTER</div>
    <p style="color:#bfe3ee">${rows}</p>
    <button class="play-btn" id="again-btn" type="button">↻ &nbsp;Play again</button></div>`;
}
