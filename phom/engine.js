// Luật Phỏm (Tá lả) — thuần logic, không DOM, không mạng.
// Lá bài = số 0..51: rank = c>>2 (0 là 'A' … 12 là 'K'), suit = c&3 (♠ ♣ ♦ ♥). Điểm lá rác = rank + 1 (A = 1 … K = 13).
// ANam chốt: 2–4 người, 9 lá (người đi trước 10). Mỗi lượt ăn lá người trước vừa đánh (nếu ghép thành phỏm) hoặc bốc, rồi đánh 1 lá.
// Phỏm: 3+ lá cùng số, hoặc 3+ lá liên tiếp cùng chất (A thấp nhất). Trước mặt đủ 4 lá đã đánh thì máy tự hạ phỏm (cách ít điểm rác nhất)
// và tự gửi lá rác vào phỏm người hạ trước. Ít điểm rác nhất thắng; không có phỏm là Móm (xếp cuối).
// Lá đánh ra nằm ở chỗ người kế tiếp. Chuyển lá: lấy lá trước mặt người nhiều lá nhất đầu vòng (lá người đi đầu vòng vừa đánh gần nhất)
// đưa tới chỗ người vừa ăn, cho số lá trước mặt mọi người cân bằng. Ván dừng khi mọi người đủ 4 lá (không tính lá đã ăn);
// đã hạ mà tụt về 3 lá thì được đánh thêm 1 lượt.
// Ù: 9 lá (trừ lá sắp đánh) đều nằm trong phỏm → thắng ngay; ở lượt đánh thêm thì chỉ xét các lá rác còn lại. Ù khan: chia ra không có cạ nào → thắng ngay. Đền chỉ ghi chú.

import { shuffle, fail } from '../shared/util.js';
import { addLog, subsets } from '../shared/cards.js';

export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const SUITS = ['♠', '♣', '♦', '♥'];
const HAND = 9, TURNS = 4;

const rankOf = (c) => c >> 2;
const suitOf = (c) => c & 3;
export const card = (r, s) => RANKS.indexOf(r) * 4 + SUITS.indexOf(s);
export const label = (c) => RANKS[rankOf(c)] + SUITS[suitOf(c)];
export const points = (cards) => cards.reduce((a, c) => a + rankOf(c) + 1, 0);

export function isMeld(cards) {
  if (cards.length < 3) return false;
  const s = [...cards].sort((a, b) => a - b);
  if (s.every((c) => rankOf(c) === rankOf(s[0]))) return true;
  return s.every((c, i) => suitOf(c) === suitOf(s[0]) && (i === 0 || rankOf(c) === rankOf(s[i - 1]) + 1));
}

function meldsIn(cards) {
  const out = [];
  for (let r = 0; r < 13; r++) {
    const g = cards.filter((c) => rankOf(c) === r);
    for (let k = 3; k <= g.length; k++) out.push(...subsets(g, k));
  }
  for (let suit = 0; suit < 4; suit++) {
    const has = (r) => cards.includes(r * 4 + suit);
    for (let a = 0; a < 11; a++) for (let b = a + 2; b < 13 && has(b) && [...Array(b - a)].every((_, i) => has(a + i)); b++) {
      out.push(Array.from({ length: b - a + 1 }, (_, i) => (a + i) * 4 + suit));
    }
  }
  return out;
}

// Cách xếp phỏm tốt nhất: các phỏm rời nhau, mỗi phỏm có tối đa 1 lá đã ăn, phủ hết lá đã ăn; ít điểm rác nhất.
// Trả null nếu không cách nào giữ được hết lá đã ăn trong phỏm.
export function arrange(cards, eaten = []) {
  const cands = meldsIn(cards).filter((m) => m.filter((c) => eaten.includes(c)).length <= 1);
  let best = null;
  const used = new Set(), chosen = [];
  (function dfs(i) {
    if (eaten.every((e) => used.has(e))) {
      const dead = cards.filter((c) => !used.has(c));
      const p = points(dead);
      if (!best || p < best.points) best = { melds: chosen.map((m) => [...m]), dead, points: p };
    }
    for (let j = i; j < cands.length; j++) {
      const m = cands[j];
      if (m.some((c) => used.has(c))) continue;
      m.forEach((c) => used.add(c)); chosen.push(m);
      dfs(j + 1);
      chosen.pop(); m.forEach((c) => used.delete(c));
    }
  })(0);
  return best;
}

// Ù: bỏ 1 lá (không phải lá đã ăn) thì phần còn lại đều nằm trong phỏm.
const canU = (hand, eaten) => hand.some((x) => !eaten.includes(x) && arrange(hand.filter((c) => c !== x), eaten)?.dead.length === 0);

// Cạ: 2 lá cùng số, hoặc cùng chất cách nhau 1–2 số. Không có cạ nào là ù khan.
const noCa = (hand) => hand.every((a) => hand.every((b) => a === b || (rankOf(a) !== rankOf(b) && (suitOf(a) !== suitOf(b) || Math.abs(rankOf(a) - rankOf(b)) > 2))));

// Lá đã ăn còn trên tay; lá đã hạ xuống bàn thì không ràng buộc nữa.
const held = (p) => p.eaten.filter((c) => p.hand.includes(c));

// Vừa bốc / ăn xong đã ù chưa. Người đánh thêm: phỏm mới gom hết rác, chỉ thừa 1 lá để đánh, hoặc không thừa lá nào (ù tròn).
function isU(p) {
  if (!p.melds) return canU(p.hand, p.eaten);
  const a = arrange(p.hand, held(p));
  return a.melds.length > 0 && a.dead.length <= 1;
}

const setP = (s, i, f) => ({ ...s, players: s.players.map((p, j) => (j === i ? { ...p, ...f(p) } : p)) });

// opts.deck chỉ dùng cho test. Ván đầu ngẫu nhiên người đi trước, ván sau người thắng đi trước.
export function newGame(ids, opts = {}) {
  const rng = opts.rng || Math.random;
  const deck = opts.deck || shuffle(Array.from({ length: 52 }, (_, i) => i), rng);
  const li = ids.indexOf(opts.leader);
  const first = li >= 0 ? li : Math.floor(rng() * ids.length);
  let k = 0;
  const players = ids.map((id, i) => {
    const n = i === first ? HAND + 1 : HAND;
    const hand = deck.slice(k, k + n).sort((a, b) => a - b);
    k += n;
    return { id, hand, eaten: [], discards: [], melds: null, dead: null, mom: false };
  });
  let s = { players, deck: deck.slice(k), turn: first, first, phase: 'discard', last: null, moved: null, eats: [], laidOrder: [], winner: null, endReason: null, ranking: null, logs: [] };
  for (let j = 0; j < ids.length; j++) {
    const i = (first + j) % ids.length;
    if (noCa(players[i].hand)) return addLog({ ...s, winner: ids[i], endReason: 'u-khan' }, `${ids[i]} ù khan`);
  }
  if (canU(players[first].hand, [])) return addLog({ ...s, winner: ids[first], endReason: 'u' }, `${ids[first]} ù`);
  return s;
}

// Người đi đầu vòng: kể từ người tới lượt, người đầu tiên có nhiều lá trước mặt hơn. Ai cũng bằng nhau thì người tới lượt mở vòng mới.
function leadOf(s, i) {
  const n = s.players.length, len = (j) => s.players[j].discards.length;
  for (let k = 1; k < n; k++) if (len((i + k) % n) > len(i)) return (i + k) % n;
  return i;
}

export function eatError(s, i) {
  const p = s.players[i];
  if (!s.last || s.phase !== 'draw' || s.turn !== i) return 'Không có lá để ăn.';
  if (!arrange([...p.hand, s.last.card], [...held(p), s.last.card])) return `${label(s.last.card)} không ghép thành phỏm với bài của bạn.`;
  return null;
}

export function discardError(s, i, c) {
  const p = s.players[i];
  if (!p.hand.includes(c)) return 'Bạn không có lá này.';
  if (p.eaten.includes(c)) return 'Không được đánh lá đã ăn.';
  if (!arrange(p.hand.filter((x) => x !== c), held(p))) return 'Đánh lá này thì vỡ phỏm chứa lá đã ăn.';
  return null;
}

// Hạ phỏm (trước mặt đủ 4 lá): xếp ít điểm nhất, rồi gửi lá rác vào phỏm của người đã hạ trước.
// Hạ lại sau lượt đánh thêm: phỏm cũ giữ nguyên, phỏm mới nằm cạnh, gửi được cả vào phỏm của mình; thứ tự hạ vẫn tính lần đầu.
function layDown(s, i) {
  const p = s.players[i];
  const a = arrange(p.hand, held(p));
  const melds = [...(p.melds || []), ...a.melds];
  let dead = [...a.dead].sort((x, y) => y - x);
  const mom = !melds.length;
  let players = s.players.map((x, j) => (j === i ? { ...x, melds } : x));
  let sent = [];
  if (!mom) {
    for (let again = true; again;) {
      again = false;
      for (const c of dead) {
        const t = s.laidOrder.map((id) => players.findIndex((x) => x.id === id)).find((j) => players[j].melds.some((m) => isMeld([...m, c])));
        if (t === undefined) continue;
        const mi = players[t].melds.findIndex((m) => isMeld([...m, c]));
        players = players.map((x, j) => (j === t ? { ...x, melds: x.melds.map((m, k) => (k === mi ? [...m, c].sort((u, v) => u - v) : m)) } : x));
        dead = dead.filter((x) => x !== c);
        sent.push(c);
        again = true;
        break;
      }
    }
  }
  s = setP({ ...s, players, laidOrder: p.melds ? s.laidOrder : [...s.laidOrder, p.id] }, i, () => ({ dead, mom, hand: [] }));
  const did = [p.melds && 'đánh thêm', a.melds.length && `hạ ${p.melds ? 'thêm ' : ''}${a.melds.length} phỏm`, sent.length && `gửi ${sent.map(label).join(' ')}`].filter(Boolean).join(', ');
  const txt = `${p.id} ${mom ? `móm (${points(dead)} điểm)` : `${did} · ${points(dead)} điểm`}`;
  return addLog(s, txt);
}

function finish(s) {
  const order = s.laidOrder;
  const ranking = s.players.map((p) => ({ id: p.id, points: points(p.dead), mom: p.mom }))
    .sort((a, b) => a.mom - b.mom || a.points - b.points || order.indexOf(a.id) - order.indexOf(b.id));
  return { ...s, ranking, winner: ranking[0].id, endReason: 'diem' };
}

function uWin(s, i) {
  const p = s.players[i], id = p.id;
  const mine = s.eats.filter((e) => e.by === id);
  // Ăn lá thứ 3 rồi ù: người bị ăn lá đó đền. Ù ở lượt đánh thêm: người ăn lá làm mình được đánh thêm đền.
  const den = mine.length >= 3 ? mine[2].from : (p.melds && s.eats.findLast((e) => e.short === id)?.by) || null;
  if (p.melds) s = setP(s, i, () => ({ melds: [...p.melds, ...arrange(p.hand, held(p)).melds], dead: [], mom: false, hand: [] }));
  return addLog({ ...s, winner: id, endReason: 'u', den }, `${id} ù!`);
}

export function applyAction(s, id, action) {
  if (s.winner) return fail('Ván đã kết thúc.');
  const i = s.turn;
  const p = s.players[i];
  if (p.id !== id) return fail('Chưa tới lượt bạn.');
  const t = action?.type;
  if (t === 'draw' || t === 'eat') {
    if (s.phase !== 'draw') return fail('Bạn đã bốc / ăn rồi, giờ đánh 1 lá.');
    let next;
    if (t === 'draw') {
      if (!s.deck.length) return fail('Hết nọc.'); // 4 người: nọc 15 lá vừa đủ 15 lần bốc, không xảy ra
      next = addLog(setP({ ...s, deck: s.deck.slice(1), moved: null }, i, (x) => ({ hand: [...x.hand, s.deck[0]].sort((a, b) => a - b) })), `${id} bốc`);
    } else {
      const err = eatError(s, i);
      if (err) return fail(err);
      const c = s.last.card;
      const from = s.players.findIndex((x) => x.id === s.last.by);
      const lead = leadOf(s, i), short = s.players[lead].id; // người còn thiếu 1 lá sau lần ăn này
      // moved tính theo chỗ nằm trên bàn: lá lấy từ trước mặt ai (người kế tiếp của người đánh lá đó), đưa tới trước mặt người vừa ăn.
      const moved = lead === from ? null : { card: s.players[lead].discards.at(-1), from: s.players[(lead + 1) % s.players.length].id, to: id };
      next = setP(s, from, (x) => ({ discards: x.discards.filter((d) => d !== c) }));
      if (moved) {
        next = setP(next, lead, (x) => ({ discards: x.discards.slice(0, -1) }));
        next = setP(next, from, (x) => ({ discards: [...x.discards, moved.card] }));
      }
      next = setP(next, i, (x) => ({ hand: [...x.hand, c].sort((a, b) => a - b), eaten: [...x.eaten, c] }));
      next = addLog({ ...next, moved, eats: [...s.eats, { by: id, from: s.last.by, card: c, short }] },
        `${id} ăn ${label(c)} của ${s.last.by}${moved ? `, lấy ${label(moved.card)} ở chỗ ${moved.from} sang bù` : ''}`);
    }
    next = { ...next, phase: 'discard', last: null };
    return { ok: true, state: isU(next.players[i]) ? uWin(next, i) : next };
  }
  if (t === 'discard') {
    if (s.phase !== 'discard') return fail('Phải bốc hoặc ăn trước.');
    const c = action.card;
    const err = discardError(s, i, c);
    if (err) return fail(err);
    let next = setP(s, i, (x) => ({ hand: x.hand.filter((y) => y !== c), discards: [...x.discards, c] }));
    next = addLog({ ...next, last: { card: c, by: id } }, `${id} đánh ${label(c)}`);
    if (next.players[i].discards.length === TURNS) next = layDown(next, i);
    // Người kế tiếp luôn là người còn thiếu lá, trừ ván lưu từ bản cũ (hàng lá còn lệch): bỏ qua ai đã đủ 4.
    const n = s.players.length;
    const k = s.players.map((_, j) => (i + 1 + j) % n).find((j) => next.players[j].discards.length < TURNS);
    if (k === undefined) return { ok: true, state: finish({ ...next, last: null }) };
    const q = next.players[k];
    if (q.melds && !q.hand.length) next = setP(next, k, () => ({ hand: q.dead })); // đánh thêm: cầm lại lá rác (ván lưu từ bản cũ có thể thiếu 2 lá, lượt sau đang cầm rồi)
    return { ok: true, state: { ...next, last: k === i ? null : next.last, turn: k, phase: 'draw' } };
  }
  return fail('Thao tác không hợp lệ.');
}

// Người offline: bốc hộ; tới lúc đánh thì đánh hộ lá rác to nhất đánh được.
export function forceSkip(s) {
  if (s.winner) return s;
  const p = s.players[s.turn];
  if (s.phase === 'draw') return applyAction(s, p.id, { type: 'draw' }).state;
  const c = [...p.hand].reverse().find((x) => !discardError(s, s.turn, x));
  return applyAction(s, p.id, { type: 'discard', card: c }).state;
}

export function viewFor(s, id) {
  const i = s.players.findIndex((p) => p.id === id);
  if (i < 0) return null;
  const me = s.players[i];
  return {
    me: { id, hand: me.hand, eaten: held(me) },
    order: s.players.map((p) => p.id),
    seats: s.players.map((p) => ({ id: p.id, count: p.hand.length, eaten: p.eaten, discards: p.discards, turns: p.discards.length, melds: p.melds, dead: p.dead, mom: p.mom })),
    turn: s.players[s.turn].id, phase: s.phase, last: s.last, moved: s.moved || null, deckCount: s.deck.length,
    canEat: s.turn === i && !eatError(s, i),
    lastTurn: me.discards.length === TURNS - 1,
    logs: s.logs || [], winner: s.winner, endReason: s.endReason, ranking: s.ranking, den: s.den || null,
    left: s.winner ? s.players.map((p) => ({ id: p.id, hand: p.hand, eaten: p.eaten })) : null, // hết ván: lộ bài (người chưa hạ)
  };
}
