// Luật UNO (thư mục sacbai, trước đây tên Sắc Bài) — thuần logic. Lá = {c: màu 'r'|'y'|'g'|'b' hoặc 'k' (đen), v: '0'..'9'|'+2'|'chan'|'dao'|'doi'|'+4', id}.

import { shuffle, fail } from '../shared/util.js';

export const COLORS = ['r', 'y', 'g', 'b'];
const HAND = 7;

export function buildDeck() {
  const d = [];
  for (const c of COLORS) {
    for (let n = 1; n <= 9; n++) d.push({ c, v: String(n) }, { c, v: String(n) });
    d.push({ c, v: '0' }, { c, v: '+2' }, { c, v: '+2' }, { c, v: 'chan' }, { c, v: 'chan' }, { c, v: 'dao' }, { c, v: 'dao' });
  }
  for (let i = 0; i < 4; i++) d.push({ c: 'k', v: 'doi' }, { c: 'k', v: '+4' });
  return d.map((card, id) => ({ ...card, id }));
}

const isNumber = (card) => /^\d$/.test(card.v);

// config.stack: luật nhà "Progressive Uno" (cộng dồn +2 / +4), chủ bàn bật ở phòng chờ; mặc định theo luật gốc là không cộng dồn.
export function start(ids, { lastWinner, config } = {}, rng = Math.random) {
  // id gán sau khi trộn: id không suy ra được màu/số của lá.
  const deck = shuffle(buildDeck(), rng).map((c, id) => ({ ...c, id }));
  const players = ids.map((id) => ({ id, hand: deck.splice(0, HAND) }));
  let i = deck.findIndex(isNumber); // lá mở đầu luôn là lá số
  const [top] = deck.splice(i, 1);
  return {
    players, deck, discard: [top], color: top.c, turn: Math.max(0, ids.indexOf(lastWinner)), dir: 1, stack: !!config?.stack,
    penalty: null, drew: false, drawnId: null, unannounced: null, winner: null,
  };
}

// hand: bài trên tay người đánh. main.js và bot dùng chung: s chỉ cần { penalty, color, discard: [lá trên cùng] }
export function canPlay(s, card, hand) {
  if (s.penalty) return card.v === s.penalty.kind; // cộng dồn: +2 chỉ chồng +2, +4 chỉ chồng +4
  if (card.v === '+4' && hand.some((c) => c.c === s.color)) return false; // còn lá đúng màu thì không được đánh Wild Draw Four
  return card.c === 'k' || card.c === s.color || card.v === s.discard.at(-1).v;
}

// Bốc n lá cho người pi (mutate s). Chồng bài hết thì trộn lại bài đã đánh, chừa lá trên cùng.
function drawCards(s, pi, n, rng) {
  const got = [];
  for (let k = 0; k < n; k++) {
    if (!s.deck.length) {
      if (s.discard.length <= 1) break;
      s.deck = shuffle(s.discard.slice(0, -1), rng);
      s.discard = s.discard.slice(-1);
    }
    const card = s.deck.pop();
    s.players[pi].hand.push(card);
    got.push(card);
  }
  return got;
}

const CN = { r: 'đỏ', y: 'vàng', g: 'lục', b: 'lam', k: 'đen' }, VN = { '+2': 'Draw Two', '+4': 'Wild Draw Four', chan: 'Skip', dao: 'Reverse', doi: 'Wild' };
const cardText = (c) => `${VN[c.v] || c.v} ${CN[c.c]}`;
// Nhật ký nước đi (12 dòng gần nhất) cho ô 📜 trên bàn; id người chơi được giao diện thay bằng tên.
const log = (s, t) => { s.logs = [...(s.logs || []).slice(-11), t]; };

function advance(s, step = 1) {
  const n = s.players.length;
  s.turn = (((s.turn + step * (s.dir || 1)) % n) + n) % n; // dir: 1 theo vòng ghế, -1 ngược lại (ván lưu từ bản cũ chưa có thì là 1)
  s.drew = false;
  s.drawnId = null;
}

export function apply(state, id, action, rng = Math.random) {
  if (state.winner) return fail('Ván đã kết thúc.');
  const pi = state.players.findIndex((p) => p.id === id);
  if (pi < 0) return fail('Bạn không chơi ván này.');
  const s = structuredClone(state);
  const type = action?.type;

  if (type === 'bao') {
    if (s.unannounced !== id) return fail('Không cần hô UNO lúc này.');
    s.unannounced = null;
    log(s, `${id} hô UNO (còn 1 lá)`);
    return { ok: true, state: s };
  }
  if (type === 'bat') {
    const t = s.unannounced;
    if (!t || action.target !== t || t === id) return fail('Không bắt được.');
    drawCards(s, s.players.findIndex((p) => p.id === t), 2, rng);
    s.unannounced = null;
    log(s, `${id} bắt ${t} quên hô UNO: ${t} bốc 2 lá`);
    return { ok: true, state: s };
  }

  if (s.turn !== pi) return fail('Chưa tới lượt bạn.');
  if (!['play', 'draw', 'pass'].includes(type)) return fail('Thao tác không hợp lệ.');
  if (s.unannounced && s.unannounced !== id) s.unannounced = null; // người kế đã đi → hết quyền Bắt
  const me = s.players[pi];

  if (type === 'pass') {
    if (!s.drew) return fail('Phải bốc bài trước khi qua.');
    log(s, `${id} qua lượt`);
    advance(s);
    return { ok: true, state: s };
  }
  if (type === 'draw') {
    if (s.drew) return fail('Bạn đã bốc rồi.');
    if (s.penalty) {
      log(s, `${id} bốc phạt ${s.penalty.n} lá`);
      drawCards(s, pi, s.penalty.n, rng);
      s.penalty = null;
      advance(s);
      return { ok: true, state: s };
    }
    const [card] = drawCards(s, pi, 1, rng);
    log(s, `${id} bốc 1 lá`);
    if (card && canPlay(s, card, me.hand)) { s.drew = true; s.drawnId = card.id; } else advance(s);
    return { ok: true, state: s };
  }

  const idx = me.hand.findIndex((c) => c.id === action.card);
  if (idx < 0) return fail('Bạn không có lá này.');
  const card = me.hand[idx];
  if (s.drew && card.id !== s.drawnId) return fail('Chỉ được đánh lá vừa bốc.');
  if (!canPlay(s, card, me.hand)) return fail(s.penalty ? `Phải chặn bằng ${s.penalty.kind}, hoặc bốc phạt.` : card.v === '+4' ? 'Còn lá đúng màu trên bàn thì chưa được đánh Wild Draw Four.' : 'Lá này không hợp màu/số.');
  if (card.c === 'k' && !COLORS.includes(action.color)) return fail('Hãy chọn màu.');
  me.hand.splice(idx, 1);
  s.discard.push(card);
  log(s, `${id} đánh ${cardText(card)}${card.c === 'k' ? `, chọn màu ${CN[action.color]}` : ''}`);
  s.color = card.c === 'k' ? action.color : card.c;
  const plus = card.v === '+2' || card.v === '+4' ? Number(card.v.slice(1)) : 0;
  if (plus && s.stack) s.penalty = { n: (s.penalty?.n || 0) + plus, kind: card.v };
  if (!me.hand.length) { s.winner = id; return { ok: true, state: s }; }
  if (me.hand.length === 1) s.unannounced = id;
  if (plus && !s.stack) { // luật gốc: người kế bốc ngay và mất lượt
    advance(s);
    log(s, `${s.players[s.turn].id} bốc ${plus} lá, mất lượt`);
    drawCards(s, s.turn, plus, rng);
  }
  if (card.v === 'dao') s.dir = -(s.dir || 1);
  // Bàn 2 người thì Reverse như Skip: người đánh đi tiếp.
  advance(s, card.v === 'chan' || (card.v === 'dao' && s.players.length === 2) ? 2 : 1);
  return { ok: true, state: s };
}

export function viewFor(s, id) {
  const me = s.players.find((p) => p.id === id);
  if (!me) return null;
  return {
    me: { id, hand: me.hand },
    others: s.players.filter((p) => p.id !== id).map((p) => ({ id: p.id, count: p.hand.length })),
    order: s.players.map((p) => p.id),
    top: s.discard.at(-1), color: s.color, penalty: s.penalty, turn: s.players[s.turn].id, dir: s.dir || 1,
    drew: s.drew, drawnId: s.players[s.turn].id === id ? s.drawnId : null, unannounced: s.unannounced,
    waitingOn: s.unannounced ? [s.unannounced] : [], // để bot (shared/table.js) được hô UNO dù chưa tới lượt
    deckCount: s.deck.length, winner: s.winner, logs: s.logs || [],
    left: s.winner ? s.players.map((p) => ({ id: p.id, hand: p.hand })) : null, // hết ván: lộ bài còn lại của mọi người
  };
}

// Bỏ lượt hộ người offline: đang bị phạt thì bốc phạt, đã bốc thì qua, chưa thì bốc 1 lá rồi chuyển lượt.
export function forceSkip(state, rng = Math.random) {
  if (state.winner) return state;
  const s = structuredClone(state);
  if (s.unannounced && s.unannounced !== s.players[s.turn].id) s.unannounced = null;
  if (s.penalty) { drawCards(s, s.turn, s.penalty.n, rng); s.penalty = null; } else if (!s.drew) drawCards(s, s.turn, 1, rng);
  advance(s);
  return s;
}
