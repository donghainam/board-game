// Luật Sâm Lốc — thuần logic, không DOM, không mạng.
// Lá bài = số 0..51: rank = c>>2 (0 là '3' … 11 là 'A', 12 là '2'), suit = c&3 chỉ để vẽ: Sâm không xét chất.
// ANam chốt: 10 lá/người, 2–5 người; rác / đôi / sám / sảnh / tứ quý; sảnh có thể có A-2 ở đầu (A-2-3, 2-3-4…);
// tứ quý chặt heo; đầu ván được báo Sâm; ai hết bài trước thắng.

import { shuffle, fail } from '../shared/util.js';

export const RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
export const SUITS = ['♠', '♣', '♦', '♥'];
const HEO = 12, ACE = 11;
const HAND = 10;

const rankOf = (c) => c >> 2;
export const card = (r, s) => RANKS.indexOf(r) * 4 + SUITS.indexOf(s);
export const label = (c) => RANKS[rankOf(c)] + SUITS[c & 3];
const lowOf = (r) => (r === ACE ? 0 : r === HEO ? 1 : r + 2); // thứ tự khi A, 2 đứng đầu sảnh

const consecutive = (v) => v.every((x, i) => i === 0 || x === v[i - 1] + 1);

// top: giá trị so to nhỏ trong cùng loại, cùng số lá (không xét chất nên bằng nhau là không chặn được).
export function classify(cards) {
  const n = cards.length;
  if (!n || new Set(cards).size !== n) return null;
  const s = [...cards].sort((a, b) => a - b);
  const r = s.map(rankOf);
  if (n === 1) return { type: 'single', len: 1, top: r[0], cards: s };
  if (r.every((x) => x === r[0]) && n <= 4) return { type: ['', '', 'pair', 'triple', 'quad'][n], len: n, top: r[0], cards: s };
  if (n < 3 || new Set(r).size !== n) return null;
  if (!r.includes(HEO) && consecutive(r)) return { type: 'straight', len: n, top: r[n - 1], cards: s };
  const low = r.map(lowOf).sort((a, b) => a - b);
  // Sảnh có heo: A-2-3…, 2-3-4…; lá cao nhất (theo thứ tự đó) quyết định to nhỏ, luôn nhỏ hơn sảnh thường cùng số lá.
  if (r.includes(HEO) && consecutive(low)) return { type: 'straight', len: n, top: low[n - 1] - 2, cards: s };
  return null;
}

export function canBeat(play, cur) {
  if (!play) return false;
  if (!cur) return true;
  if (play.type === 'quad' && cur.type === 'single' && cur.top === HEO) return true; // tứ quý chặt heo
  return play.type === cur.type && play.len === cur.len && play.top > cur.top;
}

export function playError(hand, cards, trick) {
  if (!cards.length || !cards.every((c) => hand.includes(c)) || new Set(cards).size !== cards.length) return 'Bạn không có những lá này.';
  const combo = classify(cards);
  if (!combo) return 'Bộ bài không hợp lệ.';
  if (!canBeat(combo, trick)) return 'Không chặn được bộ trên bàn.';
  return null;
}

const addLog = (s, t) => ({ ...s, logs: [...(s.logs || []).slice(-11), t] });

// opts.deck chỉ dùng cho test. Ván đầu chọn ngẫu nhiên người đi trước, ván sau người thắng đi trước.
export function newGame(ids, opts = {}) {
  const rng = opts.rng || Math.random;
  const deck = opts.deck || shuffle(Array.from({ length: 52 }, (_, i) => i), rng);
  const players = ids.map((id, i) => ({ id, hand: deck.slice(i * HAND, i * HAND + HAND).sort((a, b) => a - b) }));
  const lead = players.findIndex((p) => p.id === opts.leader);
  return {
    players, turn: lead >= 0 ? lead : Math.floor(rng() * ids.length), trick: null, passed: [],
    phase: 'sam', samAsk: {}, sam: null, winner: null, endReason: null, logs: [],
  };
}

function advance(s) {
  const n = s.players.length;
  for (let k = 1; k <= n; k++) {
    const j = (s.turn + k) % n;
    if (s.trick && j === s.trick.by) return { ...s, turn: j, trick: null, passed: [] };
    if (!s.passed.includes(s.players[j].id)) return { ...s, turn: j };
  }
  return s;
}

// Mọi người đã trả lời báo Sâm: người báo gần người đi trước nhất được đi trước.
function closeAsk(s) {
  const n = s.players.length;
  for (let k = 0; k < n; k++) {
    const j = (s.turn + k) % n;
    const id = s.players[j].id;
    if (s.samAsk[id]) return addLog({ ...s, phase: 'play', sam: id, turn: j }, `${id} báo Sâm!`);
  }
  return { ...s, phase: 'play' };
}

export function applyAction(s, id, action) {
  if (s.winner) return fail('Ván đã kết thúc.');
  if (s.phase === 'sam') {
    if (action?.type !== 'sam') return fail('Đang chờ mọi người quyết báo Sâm.');
    if (!s.players.some((p) => p.id === id) || id in s.samAsk) return fail('Bạn đã chọn rồi.');
    const next = { ...s, samAsk: { ...s.samAsk, [id]: !!action.yes } };
    return { ok: true, state: Object.keys(next.samAsk).length === s.players.length ? closeAsk(next) : next };
  }
  const me = s.players[s.turn];
  if (me.id !== id) return fail('Chưa tới lượt bạn.');
  if (action?.type === 'pass') {
    if (!s.trick) return fail('Bạn đang được đi trước, không bỏ lượt được.');
    const next = advance(addLog({ ...s, passed: [...s.passed, id] }, `${id} bỏ lượt`));
    return { ok: true, state: next.trick ? next : addLog(next, `Vòng mới: ${next.players[next.turn].id} đi trước`) };
  }
  if (action?.type !== 'play' || !Array.isArray(action.cards)) return fail('Thao tác không hợp lệ.');
  const err = playError(me.hand, action.cards, s.trick?.combo);
  if (err) return fail(err);
  const combo = classify(action.cards);
  const hand = me.hand.filter((c) => !action.cards.includes(c));
  const players = s.players.map((p, i) => (i === s.turn ? { ...p, hand } : p));
  const next = {
    ...addLog(s, `${id} đánh ${combo.cards.map(label).join(' ')}${hand.length === 1 ? ' · báo 1 lá' : ''}`), players,
    trick: { combo, cards: combo.cards, by: s.turn },
  };
  if (s.sam && s.sam !== id) return { ok: true, state: addLog({ ...next, winner: id, endReason: 'chan-sam' }, `${id} chặn Sâm của ${s.sam}`) };
  if (!hand.length) return { ok: true, state: { ...next, winner: id, endReason: s.sam === id ? 'sam' : 'het-bai' } };
  return { ok: true, state: advance(next) };
}

export function forceSkip(s, ids = []) {
  if (s.winner) return s;
  if (s.phase === 'sam') return ids.reduce((x, id) => (id in x.samAsk ? x : applyAction(x, id, { type: 'sam', yes: false }).state), s);
  if (s.trick) return applyAction(s, s.players[s.turn].id, { type: 'pass' }).state;
  const me = s.players[s.turn];
  return applyAction(s, me.id, { type: 'play', cards: [me.hand[0]] }).state; // đi trước thì đánh hộ lá nhỏ nhất
}

export function viewFor(s, id) {
  const me = s.players.find((p) => p.id === id);
  if (!me) return null;
  const asking = s.phase === 'sam';
  return {
    me: { id, hand: me.hand },
    others: s.players.filter((p) => p.id !== id).map((p) => ({ id: p.id, count: p.hand.length })),
    order: s.players.map((p) => p.id),
    turn: asking ? null : s.players[s.turn].id,
    leader: s.players[s.turn].id,
    waitingOn: asking ? s.players.map((p) => p.id).filter((x) => !(x in s.samAsk)) : [],
    asked: asking ? id in s.samAsk : true,
    sam: s.sam, trick: s.trick && { cards: s.trick.cards, by: s.players[s.trick.by].id },
    passed: s.passed, logs: s.logs || [], winner: s.winner, endReason: s.endReason,
    left: s.winner ? s.players.map((p) => ({ id: p.id, hand: p.hand })) : null,
  };
}
