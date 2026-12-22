// Luật Exploding Kittens (thư mục bomxit, trước đây tên Bom Xịt) — thuần logic. Lá = {t: 'soi'|'ne'|'don'|'xao'|'xin'|'chan'|'keo'|'bom'|'meo1'…'meo5', id}. Số lá, cách chia và tác dụng theo tờ luật gốc (56 lá). deck: phần tử cuối là lá trên cùng.

import { shuffle, fail } from '../shared/util.js';

export const WINDOW = 3000; // cửa sổ để người khác đánh Nope (ms)
const COUNTS = { soi: 5, ne: 4, chan: 5, don: 4, xao: 4, xin: 4, meo1: 4, meo2: 4, meo3: 4, meo4: 4, meo5: 4 }; // cùng 6 Defuse, 4 Exploding Kitten
const HAND = 7; // chưa tính 1 Defuse phát sẵn
const PLAYABLE = ['soi', 'ne', 'don', 'xao', 'xin'];

export function start(ids, { lastWinner } = {}, rng = Math.random) {
  let id = 0;
  const mk = (t) => ({ t, id: id++ });
  const actions = shuffle(Object.entries(COUNTS).flatMap(([t, n]) => Array.from({ length: n }, () => mk(t))), rng);

  const players = ids.map((pid) => ({ id: pid, hand: [mk('keo'), ...actions.splice(0, HAND)], alive: true }));
  const deck = shuffle([...actions, ...Array.from({ length: Math.min(2, 6 - ids.length) }, () => mk('keo')), ...Array.from({ length: ids.length - 1 }, () => mk('bom'))], rng);
  return { players, deck, discard: [], turn: Math.max(0, ids.indexOf(lastWinner)), turns: 1, attacked: false, ask: null, place: null, pending: null, peek: null, log: null, winner: null };
}

const CARD_VN = { soi: 'See the Future', ne: 'Skip', don: 'Attack', xao: 'Shuffle', xin: 'Favor', chan: 'Nope', keo: 'Defuse', bom: 'Exploding Kitten',
  meo1: 'Tacocat', meo2: 'Cattermelon', meo3: 'Hairy Potato Cat', meo4: 'Rainbow-Ralphing Cat', meo5: 'Beard Cat' };
// Nhật ký nước đi (12 dòng gần nhất) cho ô 📜 trên bàn; id người chơi được giao diện thay bằng tên.
const addLog = (s, t) => { s.logs = [...(s.logs || []).slice(-11), t]; };

// Sang người kế; turns: số lượt người đó phải đi (bị Attack thì từ 2 trở lên).
function advance(s, turns = 1) {
  s.peek = null;
  s.turns = turns;
  s.attacked = turns > 1;
  const n = s.players.length;
  for (let k = 1; k <= n; k++) {
    const j = (s.turn + k) % n;
    if (s.players[j].alive) { s.turn = j; return; }
  }
}

// Xong 1 lượt: đang bị Attack thì còn phải đi tiếp phần còn lại.
function finish(s) {
  if ((s.turns || 1) > 1) { s.turns--; s.peek = null; } else advance(s);
}

const take = (hand, cardId, t) => {
  const i = hand.findIndex((c) => c.id === cardId && c.t === t);
  return i < 0 ? null : hand.splice(i, 1)[0];
};

function draw(state) {
  const s = structuredClone(state);
  const me = s.players[s.turn];
  s.peek = null;
  const card = s.deck.pop();
  if (!card) { advance(s); return s; } // shortcut: chồng hết bài (không xảy ra vì luôn còn Exploding Kitten), chỉ chuyển lượt
  if (card.t !== 'bom') { me.hand.push(card); s.log = null; addLog(s, `${me.id} bốc 1 lá`); finish(s); return s; }
  const keo = me.hand.findIndex((c) => c.t === 'keo');
  if (keo >= 0) {
    s.discard.push(...me.hand.splice(keo, 1));
    s.place = { id: me.id, card }; // tự chọn chỗ đặt lại, xong mới hết lượt
    s.log = { kind: 'go-bom', id: me.id };
    addLog(s, `${me.id} bốc trúng Exploding Kitten, dùng Defuse gỡ bom`);
  } else {
    me.alive = false;
    s.discard.push(card, ...me.hand.splice(0));
    s.log = { kind: 'no', id: me.id };
    addLog(s, `${me.id} bốc trúng Exploding Kitten: nổ, bị loại`);
    const alive = s.players.filter((p) => p.alive);
    if (alive.length === 1) { s.winner = alive[0].id; return s; }
    advance(s); // nổ thì mất luôn các lượt còn lại
  }
  return s;
}

export function apply(state, id, action, rng = Math.random, now = Date.now()) {
  // Cửa sổ Nope đã hết thì xử lý ngay, không phụ thuộc timer của host (máy host có thể đang bị trình duyệt hoãn timer).
  if (state.pending && now >= state.pending.until) state = onTimer(state, now);
  if (state.winner) return fail('Ván đã kết thúc.');
  const pi = state.players.findIndex((p) => p.id === id);
  if (pi < 0 || !state.players[pi].alive) return fail('Bạn không còn trong ván.');
  const type = action?.type;
  if (type === 'chan') {
    if (!state.pending) return fail('Không có lá nào để chặn.');
    const s = structuredClone(state);
    const card = take(s.players[pi].hand, action.card, 'chan');
    if (!card) return fail('Bạn không có lá Nope này.');
    s.discard.push(card);
    addLog(s, `${id} đánh Nope`);
    s.pending.chans++;
    s.pending.until = now + WINDOW;
    return { ok: true, state: s };
  }
  if (state.ask) { // có người vừa Favor: chờ người bị xin tự chọn lá để đưa
    if (state.ask.to !== id) return fail('Chờ người bị xin chọn lá để đưa.');
    if (type !== 'give' || !state.players[pi].hand.some((c) => c.id === action.card)) return fail('Chọn 1 lá trên tay để đưa.');
    return { ok: true, state: give(state, action.card) };
  }
  if (state.turn !== pi) return fail('Chưa tới lượt bạn.');
  if (state.place) {
    if (type !== 'place' || !Number.isInteger(action.pos) || action.pos < 0 || action.pos > state.deck.length) return fail('Chọn chỗ đặt lại Exploding Kitten.');
    return { ok: true, state: place(state, action.pos) };
  }
  if (state.pending) return fail('Chờ hết 3 giây xem có ai Nope không.');
  if (type === 'draw') return { ok: true, state: draw(state) };
  if (type !== 'play' && type !== 'combo') return fail('Thao tác không hợp lệ.');
  const s = structuredClone(state);
  const hand = s.players[pi].hand;
  // combo: 2 lá giống nhau (lấy ngẫu nhiên 1 lá) hoặc 3 lá giống nhau (gọi tên lá muốn lấy); lá nào cũng ghép được, bỏ qua tác dụng riêng.
  const ids = type === 'combo' ? [...new Set(Array.isArray(action.cards) ? action.cards : [])] : [action.card];
  const cards = ids.map((x) => hand.find((c) => c.id === x));
  if (cards.some((c) => !c)) return fail('Bạn không có lá này.');
  const t = cards[0]?.t;
  if (type === 'combo') {
    if (![2, 3].includes(cards.length) || cards.some((c) => c.t !== t)) return fail('Cần 2 hoặc 3 lá giống nhau.');
    if (cards.length === 3 && (!Object.hasOwn(CARD_VN, action.want) || action.want === 'bom')) return fail('Chọn tên lá muốn lấy.');
  } else if (!PLAYABLE.includes(t)) return fail('Lá này không đánh lẻ được.');
  const target = type === 'combo' || t === 'xin' ? s.players.find((p) => p.id === action.target) : null;
  if ((type === 'combo' || t === 'xin') && (!target || !target.alive || target.id === id || !target.hand.length)) return fail('Chọn 1 người còn bài trên tay.');
  cards.forEach((c) => s.discard.push(take(hand, c.id, t)));
  const want = cards.length === 3 ? action.want : null;
  addLog(s, `${id} đánh ${cards.length > 1 ? `${cards.length} lá ` : ''}${CARD_VN[t]}${target ? ` vào ${target.id}` : ''}${want ? `, đòi ${CARD_VN[want]}` : ''}`);
  s.pending = { card: cards[0], n: cards.length, want, by: id, target: target?.id ?? null, chans: 0, until: now + WINDOW };
  return { ok: true, state: s };
}

// Đặt Exploding Kitten vừa gỡ lại vào chồng, cách lá trên cùng pos lá (0 = trên cùng). Nhật ký không ghi vị trí.
function place(state, pos) {
  const s = structuredClone(state);
  s.deck.splice(s.deck.length - pos, 0, s.place.card);
  addLog(s, `${s.place.id} đặt lại Exploding Kitten vào chồng`);
  s.place = null;
  finish(s);
  return s;
}

// Người bị Favor đưa 1 lá cho người xin.
function give(state, cardId) {
  const s = structuredClone(state);
  const P = (id) => s.players.find((p) => p.id === id);
  const { from, to } = s.ask;
  const hand = P(to).hand;
  P(from).hand.push(hand.splice(hand.findIndex((c) => c.id === cardId), 1)[0]);
  s.ask = null;
  addLog(s, `${to} đưa ${from} 1 lá`);
  return s;
}

export const nextTimer = (s) => s.pending?.until ?? null;

export function onTimer(state, now, rng = Math.random) {
  if (!state.pending || now < state.pending.until) return state;
  const s = structuredClone(state);
  const { card, n = 1, want, by, target, chans } = s.pending;
  s.pending = null;
  if (chans % 2) { addLog(s, `Lá ${CARD_VN[card.t]} của ${by} bị Nope`); return s; } // bị Nope
  const me = s.players.find((p) => p.id === by), from = s.players.find((p) => p.id === target); // from có thể vừa hết bài vì đánh Nope trong 3 giây
  if (n > 1) {
    const k = n === 3 ? from.hand.findIndex((c) => c.t === want) : from.hand.length ? Math.floor(rng() * from.hand.length) : -1;
    if (k >= 0) me.hand.push(from.hand.splice(k, 1)[0]);
    addLog(s, k >= 0 ? `${by} lấy ${n === 3 ? CARD_VN[want] : '1 lá'} của ${target}` : `${target} không có lá để lấy`);
    return s;
  }
  if (card.t === 'soi') s.peek = { id: by, cards: s.deck.slice(-3).reverse() };
  if (card.t === 'ne') finish(s);
  if (card.t === 'don') advance(s, 2 + (s.attacked ? s.turns : 0)); // đang bị Attack mà Attack tiếp thì cộng các lượt chưa đi
  if (card.t === 'xao') { shuffle(s.deck, rng); s.peek = null; }
  if (card.t === 'xin' && from.hand.length) s.ask = { from: by, to: target };
  return s;
}

export function forceSkip(state, rng = Math.random) {
  if (state.winner || state.pending) return state; // đang chờ 3 giây: để timer xử lý, tránh bắt người kế bốc oan
  if (state.ask) { const { hand } = state.players.find((p) => p.id === state.ask.to); return give(state, hand[Math.floor(rng() * hand.length)].id); }
  if (state.place) return place(state, Math.floor(rng() * (state.deck.length + 1)));
  const s = draw(state);
  return s.place ? forceSkip(s, rng) : s;
}

export function viewFor(s, id) {
  const me = s.players.find((p) => p.id === id);
  if (!me) return null;
  return {
    me: { id, hand: me.hand, alive: me.alive },
    players: s.players.map((p) => ({ id: p.id, count: p.hand.length, alive: p.alive })),
    turn: s.ask ? s.ask.to : s.players[s.turn].id, // đang Favor: chờ người bị xin (để rung máy, bot và nút bỏ lượt hộ đúng người)
    turns: s.turns || 1, ask: s.ask || null, place: s.place?.id ?? null, deckCount: s.deck.length,
    pending: s.pending && { card: { t: s.pending.card.t }, by: s.pending.by, n: s.pending.n || 1, want: s.pending.want ?? null, target: s.pending.target ?? null, chans: s.pending.chans },
    peek: s.peek?.id === id ? s.peek.cards.map((c) => ({ t: c.t })) : null,
    log: s.log, logs: s.logs || [], winner: s.winner,
    left: s.winner ? s.players.map((p) => ({ id: p.id, hand: p.hand })) : null, // hết ván: lộ bài còn lại của mọi người
    busyUntil: s.pending?.until, // bot (shared/table.js) chờ hết cửa sổ Nope rồi mới đi tiếp
  };
}
