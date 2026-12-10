// Luật Tấn (ANam mô tả) — thuần logic, không DOM, không mạng.
// Lá bài = số 0..51: rank = c>>2 (0 là '2' … 12 là 'A'), suit = c&3 (♠ ♣ ♦ ♥). Chất chủ = chất lá cuối chồng bài (lật ngửa).
// Một lượt tấn: người tấn đánh 1 lá vào người bên cạnh (người đỡ). Người đỡ đỡ bằng lá cùng chất lớn hơn, hoặc lá chủ
// (lá thường bị chủ đỡ; chủ chỉ đỡ bằng chủ lớn hơn). Đỡ xong, mọi người còn lại được tấn thêm lá cùng số với lá đã có trên bàn.
// Đỡ không nổi thì bốc hết bài trên bàn. Hết lượt tấn: bốc theo vòng từ người tấn cho đủ 8 lá.
// Đang tấn mà hết bài trên tay thì bốc ngay cho đủ 8 rồi đánh tiếp. Chồng bài hết, ai hết bài trước thắng; người cầm bài cuối thua.

import { shuffle, fail } from '../shared/util.js';

export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const SUITS = ['♠', '♣', '♦', '♥'];
const HAND = 8;

const rankOf = (c) => c >> 2;
const suitOf = (c) => c & 3;
export const card = (r, s) => RANKS.indexOf(r) * 4 + SUITS.indexOf(s);
export const label = (c) => RANKS[rankOf(c)] + SUITS[suitOf(c)];

export const beats = (d, a, trump) => (suitOf(d) === suitOf(a) ? rankOf(d) > rankOf(a) : suitOf(d) === trump);

const addLog = (s, t) => ({ ...s, logs: [...(s.logs || []).slice(-11), t] });
const active = (s) => s.players.map((p, i) => i).filter((i) => !s.players[i].out);
// Người còn chơi kế tiếp sau ghế i (theo vòng).
function nextActive(s, i) {
  const n = s.players.length;
  for (let k = 1; k <= n; k++) if (!s.players[(i + k) % n].out) return (i + k) % n;
  return i;
}

function drawUpTo(s, i) {
  const p = s.players[i];
  const k = Math.max(0, Math.min(HAND - p.hand.length, s.deck.length));
  if (!k) return s;
  const players = s.players.map((x, j) => (j === i ? { ...x, hand: [...x.hand, ...s.deck.slice(0, k)].sort((a, b) => a - b) } : x));
  return { ...s, players, deck: s.deck.slice(k) };
}

// opts.deck chỉ dùng cho test. Ván đầu: ngẫu nhiên người tấn; ván sau: người thắng ván trước tấn.
export function newGame(ids, opts = {}) {
  const rng = opts.rng || Math.random;
  const deck = opts.deck || shuffle(Array.from({ length: 52 }, (_, i) => i), rng);
  const players = ids.map((id, i) => ({ id, hand: deck.slice(i * HAND, i * HAND + HAND).sort((a, b) => a - b), out: false }));
  let rest = deck.slice(ids.length * HAND);
  const trump = suitOf(rest[rest.length - 1]);
  let s = { players, deck: rest, trump, att: 0, def: 0, bout: [], done: [], firstOut: null, outs: [], winner: null, loser: null, logs: [] };
  // Đổi 2 chủ: ai cầm lá 2 chất chủ được đổi lấy lá chủ lật ngửa (luôn có lợi nên tự đổi).
  const two = trump; // card('2', chất chủ) = 0 * 4 + trump
  const holder = players.findIndex((p) => p.hand.includes(two));
  if (holder >= 0) {
    const flip = rest[rest.length - 1];
    s.players = players.map((p, i) => (i === holder ? { ...p, hand: [...p.hand.filter((c) => c !== two), flip].sort((a, b) => a - b) } : p));
    s.deck = [...rest.slice(0, -1), two];
    s = addLog(s, `${players[holder].id} đổi 2${SUITS[trump]} lấy ${label(flip)}`);
  }
  const lead = players.findIndex((p) => p.id === opts.leader);
  s.att = lead >= 0 ? lead : Math.floor(rng() * ids.length);
  s.def = nextActive(s, s.att);
  return addLog(s, `Chủ ${SUITS[trump]} · ${s.players[s.att].id} tấn ${s.players[s.def].id}`);
}

// Ai đang được tấn thêm: người còn chơi, không phải người đỡ, còn bài, chưa bấm Xong. Lúc thường thì chờ mọi lá trên bàn
// được đỡ xong; lúc người đỡ đã chịu bốc (taking) thì cả bàn ném thêm luôn, không cần đỡ (ANam chốt).
function adders(s) {
  if (!s.bout.length) return [];
  // Không giới hạn số lá mỗi lượt (ANam chốt): người đỡ còn bốc bù được thì còn bị tấn tiếp; lượt dừng khi ai cũng Xong.
  if (!s.taking && (s.bout.some((x) => x.d === null) || !s.players[s.def].hand.length)) return [];
  return active(s).filter((i) => i !== s.def && s.players[i].hand.length && !s.done.includes(s.players[i].id));
}

function markOuts(s, from) {
  if (s.deck.length) return s;
  let order = [];
  for (let k = 0; k < s.players.length; k++) order.push((from + k) % s.players.length);
  for (const i of order) {
    const p = s.players[i];
    if (p.out || p.hand.length) continue;
    s = addLog({ ...s, players: s.players.map((x, j) => (j === i ? { ...x, out: true } : x)), outs: [...s.outs, p.id], firstOut: s.firstOut || p.id }, `${p.id} hết bài`);
  }
  return s;
}

// Kết thúc lượt tấn: took = người đỡ bốc bài trên bàn.
function endBout(s, took) {
  const defP = s.players[s.def];
  let next = { ...s, bout: [], done: [], taking: false };
  if (took) {
    const cards = s.bout.flatMap((x) => (x.d === null ? [x.a] : [x.a, x.d]));
    next.players = s.players.map((p, i) => (i === s.def ? { ...p, hand: [...p.hand, ...cards].sort((a, b) => a - b) } : p));
    next = addLog(next, `${defP.id} không đỡ được, bốc ${cards.length} lá`);
  } else next = addLog(next, `${defP.id} đỡ xong`);
  for (let k = 0; k < s.players.length; k++) { // bốc theo vòng từ người tấn
    const i = (s.att + k) % s.players.length;
    if (!next.players[i].out) next = drawUpTo(next, i);
  }
  next = markOuts(next, s.att);
  const left = active(next);
  if (left.length <= 1) {
    const loser = left.length ? next.players[left[0]].id : null;
    return addLog({ ...next, winner: next.firstOut, loser }, loser ? `${loser} cầm bài cuối cùng` : 'Mọi người cùng hết bài');
  }
  // Đỡ được: người đỡ tấn tiếp; bốc bài: người sau người đỡ tấn.
  const att = took ? nextActive(next, s.def) : (next.players[s.def].out ? nextActive(next, s.def) : s.def);
  const def = nextActive(next, att);
  return addLog({ ...next, att, def }, `${next.players[att].id} tấn ${next.players[def].id}`);
}

// Sau mỗi nước: lá vừa hết trên tay thì bốc ngay; không còn ai tấn thêm được thì hết lượt tấn.
function settle(s, i) {
  if (!s.players[i].hand.length) s = drawUpTo(s, i);
  if (s.taking && !adders(s).length) return endBout(s, true);
  if (s.bout.length && s.bout.every((x) => x.d !== null) && !adders(s).length) return endBout(s, false);
  return s;
}

const remove = (s, i, c) => ({ ...s, players: s.players.map((p, j) => (j === i ? { ...p, hand: p.hand.filter((x) => x !== c) } : p)) });

export function applyAction(s, id, action) {
  if (s.winner) return fail('Ván đã kết thúc.');
  const i = s.players.findIndex((p) => p.id === id);
  if (i < 0 || s.players[i].out) return fail('Bạn không còn trong ván.');
  const t = action?.type;
  const c = action?.card;
  const has = (x) => s.players[i].hand.includes(x);
  const open = s.bout.find((x) => x.d === null);
  if (t === 'attack') {
    if (!has(c)) return fail('Bạn không có lá này.');
    if (!s.bout.length) {
      if (i !== s.att) return fail('Chưa tới lượt bạn tấn.');
    } else {
      if (!adders(s).includes(i)) return fail(open ? 'Chờ người đỡ đỡ xong đã.' : 'Bạn không tấn thêm được lúc này.');
      if (!s.bout.some((x) => rankOf(x.a) === rankOf(c) || (x.d !== null && rankOf(x.d) === rankOf(c)))) return fail('Chỉ tấn thêm lá cùng số với lá đã có trên bàn.');
    }
    const next = addLog({ ...remove(s, i, c), bout: [...s.bout, { a: c, d: null }], done: [] }, `${id} tấn ${label(c)}`);
    return { ok: true, state: settle(next, i) };
  }
  if (t === 'defend') {
    if (i !== s.def || !open || s.taking) return fail('Không có lá nào cần bạn đỡ.');
    if (!has(c)) return fail('Bạn không có lá này.');
    if (!beats(c, open.a, s.trump)) return fail(`${label(c)} không đỡ được ${label(open.a)}.`);
    const bout = s.bout.map((x) => (x === open ? { ...x, d: c } : x));
    return { ok: true, state: settle(addLog({ ...remove(s, i, c), bout }, `${id} đỡ ${label(open.a)} bằng ${label(c)}`), i) };
  }
  if (t === 'take') { // chịu bốc: chưa bốc ngay, chờ cả bàn ném thêm lá cùng số rồi bấm Xong
    if (i !== s.def || !open || s.taking) return fail('Không có lá nào cần bạn đỡ.');
    const next = addLog({ ...s, taking: true, done: [] }, `${id} chịu bốc`);
    return { ok: true, state: adders(next).length ? next : endBout(next, true) };
  }
  if (t === 'done') {
    if (!adders(s).includes(i)) return fail('Bạn không tấn thêm được lúc này.');
    const next = { ...s, done: [...s.done, id] };
    return { ok: true, state: adders(next).length ? next : endBout(next, !!s.taking) };
  }
  return fail('Thao tác không hợp lệ.');
}

// Người offline: đang đỡ thì bốc, đang mở lượt tấn thì tấn hộ lá nhỏ nhất, đang được tấn thêm thì bấm Xong hộ.
export function forceSkip(s, ids = []) {
  if (s.winner) return s;
  if (!s.bout.length) return applyAction(s, s.players[s.att].id, { type: 'attack', card: s.players[s.att].hand[0] }).state;
  if (s.bout.some((x) => x.d === null) && !s.taking) return applyAction(s, s.players[s.def].id, { type: 'take' }).state;
  return ids.reduce((x, id) => { const r = applyAction(x, id, { type: 'done' }); return r.ok ? r.state : x; }, s);
}

export function viewFor(s, id) {
  const me = s.players.find((p) => p.id === id);
  if (!me) return null;
  const open = s.bout.some((x) => x.d === null) && !s.taking;
  return {
    me: { id, hand: me.hand },
    others: s.players.filter((p) => p.id !== id).map((p) => ({ id: p.id, count: p.hand.length })),
    order: s.players.map((p) => p.id),
    outs: s.outs, trump: s.trump, trumpCard: s.deck.length ? s.deck[s.deck.length - 1] : null, deckCount: s.deck.length,
    att: s.players[s.att].id, def: s.players[s.def].id, bout: s.bout, taking: !!s.taking,
    turn: !s.bout.length ? s.players[s.att].id : open ? s.players[s.def].id : null,
    waitingOn: adders(s).map((i) => s.players[i].id),
    logs: s.logs || [], winner: s.winner, loser: s.loser, firstOut: s.firstOut,
    left: s.winner ? s.players.map((p) => ({ id: p.id, hand: p.hand })) : null, // hết ván: lộ bài còn lại của mọi người
  };
}
