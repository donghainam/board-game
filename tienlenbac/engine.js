// Luật Tiến Lên miền Bắc — thuần logic, không DOM, không mạng.
// Lá bài = số 0..51 như Tiến Lên miền Nam: rank = c>>2 (0 là '3' … 11 là 'A', 12 là '2'), suit = c&3 (♠ ♣ ♦ ♥).
// Khác miền Nam (ANam chốt): chặn rác phải cùng chất, chặn đôi phải cùng màu, sảnh phải đồng chất; heo đè mọi rác / đôi;
// không có đôi thông, chỉ tứ quý chặt heo / đôi heo; không được về bằng heo; không có tới trắng.

import { shuffle, fail } from '../shared/util.js';

export const RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
export const SUITS = ['♠', '♣', '♦', '♥'];
const HEO = 12;

const rankOf = (c) => c >> 2;
const suitOf = (c) => c & 3;
const isRed = (c) => suitOf(c) >= 2;
export const card = (r, s) => RANKS.indexOf(r) * 4 + SUITS.indexOf(s);
export const label = (c) => RANKS[rankOf(c)] + SUITS[suitOf(c)];

// Màu của một đôi: 'r' (2 lá đỏ), 'b' (2 lá đen), 'x' (lẫn). Đôi phải cùng màu (ANam chốt): đôi lẫn không phải bộ hợp lệ.
const colorKey = (cards) => (cards.every(isRed) ? 'r' : cards.some(isRed) ? 'x' : 'b');

export function classify(cards) {
  const n = cards.length;
  if (!n || new Set(cards).size !== n) return null;
  const s = [...cards].sort((a, b) => a - b);
  const r = s.map(rankOf);
  const top = s[n - 1];
  if (n === 1) return { type: 'single', len: 1, top, cards: s };
  if (n === 2 && r[0] === r[1] && colorKey(s) === 'x') return null; // đôi 1 đỏ 1 đen: không hợp lệ
  if (r.every((x) => x === r[0]) && n <= 4) return { type: ['', '', 'pair', 'triple', 'quad'][n], len: n, top, cards: s };
  if (n >= 3 && s.every((c, i) => rankOf(c) !== HEO && suitOf(c) === suitOf(top) && (i === 0 || r[i] === r[i - 1] + 1))) {
    return { type: 'straight', len: n, top, cards: s };
  }
  return null;
}

export function canBeat(play, cur) {
  if (!play) return false;
  if (!cur) return true;
  const curHeo = rankOf(cur.top) === HEO;
  if (play.type === 'quad') return cur.type === 'quad' ? play.top > cur.top : curHeo && (cur.type === 'single' || cur.type === 'pair');
  if (play.type !== cur.type || play.len !== cur.len || play.top <= cur.top) return false;
  const heo = rankOf(play.top) === HEO;
  if (play.type === 'single') return heo || suitOf(play.top) === suitOf(cur.top);
  if (play.type === 'pair') return heo || colorKey(play.cards) === colorKey(cur.cards);
  if (play.type === 'straight') return suitOf(play.top) === suitOf(cur.top);
  // sám: phải cùng bộ chất với sám trên bàn (ANam chốt), vd 5♠5♣5♦ chỉ chặn bằng X♠X♣X♦; sám heo đè mọi sám như đôi heo
  return heo || play.cards.map(suitOf).join() === cur.cards.map(suitOf).join();
}

// Lý do bộ bài không đánh được (null = đánh được). Dùng chung cho engine, nút Đánh và bot.
export function playError(hand, cards, trick, mustInclude = null) {
  if (!cards.length || !cards.every((c) => hand.includes(c)) || new Set(cards).size !== cards.length) return 'Bạn không có những lá này.';
  const combo = classify(cards);
  if (!combo) return 'Bộ bài không hợp lệ (đôi phải cùng màu, sảnh phải đồng chất).';
  if (mustInclude !== null && !cards.includes(mustInclude)) return `Lượt đầu phải có lá ${label(mustInclude)}.`;
  if (!canBeat(combo, trick)) return 'Không chặn được bộ trên bàn.';
  if (cards.length === hand.length && cards.some((c) => rankOf(c) === HEO)) return 'Không được về bằng heo.';
  return null;
}

// Trên tay chỉ còn heo: không bao giờ về được (cấm về bằng heo) → thối 2, về bét ngay, thôi chơi (ANam chốt).
const heoOnly = (hand) => hand.length > 0 && hand.every((c) => rankOf(c) === HEO);
// Luật cũ (nhường đi trước khi chỉ còn 1 heo) đã thay bằng thối 2; giữ export cho main.js bản cũ trong cache khỏi trắng trang.
export const stuck = () => false;

// opts.deck chỉ dùng cho test: bộ bài đã xếp sẵn.
export function newGame(ids, opts = {}) {
  const deck = opts.deck || shuffle(Array.from({ length: 52 }, (_, i) => i), opts.rng);
  const players = ids.map((id, i) => ({ id, hand: deck.slice(i * 13, i * 13 + 13).sort((a, b) => a - b) }));
  const s = { players, turn: 0, trick: null, passed: [], thoi: [], mustInclude: null, winner: null, endReason: null, logs: [] };
  const lead = players.findIndex((p) => p.id === opts.leader);
  if (lead >= 0) return { ...s, turn: lead };
  const min = Math.min(...players.flatMap((p) => p.hand));
  return { ...s, turn: players.findIndex((p) => p.hand.includes(min)), mustInclude: min };
}

const isOut = (s, j) => (s.thoi || []).includes(s.players[j].id); // đã thối 2: bỏ qua mọi lượt
const nextIn = (s, j) => { let t = j; while (isOut(s, t)) t = (t + 1) % s.players.length; return t; };

function advance(s) {
  const n = s.players.length;
  for (let k = 1; k <= n; k++) {
    const j = (s.turn + k) % n;
    // ai cũng bỏ: người đánh cuối mở vòng mới; người đó đã thối 2 thì người kế tiếp còn chơi
    if (s.trick && j === s.trick.by) return { ...s, turn: nextIn(s, j), trick: null, passed: [] };
    if (!isOut(s, j) && !s.passed.includes(s.players[j].id)) return { ...s, turn: j };
  }
  return s;
}

const addLog = (s, t) => ({ ...s, logs: [...(s.logs || []).slice(-11), t] });

export function applyAction(s, id, action) {
  if (s.winner) return fail('Ván đã kết thúc.');
  const me = s.players[s.turn];
  if (!me || me.id !== id) return fail('Chưa tới lượt bạn.');
  if (action?.type === 'pass') {
    if (!s.trick) return fail('Bạn đang được đi trước, không bỏ lượt được.');
    const next = advance(addLog({ ...s, passed: [...s.passed, id] }, `${id} bỏ lượt`));
    return { ok: true, state: next.trick ? next : addLog(next, `Vòng mới: ${next.players[next.turn].id} đi trước`) };
  }
  if (action?.type !== 'play' || !Array.isArray(action.cards)) return fail('Thao tác không hợp lệ.');
  const err = playError(me.hand, action.cards, s.trick?.combo, s.mustInclude);
  if (err) return fail(err);
  const combo = classify(action.cards);
  const hand = me.hand.filter((c) => !action.cards.includes(c));
  const players = s.players.map((p, i) => (i === s.turn ? { ...p, hand } : p));
  const next = {
    ...addLog(s, `${id} đánh ${combo.cards.map(label).join(' ')}`), players, mustInclude: null,
    trick: { combo, cards: combo.cards, by: s.turn },
  };
  if (!hand.length) return { ok: true, state: { ...next, winner: id, endReason: 'het-bai' } };
  if (heoOnly(hand)) {
    const thoi = [...(s.thoi || []), id];
    const left = s.players.filter((p) => !thoi.includes(p.id));
    const out = addLog({ ...next, thoi }, `${id} thối 2 (chỉ còn heo): về bét`);
    if (left.length === 1) return { ok: true, state: { ...out, winner: left[0].id, endReason: 'con-lai' } };
    return { ok: true, state: advance(out) };
  }
  return { ok: true, state: advance(next) };
}

export function forceSkip(s) {
  if (s.winner) return s;
  if (s.trick) return applyAction(s, s.players[s.turn].id, { type: 'pass' }).state;
  return { ...s, turn: nextIn(s, (s.turn + 1) % s.players.length), mustInclude: null };
}

export function viewFor(s, id) {
  const me = s.players.find((p) => p.id === id);
  if (!me) return null;
  return {
    me: { id, hand: me.hand },
    others: s.players.filter((p) => p.id !== id).map((p) => ({ id: p.id, count: p.hand.length })),
    order: s.players.map((p) => p.id),
    turn: s.players[s.turn].id,
    trick: s.trick && { cards: s.trick.cards, by: s.players[s.trick.by].id },
    passed: s.passed, thoi: s.thoi || [], mustInclude: s.mustInclude, logs: s.logs || [],
    winner: s.winner, endReason: s.endReason,
    // Hết ván: lộ bài còn lại để ghi kết quả (thối heo).
    left: s.winner ? s.players.map((p) => ({ id: p.id, hand: p.hand })) : null,
  };
}
