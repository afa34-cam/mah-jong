import { settleHand, replay, DEFAULT_RULES } from '../js/rules.js';

const results = [];
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  results.push({ name, ok, got, want });
};

// Formulas transcribed from the original mahjong.php (players 1-4 = index 0-3).
function legacy(s, w, e) {
  const [a, b, c, d] = s;
  const key = `${w}${e}`;
  const t = {
    '00': [a * 7, b - 2 * a + (b - c) + (b - d), c - 2 * a + (c - b) + (c - d), d - 2 * a + (d - b) + (d - c)],
    '01': [a * 5, b - 2 * a + 2 * (b - c) + 2 * (b - d), c - a + 2 * (c - b) + (c - d), d - a + 2 * (d - b) + (d - c)],
    '02': [a * 5, b - a + 2 * (b - c) + (b - d), c - 2 * a + 2 * (c - b) + 2 * (c - d), d - a + (d - b) + 2 * (d - c)],
    '03': [a * 5, b - a + (b - c) + 2 * (b - d), c - a + (c - b) + 2 * (c - d), d - 2 * a + 2 * (d - b) + 2 * (d - c)],
    '10': [a - 2 * b + 2 * (a - c) + 2 * (a - d), b * 5, c - b + 2 * (c - a) + (c - d), d - b + 2 * (d - a) + (d - c)],
    '11': [a - 2 * b + (a - c) + (a - d), b * 7, c - 2 * b + (c - a) + (c - d), d - 2 * b + (d - a) + (d - c)],
    '22': [a - 2 * c + (a - b) + (a - d), b - 2 * c + (b - a) + (b - d), c * 7, d - 2 * c + (d - a) + (d - b)],
    '30': [a - 2 * d + 2 * (a - b) + 2 * (a - c), b - d + 2 * (b - a) + (b - c), c - d + 2 * (c - a) + (c - b), d * 5],
    '33': [a - 2 * d + (a - b) + (a - c), b - 2 * d + (b - a) + (b - c), c - 2 * d + (c - a) + (c - b), d * 7],
  };
  return t[key];
}

const samples = [[40, 12, 0, 26], [100, 8, 64, 2], [16, 16, 16, 16], [0, 30, 4, 18]];
for (const key of ['00', '01', '02', '03', '10', '11', '22', '30', '33']) {
  const w = Number(key[0]); const e = Number(key[1]);
  for (const s of samples) eq(`matches 2009 app: winner ${w + 1}, East ${e + 1}, scores ${s}`, settleHand(s, w, e, DEFAULT_RULES), legacy(s, w, e));
}

// With the own-score bonus switched off, every hand is zero-sum.
for (const s of samples) for (let w = 0; w < 4; w++) for (let e = 0; e < 4; e++) {
  const d = settleHand(s, w, e, { ...DEFAULT_RULES, addOwnScore: false });
  eq(`zero-sum without own score (w${w} e${e} ${s})`, d.reduce((x, y) => x + y, 0), 0);
}

eq('draw changes nothing', settleHand([10, 20, 30, 40], null, 0, DEFAULT_RULES), [0, 0, 0, 0]);

// Wind progression, mirroring berekenen.php.
const hand = (winner) => ({ id: Math.random().toString(), at: '2026-12-19T12:00:00Z', scores: [10, 10, 10, 10], winner });
const g = (hands, extra = {}) => replay({ players: ['A', 'B', 'C', 'D'], firstDealer: 0, rules: DEFAULT_RULES, hands, ...extra });

eq('East keeps the deal on a win', g([hand(0)]).dealer, 0);
eq('deal passes when another player wins', g([hand(2)]).dealer, 1);
eq('East keeps the deal on a draw (default)', g([hand(null)]).dealer, 0);
eq('deal passes on a draw when that rule is off', replay({ players: ['A', 'B', 'C', 'D'], firstDealer: 0, rules: { ...DEFAULT_RULES, dealerStaysOnDraw: false }, hands: [hand(null)] }).dealer, 1);
eq('South round starts after 4 dealers pass', g([hand(1), hand(2), hand(3), hand(0)]).windIndex, 1);
eq('not finished after three winds', g(Array(12).fill(0).map((_, i) => hand((i + 1) % 4))).finished, false);
eq('finished after North round', g(Array(16).fill(0).map((_, i) => hand((i + 1) % 4))).finished, true);
eq('dealer win in last hand does not finish', g([...Array(15).fill(0).map((_, i) => hand((i + 1) % 4)), hand(3)]).finished, false);
eq('first dealer other than player 1', replay({ players: ['A', 'B', 'C', 'D'], firstDealer: 2, rules: DEFAULT_RULES, hands: [hand(3), hand(0), hand(1), hand(2)] }).windIndex, 1);
eq('one-wind game ends after East round', replay({ players: ['A', 'B', 'C', 'D'], firstDealer: 0, rules: { ...DEFAULT_RULES, windRounds: 1 }, hands: [hand(1), hand(2), hand(3), hand(0)] }).finished, true);
eq('starting points applied', g([]).totals, [1000, 1000, 1000, 1000]);

const failed = results.filter((r) => !r.ok);
const out = document.getElementById('out');
out.textContent = `${results.length - failed.length}/${results.length} passed\n\n` +
  failed.map((r) => `FAIL ${r.name}\n  got  ${JSON.stringify(r.got)}\n  want ${JSON.stringify(r.want)}`).join('\n');
document.title = failed.length ? 'FAIL' : 'PASS';
window.testResults = { total: results.length, failed };
