import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, apply, nextTimer, onTimer, viewFor, forceSkip, WINDOW } from '../bomxit/engine.js';

let n = 500;
const K = (t) => ({ t, id: n++ });
// deck: phần tử cuối là lá trên cùng.
function mk(hands, deck, extra = {}) {
  return {
    players: hands.map((h, i) => ({ id: 'ABCD'[i], hand: h, alive: true })),
    deck, discard: [], turn: 0, pending: null, peek: null, log: null, winner: null, ...extra,
  };
}
const T0 = 1_000_000;
const act = (s, id, a, now = T0) => apply(s, id, a, Math.random, now);

test('chia bài theo luật gốc: 56 lá, mỗi người 1 Defuse + 7 lá; chồng có n-1 Exploding Kitten, thêm 2 Defuse (5 người: 1)', () => {
  for (const n of [2, 3, 4, 5]) {
    const s = start([...'ABCDE'].slice(0, n), {});
    s.players.forEach((p) => assert.equal(p.hand.length, 8));
    const all = [...s.deck, ...s.players.flatMap((p) => p.hand)], count = (t, a = all) => a.filter((c) => c.t === t).length;
    assert.equal(count('bom', s.deck), n - 1);
    assert.equal(count('keo'), n + (n === 5 ? 1 : 2));
    assert.deepEqual(['soi', 'chan', 'ne', 'don', 'xao', 'xin', 'meo1', 'meo5'].map((t) => count(t)), [5, 5, 4, 4, 4, 4, 4, 4]);
    assert.equal(all.length, 46 + count('keo') + n - 1);
  }
});

test('Soi: hết 3 giây thì chỉ người soi thấy 3 lá trên cùng', () => {
  const soi = K('soi');
  const deck = [K('ne'), K('bom'), K('chan'), K('soi')];
  let s = act(mk([[soi], [K('chan')]], deck), 'A', { type: 'play', card: soi.id }).state;
  assert.equal(nextTimer(s), T0 + WINDOW);
  assert.equal(act(s, 'A', { type: 'draw' }).ok, false, 'đang chờ 3 giây thì không bốc được');
  assert.equal(onTimer(s, T0 + 100).pending !== null, true, 'chưa tới giờ');
  s = onTimer(s, T0 + WINDOW);
  assert.deepEqual(viewFor(s, 'A').peek.map((c) => c.t), ['soi', 'chan', 'bom']);
  assert.equal(viewFor(s, 'B').peek, null);
  assert.equal(JSON.stringify(viewFor(s, 'B')).includes('"deck"'), false);
});

test('Né: hết giờ thì chuyển lượt, không bốc', () => {
  const ne = K('ne');
  let s = act(mk([[ne], [K('chan')]], [K('bom')]), 'A', { type: 'play', card: ne.id }).state;
  s = onTimer(s, T0 + WINDOW);
  assert.equal(s.turn, 1);
  assert.equal(s.deck.length, 1);
  assert.equal(s.players[0].hand.length, 0);
});

test('Chặn chồng Chặn: số lẻ thì huỷ, số chẵn thì vẫn tác dụng; cửa sổ tính lại', () => {
  const ne = K('ne'), c1 = K('chan'), c2 = K('chan');
  let s = act(mk([[ne, c2], [c1]], [K('soi')]), 'A', { type: 'play', card: ne.id }).state;
  s = act(s, 'B', { type: 'chan', card: c1.id }, T0 + 2000).state;
  assert.equal(nextTimer(s), T0 + 2000 + WINDOW);
  const blocked = onTimer(s, T0 + 2000 + WINDOW);
  assert.equal(blocked.turn, 0, 'Né bị huỷ → vẫn lượt A');
  s = act(s, 'A', { type: 'chan', card: c2.id }, T0 + 2500).state;
  const back = onTimer(s, T0 + 2500 + WINDOW);
  assert.equal(back.turn, 1, 'Chặn lại Chặn → Né có tác dụng');
  assert.equal(act(mk([[K('soi')], [c1]], []), 'B', { type: 'chan', card: c1.id }).ok, false, 'không có gì để chặn');
});

test('bốc Bom có Kéo: mất Kéo, Bom quay lại chồng; không Kéo: nổ', () => {
  const keo = K('keo');
  const got = act(mk([[keo], [K('soi')]], [K('soi'), K('ne'), K('bom')]), 'A', { type: 'draw' }).state;
  assert.equal(viewFor(got, 'B').place, 'A');
  assert.equal(act(got, 'A', { type: 'draw' }).ok, false, 'phải đặt lại bom trước');
  for (const pos of [-1, 3, 1.5, 'x', undefined]) assert.equal(act(got, 'A', { type: 'place', pos }).ok, false);
  assert.equal(act(got, 'B', { type: 'place', pos: 0 }).ok, false);
  assert.equal(act(got, 'A', { type: 'place', pos: 0 }).state.deck.at(-1).t, 'bom', '0 = trên cùng');
  assert.equal(act(got, 'A', { type: 'place', pos: 2 }).state.deck[0].t, 'bom', 'dưới cùng');
  assert.equal(forceSkip(got).place, null, 'offline thì đặt ngẫu nhiên');
  const s = act(got, 'A', { type: 'place', pos: 1 }).state;
  assert.equal(s.players[0].alive, true);
  assert.equal(s.players[0].hand.length, 0);
  assert.equal(s.deck.length, 3);
  assert.equal(s.deck.filter((c) => c.t === 'bom').length, 1);
  assert.equal(s.turn, 1);
  assert.deepEqual(s.log, { kind: 'go-bom', id: 'A' });
  const boom = act(mk([[K('soi')], [K('soi')], [K('ne')]], [K('bom')]), 'A', { type: 'draw' }).state;
  assert.equal(boom.players[0].alive, false);
  assert.equal(boom.players[0].hand.length, 0);
  assert.equal(boom.winner, null);
  assert.equal(boom.turn, 1);
});

test('bỏ qua người đã bị loại; còn 1 người thì thắng', () => {
  const s = mk([[], [], []], [K('soi'), K('soi')], {});
  s.players[1].alive = false;
  const d = act(s, 'A', { type: 'draw' }).state;
  assert.equal(d.players[d.turn].id, 'C');
  const last = act(mk([[], [K('soi')]], [K('bom')]), 'A', { type: 'draw' }).state;
  assert.equal(last.winner, 'B');
});

test('forceSkip = bốc 1 lá; đầu vào rác bị từ chối', () => {
  const s = mk([[K('soi')], [K('chan')]], [K('ne')]);
  const f = forceSkip(s);
  assert.equal(f.players[0].hand.length, 2);
  assert.equal(f.turn, 1);
  for (const a of [null, { type: 'play' }, { type: 'play', card: 'x' }, { type: 'zz' }, { type: 'chan', card: 1 }]) {
    assert.equal(act(s, 'A', a).ok, false, JSON.stringify(a));
  }
  assert.equal(act(s, 'B', { type: 'draw' }).ok, false, 'chưa tới lượt');
  assert.equal(viewFor(s, 'Z'), null);
});

test('C2: forceSkip khi đang có lá chờ thì không làm gì', () => {
  const ne = K('ne');
  const s = act(mk([[ne], [K('soi')]], [K('bom')]), 'A', { type: 'play', card: ne.id }).state;
  assert.equal(forceSkip(s), s);
});

test('I2: hết cửa sổ thì engine tự xử lý, không cần đợi timer', () => {
  const ne = K('ne'), c1 = K('chan');
  const s = act(mk([[ne, K('soi')], [c1]], [K('soi'), K('soi')]), 'A', { type: 'play', card: ne.id }).state;
  const late = act(s, 'B', { type: 'chan', card: c1.id }, T0 + WINDOW + 50_000);
  assert.equal(late.ok, false, 'Chặn trễ bị từ chối');
  const soi = K('soi');
  const p = act(mk([[soi], [K('chan')]], [K('ne'), K('ne')]), 'A', { type: 'play', card: soi.id }).state;
  const d = act(p, 'A', { type: 'draw' }, T0 + WINDOW + 1);
  assert.equal(d.ok, true, 'bốc được ngay khi hết 3 giây dù timer chưa chạy');
});

const later = (s, rng = Math.random) => onTimer(s, s.pending.until, rng);
const play = (s, id, card, target) => later(act(s, id, { type: 'play', card: card.id, target }).state, () => 0);

test('Dồn: không bốc, người kế đi 2 lượt; Né chỉ bớt 1 lượt; Dồn tiếp thì cộng lượt chưa đi', () => {
  const don = K('don'), don2 = K('don'), ne = K('ne');
  const deck = () => Array.from({ length: 6 }, () => K('soi'));
  let s = play(mk([[don], [don2, ne], [K('soi')]], deck()), 'A', don);
  assert.deepEqual([s.turn, viewFor(s, 'B').turns, s.deck.length], [1, 2, 6]);
  const twice = act(act(s, 'B', { type: 'draw' }).state, 'B', { type: 'draw' }).state;
  assert.deepEqual([twice.turn, twice.turns], [2, 1], 'bốc đủ 2 lần mới qua lượt, người sau đi bình thường');
  const dodged = play(s, 'B', ne);
  assert.deepEqual([dodged.turn, dodged.turns], [1, 1]);
  assert.equal(viewFor(play(s, 'B', don2), 'C').turns, 4);
  assert.equal(viewFor(play(dodged, 'B', don2), 'C').turns, 3);
});

test('bị Dồn mà nổ thì người kế chỉ đi 1 lượt', () => {
  const don = K('don');
  const s = play(mk([[don], [], [K('soi')]], [K('soi'), K('bom')]), 'A', don);
  const boom = act(s, 'B', { type: 'draw' }).state;
  assert.deepEqual([boom.players[1].alive, boom.turn, boom.turns], [false, 2, 1]);
});

test('Xin: người bị xin tự chọn lá, trong lúc đó không ai đi tiếp; offline thì đưa ngẫu nhiên', () => {
  const xin = K('xin'), a = K('soi'), b = K('ne');
  const base = mk([[xin], [a, b], []], [K('soi'), K('soi')]);
  assert.equal(act(base, 'A', { type: 'play', card: xin.id, target: 'C' }).ok, false, 'C hết bài');
  assert.equal(act(base, 'A', { type: 'play', card: xin.id, target: 'A' }).ok, false);
  const s = play(base, 'A', xin, 'B');
  assert.equal(viewFor(s, 'A').turn, 'B');
  assert.equal(act(s, 'A', { type: 'draw' }).ok, false);
  assert.equal(act(s, 'B', { type: 'give', card: 'x' }).ok, false);
  const g = act(s, 'B', { type: 'give', card: b.id }).state;
  assert.deepEqual(g.players.map((p) => p.hand.map((c) => c.t)), [['ne'], ['soi'], []]);
  assert.equal(viewFor(g, 'A').turn, 'A', 'xin xong vẫn là lượt người xin');
  assert.equal(forceSkip(s).players[0].hand.length, 1);
});

test('combo 2 lá giống nhau (lá nào cũng được): lấy ngẫu nhiên 1 lá; bị Nope thì mất bài mà không được gì', () => {
  const combo = (s, cards, target, want) => act(s, 'A', { type: 'combo', cards: cards.map((c) => c.id), target, want });
  const m1 = K('meo1'), m2 = K('meo1'), x = K('meo2'), n1 = K('ne'), n2 = K('ne'), chan = K('chan');
  const base = mk([[m1, m2, x, n1, n2], [K('keo'), chan], []], [K('soi')]);
  assert.equal(act(base, 'A', { type: 'play', card: m1.id, target: 'B' }).ok, false, 'lá mèo không đánh lẻ');
  assert.equal(combo(base, [m1, x], 'B').ok, false);
  assert.equal(combo(base, [m1, m1], 'B').ok, false);
  assert.equal(combo(base, [m1, m2], 'C').ok, false, 'C hết bài');
  assert.equal(combo(base, [m1, m2], 'A').ok, false);
  for (const pair of [[m1, m2], [n1, n2]]) {
    const s = later(combo(base, pair, 'B').state, () => 0);
    assert.deepEqual([s.players[0].hand.at(-1).t, s.players[1].hand.length, s.turn], ['keo', 1, 0]);
  }
  const blocked = later(act(combo(base, [m1, m2], 'B').state, 'B', { type: 'chan', card: chan.id }).state);
  assert.deepEqual(blocked.players.map((p) => p.hand.length), [3, 1, 0]);
});

test('combo 3 lá giống nhau: gọi tên lá, có thì phải đưa, không có thì thôi', () => {
  const trio = [K('meo3'), K('meo3'), K('meo3')];
  const base = mk([[...trio], [K('soi'), K('keo')]], [K('soi')]);
  const go = (want) => act(base, 'A', { type: 'combo', cards: trio.map((c) => c.id), target: 'B', want });
  for (const bad of [undefined, 'bom', 'toString']) assert.equal(go(bad).ok, false);
  assert.deepEqual(later(go('keo').state).players.map((p) => p.hand.map((c) => c.t)), [['keo'], ['soi']]);
  assert.deepEqual(later(go('ne').state).players.map((p) => p.hand.length), [0, 2]);
});

test('Xáo: trộn lại chồng bài và xoá kết quả Soi', () => {
  const xao = K('xao'), deck = [K('soi'), K('ne'), K('bom')];
  const s = play(mk([[xao], [K('soi')]], deck, { peek: { id: 'A', cards: deck } }), 'A', xao);
  assert.equal(s.peek, null);
  assert.deepEqual(s.deck.map((c) => c.id).sort(), deck.map((c) => c.id).sort());
  assert.notDeepEqual(s.deck.map((c) => c.id), deck.map((c) => c.id));
});
