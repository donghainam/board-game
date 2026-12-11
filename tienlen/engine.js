// Luật Tiến Lên miền Nam — thuần logic, không DOM, không mạng.
// Lá bài = số 0..51: rank = c>>2 (0 là '3' … 11 là 'A', 12 là '2'), suit = c&3 (♠ ♣ ♦ ♥).

import { shuffle, fail } from '../shared/util.js';

export const RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
export const SUITS = ['♠', '♣', '♦', '♥'];
const HEO = 12;

const rankOf = (c) => c >> 2;
export const card = (r, s) => RANKS.indexOf(r) * 4 + SUITS.indexOf(s);
export const label = (c) => RANKS[rankOf(c)] + SUITS[c & 3];

function isRun(ranks) {
  return ranks.every((r, i) => r !== HEO && (i === 0 || r === ranks[i - 1] + 1));
}

export function classify(cards) {
  const n = cards.length;
  if (!n || new Set(cards).size !== n) return null;
  const s = [...cards].sort((a, b) => a - b);
  const r = s.map(rankOf);
  const top = s[n - 1];
  const same = r.every((x) => x === r[0]);
  if (n === 1) return { type: 'single', len: 1, top };
  if (same && n <= 4) return { type: ['', '', 'pair', 'triple', 'quad'][n], len: n, top };
  if (n >= 3 && isRun(r)) return { type: 'straight', len: n, top };
  if (n >= 6 && n % 2 === 0) {
    const pairs = [];
    for (let i = 0; i < n; i += 2) {
      if (r[i] !== r[i + 1]) return null;
      pairs.push(r[i]);
    }
    if (isRun(pairs)) return { type: 'pairseq', len: n / 2, top };
  }
  return null;
}

export function canBeat(play, cur) {
  if (!play) return false;
  if (!cur) return true;
  if (play.type === cur.type && play.len === cur.len) return play.top > cur.top;
  const heo = rankOf(cur.top) === HEO;
  const ps3 = play.type === 'pairseq' && play.len === 3;
  const ps4 = play.type === 'pairseq' && play.len === 4;
  const quad = play.type === 'quad';
  if (cur.type === 'single' && heo) return ps3 || quad || ps4;
  if (cur.type === 'pair' && heo) return quad || ps4;
  if (cur.type === 'pairseq' && cur.len === 3) return quad || ps4;
  if (cur.type === 'quad') return ps4;
  return false;
}

// ---------- Diễn biến ván ----------

export function instantWin(hand) {
  const cnt = Array(13).fill(0);
  hand.forEach((c) => cnt[rankOf(c)]++);
  if (cnt.slice(0, 12).every((n) => n > 0)) return 'sanh-rong';
  if (cnt[HEO] === 4) return 'tu-quy-2';
  if (cnt.reduce((a, n) => a + (n >> 1), 0) >= 6) return '6-doi';
  for (let i = 0, run = 0; i < 12; i++) {
    run = cnt[i] >= 2 ? run + 1 : 0;
    if (run >= 5) return '5-doi-thong';
  }
  return null;
}

// opts.deck chỉ dùng cho test: bộ bài đã xếp sẵn.
export function newGame(ids, opts = {}) {
  const deck = opts.deck || shuffle(Array.from({ length: 52 }, (_, i) => i), opts.rng);
  const players = ids.map((id, i) => ({
    id, hand: deck.slice(i * 13, i * 13 + 13).sort((a, b) => a - b),
  }));
  const s = {
    players, turn: 0, trick: null, passed: [], played: [], mustInclude: null,
    winner: null, endReason: null, notes: [],
  };
  const lead = players.findIndex((p) => p.id === opts.leader);
  if (lead >= 0) s.turn = lead;
  else {
    const min = Math.min(...players.flatMap((p) => p.hand));
    s.turn = players.findIndex((p) => p.hand.includes(min));
    s.mustInclude = min;
  }
  // Nhiều người tới trắng: ghế gần chủ bàn nhất (index nhỏ nhất) thắng.
  for (const p of players) {
    const w = instantWin(p.hand);
    if (w) return settle({ ...s, winner: p.id, endReason: w, mustInclude: null });
  }
  return s;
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

// Điểm hết ván (ANam chốt). Đánh hết bài: Nhất +4; người còn lại xếp theo số lá còn (ít lá xếp trên; bằng lá thì ai ngồi
// gần người Nhất theo chiều đánh hơn xếp trên) được 3, 2, 1; thối heo đen −1, heo đỏ −2, thối 3♠ −1 mỗi lá.
// Cóng: xếp bét, không có điểm hạng, −6 (nặng hơn mọi kiểu thối). Tới trắng: người tới +8, người khác 0. Phạt không cộng cho ai.
const PLACE = [['Nhất', 4], ['Nhì', 3], ['Ba', 2], ['Bét', 1]];
function settle(s) {
  if (s.endReason !== 'het-bai') {
    return { ...s, points: Object.fromEntries(s.players.map((p) => [p.id, p.id === s.winner ? 8 : 0])), notes: [{ id: s.winner, text: '+8 điểm' }] };
  }
  const n = s.players.length, w = s.players.findIndex((p) => p.id === s.winner);
  const seat = (p) => (s.players.indexOf(p) - w + n) % n; // 0 = người Nhất, tăng dần theo chiều đánh
  const ranked = s.players.filter((p) => s.played.includes(p.id)).sort((a, b) => a.hand.length - b.hand.length || seat(a) - seat(b));
  const points = {}, notes = [];
  const won = (id) => (s.chops || []).filter((c) => c.by === id).reduce((a, c) => a + c.value, 0);
  const lost = (id) => (s.chops || []).filter((c) => c.from === id).reduce((a, c) => a + c.value, 0);
  ranked.forEach((p, r) => {
    const [place, pts] = PLACE[r];
    const den = p.hand.filter((c) => rankOf(c) === HEO && (c & 3) < 2).length, red = p.hand.filter((c) => rankOf(c) === HEO && (c & 3) >= 2).length;
    const ba = p.hand.includes(0) ? 1 : 0; // 3♠
    points[p.id] = pts - den - 2 * red - ba + won(p.id) - lost(p.id);
    const parts = [`${place} +${pts}`];
    if (won(p.id)) parts.push(`chặt +${won(p.id)}`);
    if (lost(p.id)) parts.push(`bị chặt −${lost(p.id)}`);
    if (den) parts.push(`thối heo đen ×${den} −${den}`);
    if (red) parts.push(`thối heo đỏ ×${red} −${2 * red}`);
    if (ba) parts.push('thối 3♠ −1');
    notes.push({ id: p.id, text: parts.length > 1 ? `${parts.join(', ')} → ${points[p.id] < 0 ? '−' : ''}${Math.abs(points[p.id])} điểm` : `${parts[0]} điểm` });
  });
  for (const p of s.players) if (!(p.id in points)) { points[p.id] = -6; notes.push({ id: p.id, text: 'bị cóng −6 điểm' }); }
  return { ...s, points, notes };
}

// Chặt (ANam chốt): tứ quý / đôi thông đè heo, hoặc đè tiếp bộ vừa chặt (chặt chồng). Người bị chặt trả người chặt giá bộ
// của mình: heo đen 2, heo đỏ 4 mỗi lá; 3 đôi thông 4 (bằng heo đỏ), tứ quý 5, 4 đôi thông 6. Chặt chồng chỉ tính lần chặt sau cùng: người bị chặt
// sau cùng trả, người trước đó thoát, không cộng dồn. Cộng vào điểm lúc hết ván.
const chopValue = (t) => (rankOf(t.combo.top) === HEO ? t.cards.reduce((a, c) => a + ((c & 3) >= 2 ? 4 : 2), 0)
  : t.combo.type === 'quad' ? 5 : t.combo.len === 3 ? 4 : 6);

// Nhật ký nước đi (12 dòng gần nhất) cho ô 📜 trên bàn; id người chơi được giao diện thay bằng tên.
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
  const cards = action.cards;
  if (!cards.every((c) => me.hand.includes(c)) || new Set(cards).size !== cards.length) {
    return fail('Bạn không có những lá này.');
  }
  const combo = classify(cards);
  if (!combo) return fail('Bộ bài không hợp lệ.');
  if (s.mustInclude !== null && !cards.includes(s.mustInclude)) {
    return fail(`Lượt đầu phải có lá ${label(s.mustInclude)}.`);
  }
  if (!canBeat(combo, s.trick?.combo)) return fail('Không chặn được bộ trên bàn.');
  const bomb = combo.type === 'quad' || combo.type === 'pairseq';
  const chain = !!(s.trick && bomb && (rankOf(s.trick.combo.top) === HEO || s.trick.chain));
  let chops = s.chops || [];
  if (chain) chops = [...(s.trick.chain ? chops.slice(0, -1) : chops), { by: id, from: s.players[s.trick.by].id, value: chopValue(s.trick) }];
  const hand = me.hand.filter((c) => !cards.includes(c));
  const players = s.players.map((p, i) => (i === s.turn ? { ...p, hand } : p));
  let next = {
    ...addLog(s, `${id} ${chain ? `chặt ${s.players[s.trick.by].id} bằng` : 'đánh'} ${[...cards].sort((a, b) => a - b).map(label).join(' ')}`), players, mustInclude: null,
    trick: { combo, cards: [...cards].sort((a, b) => a - b), by: s.turn, chain }, chops,
    played: s.played.includes(id) ? s.played : [...s.played, id],
  };
  if (!hand.length) {
    return { ok: true, state: settle({ ...next, winner: id, endReason: 'het-bai' }) };
  }
  return { ok: true, state: advance(next) };
}

export function forceSkip(s) {
  if (s.winner) return s;
  if (s.trick) return applyAction(s, s.players[s.turn].id, { type: 'pass' }).state;
  return { ...s, turn: (s.turn + 1) % s.players.length, mustInclude: null };
}

export function viewFor(s, id) {
  const me = s.players.find((p) => p.id === id);
  if (!me) return null;
  return {
    me: { id, hand: me.hand },
    others: s.players.filter((p) => p.id !== id).map((p) => ({ id: p.id, count: p.hand.length })),
    order: s.players.map((p) => p.id),
    turn: s.players[s.turn].id,
    trick: s.trick && { cards: s.trick.cards, type: s.trick.combo.type, by: s.players[s.trick.by].id },
    passed: s.passed, mustInclude: s.mustInclude, logs: s.logs || [],
    winner: s.winner, endReason: s.endReason, notes: s.notes, points: s.points || null,
    left: s.winner ? s.players.map((p) => ({ id: p.id, hand: p.hand })) : null, // hết ván: lộ bài còn lại của mọi người
  };
}
