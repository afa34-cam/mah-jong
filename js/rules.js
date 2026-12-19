// Rules engine: pure functions, no storage or DOM.
// The game is stored as a list of hands; everything else (totals, dealer,
// prevailing wind, finished or not) is derived from that list.

// Seat winds by number: 0 East, 1 South, 2 West, 3 North. Names are in i18n.js.
export const WIND_CHARS = ['東', '南', '西', '北'];

// Defaults reproduce the scoring of the original 2009 "Mah Jong – bereken de score" app.
export const DEFAULT_RULES = Object.freeze({
  startingPoints: 1000,
  eastMultiplier: 2,        // East pays and receives double
  losersSettle: true,       // non-winners pay each other the difference in hand scores
  addOwnScore: true,        // every player also adds their own hand score to their total
  dealerStaysOnDraw: true,  // on a drawn hand (no Mah Jong), East keeps the deal
  windRounds: 4,            // game ends after this many prevailing winds (4 = East..North)
});

/**
 * A complete, valid set of rules from whatever was stored or typed: missing
 * values get the default, numbers are kept within sensible limits, and
 * unknown fields are dropped.
 */
export function normaliseRules(rules) {
  const r = { ...DEFAULT_RULES, ...(rules && typeof rules === 'object' ? rules : {}) };
  return {
    startingPoints: clampInt(r.startingPoints, DEFAULT_RULES.startingPoints, -1_000_000, 1_000_000),
    eastMultiplier: clampInt(r.eastMultiplier, DEFAULT_RULES.eastMultiplier, 1, 10),
    losersSettle: !!r.losersSettle,
    addOwnScore: !!r.addOwnScore,
    dealerStaysOnDraw: !!r.dealerStaysOnDraw,
    windRounds: clampInt(r.windRounds, DEFAULT_RULES.windRounds, 1, 4),
  };
}

// A whole number between min and max, or `fallback` if v isn't a number.
function clampInt(v, fallback, min, max) {
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

/**
 * Point changes for one hand.
 * @param {number[]} scores  each player's hand score (index = seat)
 * @param {number|null} winner seat index of the player who called Mah Jong, or null for a draw
 * @param {number} dealer seat index of East
 * @param {object} r      rules, as from normaliseRules
 * @returns {number[]} change to each player's total
 */
export function settleHand(scores, winner, dealer, r) {
  const n = scores.length;
  const delta = new Array(n).fill(0);
  if (winner === null || winner === undefined) return delta; // drawn hand: no scoring

  const mult = (i, j) => (i === dealer || j === dealer ? r.eastMultiplier : 1);

  if (r.addOwnScore) for (let i = 0; i < n; i++) delta[i] += scores[i];

  // Every other player pays the winner the winner's hand score.
  for (let i = 0; i < n; i++) {
    if (i === winner) continue;
    const pay = scores[winner] * mult(i, winner);
    delta[i] -= pay;
    delta[winner] += pay;
  }

  // Non-winners settle the differences between their hands.
  if (r.losersSettle) {
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (i === winner || j === winner) continue;
        const d = (scores[i] - scores[j]) * mult(i, j);
        delta[i] += d;
        delta[j] -= d;
      }
    }
  }
  return delta;
}

/**
 * Plays a game's turns through in order and returns everything the screens
 * show: each turn's changes and running totals, the current totals, who is
 * East, the prevailing wind, and whether the game is over.
 * game: { players: string[4], firstDealer: number, rules, hands: [{id, at, scores, winner}], finishedManually? }
 */
export function replay(game) {
  const rules = normaliseRules(game.rules);
  const n = game.players.length;
  const totals = new Array(n).fill(rules.startingPoints);
  let dealer = game.firstDealer ?? 0;
  let windIndex = 0;
  let finished = false;
  const rows = [];

  for (const hand of game.hands) {
    if (finished) break; // hands after the natural end are ignored
    const before = { dealer, windIndex };
    const delta = settleHand(hand.scores, hand.winner, dealer, rules);
    for (let i = 0; i < n; i++) totals[i] += delta[i];

    const isDraw = hand.winner === null || hand.winner === undefined;
    const dealerStays = isDraw ? rules.dealerStaysOnDraw : hand.winner === dealer;
    if (!dealerStays) {
      dealer = (dealer + 1) % n;
      // A prevailing wind is complete once the deal returns to the first dealer.
      if (dealer === (game.firstDealer ?? 0)) {
        if (windIndex + 1 >= rules.windRounds) finished = true;
        else windIndex += 1;
      }
    }

    rows.push({
      hand,
      number: rows.length + 1,
      dealer: before.dealer,
      windIndex: before.windIndex,
      seatWinds: seatWinds(before.dealer, n),
      delta,
      totals: totals.slice(),
    });
  }

  if (game.finishedManually) finished = true;

  return {
    rules,
    rows,
    totals,
    dealer,
    windIndex,
    seatWinds: seatWinds(dealer, n),
    finished,
    // Hand number within the current prevailing wind = how many dealers have passed.
    dealerTurn: ((dealer - (game.firstDealer ?? 0)) % n + n) % n + 1,
  };
}

/** Seat wind (0–3) for every seat, given which seat is East. */
function seatWinds(dealer, n = 4) {
  return Array.from({ length: n }, (_, i) => ((i - dealer) % n + n) % n);
}

/** Seat numbers ordered by total, highest first. */
export function ranking(totals) {
  return totals.map((t, i) => i).sort((a, b) => totals[b] - totals[a]);
}
