import { test } from 'node:test';
import assert from 'node:assert/strict';
import { card, newGame, applyAction, forceSkip, viewFor, instantWin } from '../tienlen/engine.js';

const c = (s) => s.split(' ').map((t) => card(t.slice(0, -1), t.slice(-1)));

// Dựng state bằng tay: hands là mảng chuỗi bài theo thứ tự ghế.
function mk(hands, extra = {}) {
  return {
    players: hands.map((h, i) => ({ id: 'ABCD'[i], hand: c(h) })),
    turn: 0, trick: null, passed: [], played: [], mustInclude: null,
    winner: null, endReason: null, notes: [], ...extra,
  };
}
const act = (s, id, a) => applyAction(s, id, a);
const play = (s, id, cards) => act(s, id, { type: 'play', cards: c(cards) });

test('ván đầu: người có 3♠ đi trước và phải đánh 3♠', () => {
  let seed = 1;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const s = newGame(['A', 'B', 'C', 'D'], { rng });
  const holder = s.players.findIndex((p) => p.hand.includes(0));
  assert.equal(s.turn, holder);
  assert.equal(s.mustInclude, 0);
  const other = s.players[holder].hand.find((x) => x !== 0);
  assert.equal(act(s, s.players[holder].id, { type: 'play', cards: [other] }).ok, false);
  assert.equal(act(s, s.players[holder].id, { type: 'play', cards: [0] }).ok, true);
});

test('2 người không ai có 3♠: lá nhỏ nhất đi trước', () => {
  let seed = 7, s;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  do s = newGame(['A', 'B'], { rng }); while (s.winner); // bỏ qua ván tới trắng
  const all = s.players.flatMap((p) => p.hand);
  assert.equal(all.length, 26);
  const min = Math.min(...all);
  assert.equal(s.mustInclude, min);
  assert.ok(s.players[s.turn].hand.includes(min));
});

test('có leader: leader đi trước, không bắt buộc lá', () => {
  const s = newGame(['A', 'B', 'C'], { leader: 'C' });
  assert.equal(s.players[s.turn].id, 'C');
  assert.equal(s.mustInclude, null);
});

test('bỏ lượt khi mở vòng tự do bị từ chối', () => {
  const s = mk(['3♠ 9♠', '4♠ 9♣']);
  assert.equal(act(s, 'A', { type: 'pass' }).ok, false);
});

test('đã bỏ lượt thì bị bỏ qua, mọi người bỏ thì người đánh cuối mở vòng mới', () => {
  let s = mk(['3♠ 9♠', '4♠ 9♣', '5♠ 9♦']);
  s = play(s, 'A', '3♠').state;
  s = act(s, 'B', { type: 'pass' }).state;
  s = play(s, 'C', '5♠').state;
  assert.equal(s.players[s.turn].id, 'A'); // B đã bỏ → A
  s = act(s, 'A', { type: 'pass' }).state;
  assert.equal(s.trick, null);
  assert.deepEqual(s.passed, []);
  assert.equal(s.players[s.turn].id, 'C');
});

test('sai lượt, lá không có, lá trùng đều bị từ chối và không đổi state', () => {
  const s = mk(['3♠ 5♠ 9♠', '4♠ 9♣']);
  const snap = JSON.stringify(s);
  assert.equal(play(s, 'B', '4♠').ok, false);
  assert.equal(play(s, 'A', '4♠').ok, false);
  assert.equal(act(s, 'A', { type: 'play', cards: [8, 8] }).ok, false);
  assert.equal(typeof play(s, 'B', '4♠').error, 'string');
  assert.equal(JSON.stringify(s), snap);
});

test('đánh 2 lần cùng nước: lần 2 bị từ chối', () => {
  const s = mk(['3♠ 9♠', '4♠ 9♣']);
  const r1 = play(s, 'A', '3♠');
  assert.equal(r1.ok, true);
  assert.equal(play(r1.state, 'A', '3♠').ok, false);
});

test('hết bài thì thắng, cóng −6, sau đó khoá', () => {
  let s = mk(['3♠', '4♠ 2♥', '5♠ 6♠']);
  s = play(s, 'A', '3♠').state;
  assert.equal(s.winner, 'A');
  assert.equal(s.endReason, 'het-bai');
  assert.deepEqual(s.points, { A: 4, B: -6, C: -6 });
  assert.match(s.notes.find((n) => n.id === 'B').text, /cóng/);
  assert.equal(play(s, 'B', '4♠').ok, false);
});

test('điểm: xếp hạng theo số lá còn, bằng lá thì gần người Nhất xếp trên; thối heo đen −1, đỏ −2, 3♠ −1', () => {
  // D đánh hết bài. A còn 2 lá (có 2♥), B còn 2 lá (3♠ 2♠), C còn 3 lá; ai cũng đã đánh.
  let s = mk(['5♦ 2♥', '3♠ 2♠', '7♠ 8♣ 9♦', 'K♠'], { turn: 3, played: ['A', 'B', 'C'] });
  s = play(s, 'D', 'K♠').state;
  // chiều đánh sau D: A (gần nhất) rồi B → A Nhì, B Ba, C Bét
  assert.deepEqual(s.points, { D: 4, A: 3 - 2, B: 2 - 1 - 1, C: 1 });
  assert.match(s.notes.find((n) => n.id === 'A').text, /Nhì \+3, thối heo đỏ ×1 −2 → 1 điểm/);
  assert.equal(viewFor(s, 'A').points.B, 0);
});

test('điểm: tới trắng +8, người khác 0', () => {
  const g = newGame(['A', 'B'], { deck: [48, 49, 50, 51, ...Array.from({ length: 48 }, (_, i) => i)] }); // A có tứ quý heo
  assert.equal(g.endReason, 'tu-quy-2');
  assert.deepEqual(g.points, { A: 8, B: 0 });
});

test('instantWin nhận đủ 4 loại', () => {
  assert.equal(instantWin(c('3♠ 4♥ 5♠ 6♠ 7♦ 8♠ 9♠ 10♠ J♣ Q♠ K♠ A♠ 2♠')), 'sanh-rong');
  assert.equal(instantWin(c('2♠ 2♣ 2♦ 2♥ 3♠ 5♠ 7♠ 9♠ J♠ K♠ 4♣ 6♣ 8♣')), 'tu-quy-2');
  assert.equal(instantWin(c('3♠ 3♣ 5♠ 5♣ 7♠ 7♣ 9♠ 9♣ J♠ J♣ K♠ K♣ A♥')), '6-doi');
  assert.equal(instantWin(c('4♠ 4♣ 4♦ 4♥ 7♠ 7♣ 9♠ 9♣ J♠ J♣ K♠ K♣ A♥')), '6-doi');
  assert.equal(instantWin(c('3♠ 3♣ 4♠ 4♣ 5♠ 5♣ 6♠ 6♣ 7♠ 7♣ 9♥ J♥ K♦')), '5-doi-thong');
  assert.equal(instantWin(c('3♠ 3♣ 4♠ 4♣ 5♠ 9♣ 6♠ 6♣ 7♠ 7♣ 9♥ J♥ K♦')), null);
});

test('nhiều người tới trắng: index nhỏ nhất thắng', () => {
  const s = newGame(['A', 'B'], { deck: [
    ...c('3♠ 3♣ 5♠ 5♣ 7♠ 7♣ 9♠ 9♣ J♠ J♣ K♠ K♣ A♥'),
    ...c('4♠ 4♣ 6♠ 6♣ 8♠ 8♣ 10♠ 10♣ Q♠ Q♣ A♠ A♣ 2♥'),
  ] });
  assert.equal(s.winner, 'A');
  assert.equal(s.endReason, '6-doi');
});

test('forceSkip: có trick = bỏ lượt, không trick = chuyển quyền mở vòng', () => {
  let s = mk(['3♠ 9♠', '4♠ 9♣', '5♠ 9♦']);
  s = forceSkip(s);
  assert.equal(s.players[s.turn].id, 'B');
  assert.equal(s.trick, null);
  s = play(s, 'B', '4♠').state;
  s = forceSkip(s);
  assert.deepEqual(s.passed, ['C']);
  assert.equal(s.players[s.turn].id, 'A');
});

test('viewFor không lộ bài người khác', () => {
  const s = mk(['3♠ 9♠', '4♠ 9♣']);
  const v = viewFor(s, 'B');
  assert.deepEqual(v.me.hand, c('4♠ 9♣'));
  assert.deepEqual(v.others, [{ id: 'A', count: 2 }]);
  assert.equal(v.turn, 'A');
  const json = JSON.stringify(v);
  assert.equal((json.match(/"hand"/g) || []).length, 1);
  assert.equal(viewFor(s, 'Z'), null);
});

test('chặt heo: người bị chặt trả người chặt (đen 2, đỏ 4 mỗi lá); chặt chồng chỉ tính lần sau cùng', () => {
  // A đánh 2♥, B chặt bằng 3 đôi thông → A −4, B +4
  let s = mk(['2♥ 9♠', '4♠ 4♣ 5♠ 5♣ 6♠ 6♣ 9♣', 'J♠ J♣ J♦ J♥ 9♦', 'K♠'], { played: ['A', 'B', 'C', 'D'] });
  s = play(s, 'A', '2♥').state;
  s = play(s, 'B', '4♠ 4♣ 5♠ 5♣ 6♠ 6♣').state;
  assert.deepEqual(s.chops, [{ by: 'B', from: 'A', value: 4 }]);
  // C chặt chồng bằng tứ quý → A thoát, B trả giá 3 đôi thông (4) cho C
  s = play(s, 'C', 'J♠ J♣ J♦ J♥').state;
  assert.deepEqual(s.chops, [{ by: 'C', from: 'B', value: 4 }]);
  // D bỏ, A bỏ, B bỏ → vòng mới C đi, C đánh 9♦ hết bài
  s = act(s, 'D', { type: 'pass' }).state;
  s = act(s, 'A', { type: 'pass' }).state;
  s = act(s, 'B', { type: 'pass' }).state;
  s = play(s, 'C', '9♦').state;
  assert.equal(s.winner, 'C');
  assert.equal(s.points.C, 4 + 4); // Nhất + chặt
  assert.equal(s.points.A, 2); // A thoát tiền heo; D, A, B đều còn 1 lá, xếp theo chiều đánh sau C: D Nhì, A Ba, B Bét
  assert.equal(s.points.B, 1 - 4);
  assert.match(s.notes.find((n) => n.id === 'C').text, /chặt \+4/);
});

test('đôi heo bị chặt: cộng giá cả 2 lá; đánh tứ quý / đôi thông lúc đi trước không phải chặt', () => {
  let s = mk(['2♠ 2♦ 9♠', '7♠ 7♣ 7♦ 7♥ 9♣'], { played: ['A', 'B'] });
  s = play(s, 'A', '2♠ 2♦').state;
  s = play(s, 'B', '7♠ 7♣ 7♦ 7♥').state;
  assert.deepEqual(s.chops, [{ by: 'B', from: 'A', value: 6 }]);
  let t = mk(['7♠ 7♣ 7♦ 7♥ 9♣', '8♠ 8♣ 8♦ 8♥'], { played: ['A', 'B'] });
  t = play(t, 'A', '7♠ 7♣ 7♦ 7♥').state;
  t = play(t, 'B', '8♠ 8♣ 8♦ 8♥').state;
  assert.deepEqual(t.chops, []);
});
