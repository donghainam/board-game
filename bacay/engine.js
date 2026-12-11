// Luật Ba Cây (bài cào) — thuần logic, không DOM, không mạng.
// Lá bài = số 0..51 như các game bài khác: rank = c>>2 (0 là '3' … 11 là 'A', 12 là '2'), suit = c&3 (♠ ♣ ♦ ♥).

import { shuffle, fail } from '../shared/util.js';

export const RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
export const SUITS = ['♠', '♣', '♦', '♥'];
const VALUE = [3, 4, 5, 6, 7, 8, 9, 0, 0, 0, 0, 1, 2]; // 10, J, Q, K = 0; A = 1
const TAY = (c) => (c >> 2) >= 8 && (c >> 2) <= 10; // J, Q, K

export const card = (r, s) => RANKS.indexOf(r) * 4 + SUITS.indexOf(s);
export const label = (c) => RANKS[c >> 2] + SUITS[c & 3];
export const FLIP_MS = 20000; // hết giờ thì máy tự lật bài cho người chưa lật

// Điểm so bài: ba tây (3 lá J/Q/K) = 10, ăn mọi số nút; còn lại tổng mod 10 (0..9).
export const score = (hand) => (hand.every(TAY) ? 10 : hand.reduce((a, c) => a + VALUE[c >> 2], 0) % 10);
export const scoreText = (hand) => { const n = score(hand); return n === 10 ? 'ba tây' : n === 0 ? 'bù' : `${n} nút`; };

const addLog = (s, t) => ({ ...s, logs: [...(s.logs || []).slice(-11), t] });

// opts.dealer: chỉ số ghế làm cái (xoay vòng theo ván); opts.deck chỉ dùng cho test.
export function newGame(ids, opts = {}) {
  const deck = opts.deck || shuffle(Array.from({ length: 52 }, (_, i) => i), opts.rng);
  const dealer = (opts.dealer ?? 0) % ids.length;
  return {
    players: ids.map((id, i) => ({ id, hand: deck.slice(i * 3, i * 3 + 3), open: [false, false, false] })),
    dealer, deadline: (opts.now ?? Date.now()) + FLIP_MS,
    winner: null, points: null, notes: [], logs: [`${ids[dealer]} làm cái`],
  };
}

// Cả bàn lật xong: mỗi người so với cái, hơn ăn 1 điểm, kém mất 1 điểm, bằng thì hoà (ANam chốt).
function settle(s) {
  const d = s.players[s.dealer], ds = score(d.hand);
  const points = { [d.id]: 0 }, notes = [];
  for (const p of s.players) {
    if (p === d) continue;
    const n = Math.sign(score(p.hand) - ds);
    points[p.id] = n; points[d.id] -= n;
    notes.push({ id: p.id, text: `${scoreText(p.hand)}: ${n > 0 ? 'thắng cái +1' : n < 0 ? 'thua cái −1' : 'hoà cái'}` });
  }
  notes.unshift({ id: d.id, text: `(cái) ${scoreText(d.hand)}: ${points[d.id] > 0 ? '+' : points[d.id] < 0 ? '−' : ''}${Math.abs(points[d.id])} điểm` });
  // winner chỉ để runTable biết hết ván: người được nhiều điểm nhất, bằng nhau thì cái.
  const winner = s.players.reduce((w, p) => (points[p.id] > points[w.id] ? p : w), d).id;
  return { ...s, winner, points, notes };
}

const flip = (s, i, idx) => ({ ...s, players: s.players.map((p, k) => (k === i ? { ...p, open: p.open.map((o, j) => o || idx.includes(j)) } : p)) });
const done = (s) => (s.players.every((p) => p.open.every(Boolean)) ? settle(s) : s);

export function applyAction(s, id, action) {
  if (s.winner) return fail('Ván đã kết thúc.');
  const i = s.players.findIndex((p) => p.id === id);
  if (i < 0) return fail('Bạn không chơi ván này.');
  if (action?.type === 'flipAll') return { ok: true, state: done(addLog(flip(s, i, [0, 1, 2]), `${id} lật bài`)) };
  if (action?.type === 'flip' && [0, 1, 2].includes(action.i)) {
    const next = flip(s, i, [action.i]);
    return { ok: true, state: done(next.players[i].open.every(Boolean) ? addLog(next, `${id} lật bài`) : next) };
  }
  return fail('Thao tác không hợp lệ.');
}

// Người offline / hết giờ: máy lật hộ.
export function forceSkip(s, ids = s.players.map((p) => p.id)) {
  if (s.winner) return s;
  return done(s.players.reduce((st, p, i) => (ids.includes(p.id) && !p.open.every(Boolean) ? addLog(flip(st, i, [0, 1, 2]), `Máy lật hộ ${p.id}`) : st), s));
}

export const nextTimer = (s) => (s.winner ? null : s.deadline);
export const onTimer = (s, now) => (s.winner || now < s.deadline ? s : forceSkip(s));

export function viewFor(s, id) {
  const me = s.players.find((p) => p.id === id);
  if (!me) return null;
  return {
    me: { id, cards: me.hand.map((c, j) => (me.open[j] || s.winner ? c : null)), score: me.open.every(Boolean) ? scoreText(me.hand) : null },
    flipped: Object.fromEntries(s.players.map((p) => [p.id, p.open.filter(Boolean).length])), // người khác chỉ thấy đã lật mấy lá
    order: s.players.map((p) => p.id), dealer: s.players[s.dealer].id, deadline: s.deadline,
    turn: null, waitingOn: s.winner ? [] : s.players.filter((p) => !p.open.every(Boolean)).map((p) => p.id),
    logs: s.logs, winner: s.winner, notes: s.notes, points: s.points,
    left: s.winner ? s.players.map((p) => ({ id: p.id, hand: p.hand, score: scoreText(p.hand) })) : null, // hết ván: lộ bài mọi người
  };
}
