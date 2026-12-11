import { test } from 'node:test';
import assert from 'node:assert/strict';
import { card, score, scoreText, newGame, applyAction, forceSkip, onTimer, viewFor, FLIP_MS } from '../bacay/engine.js';
import { botAction } from '../bacay/bot.js';

const c = (s) => s.split(' ').map((t) => card(t.slice(0, -1), t.slice(-1)));
// Bộ bài xếp sẵn: mỗi người 3 lá liền nhau theo thứ tự ghế.
const deal = (...hands) => newGame(hands.map((_, i) => 'ABCD'[i]), { deck: hands.flatMap(c), now: 0 });
const openAll = (s) => s.players.reduce((st, p) => applyAction(st, p.id, { type: 'flipAll' }).state, s);

test('tính nút: 10/J/Q/K = 0, A = 1, lấy hàng đơn vị; ba tây ăn mọi nút', () => {
  assert.equal(score(c('7♠ 8♣ K♦')), 5);
  assert.equal(score(c('A♠ 9♣ 10♦')), 0);
  assert.equal(scoreText(c('A♠ 9♣ 10♦')), 'bù');
  assert.equal(score(c('2♠ 3♣ 4♦')), 9);
  assert.equal(score(c('J♠ Q♣ K♦')), 10);
  assert.equal(scoreText(c('J♠ J♣ K♦')), 'ba tây');
  assert.equal(score(c('J♠ Q♣ 10♦')), 0); // 10 không phải tây
});

test('so với cái: hơn +1, kém −1, bằng hoà; cái nhận phần ngược lại', () => {
  // A là cái 5 nút; B 9 nút thắng, C 2 nút thua, D 5 nút hoà
  const s = openAll(deal('7♠ 8♣ K♦', '2♠ 3♣ 4♦', 'A♠ A♣ K♥', '2♥ 3♥ 10♣'));
  assert.ok(s.winner);
  assert.deepEqual(s.points, { A: 0, B: 1, C: -1, D: 0 });
  assert.equal(Object.values(s.points).reduce((a, n) => a + n, 0), 0);
});

test('ba tây thắng 9 nút của cái', () => {
  const s = openAll(deal('2♠ 3♣ 4♦', 'J♠ Q♣ K♦'));
  assert.deepEqual(s.points, { A: -1, B: 1 });
  assert.equal(s.winner, 'B');
});

test('lật từng lá; chưa lật thì mình không thấy lá, người khác chỉ thấy số lá đã lật', () => {
  let s = deal('7♠ 8♣ K♦', '2♠ 3♣ 4♦');
  s = applyAction(s, 'B', { type: 'flip', i: 1 }).state;
  const vb = viewFor(s, 'B'), va = viewFor(s, 'A');
  assert.deepEqual(vb.me.cards, [null, c('3♣')[0], null]);
  assert.equal(vb.me.score, null);
  assert.equal(va.flipped.B, 1);
  assert.equal(JSON.stringify(va).includes('"hand"'), false); // chưa hết ván: không gửi bài người khác
  assert.equal(va.left, null);
  assert.deepEqual(va.waitingOn, ['A', 'B']);
  assert.equal(applyAction(s, 'B', { type: 'flip', i: 5 }).ok, false);
});

test('hết giờ hoặc offline: máy lật hộ rồi tính điểm', () => {
  const s = deal('7♠ 8♣ K♦', '2♠ 3♣ 4♦');
  assert.equal(onTimer(s, FLIP_MS - 1), s);
  assert.ok(onTimer(s, FLIP_MS).winner);
  const half = forceSkip(s, ['B']);
  assert.equal(half.winner, null);
  assert.deepEqual(viewFor(half, 'A').waitingOn, ['A']);
});

test('cái xoay vòng theo ván', () => {
  const s = newGame(['A', 'B', 'C'], { dealer: 4 });
  assert.equal(viewFor(s, 'A').dealer, 'B');
});

test('300 ván toàn bot: ván luôn kết thúc, tổng điểm bằng 0', () => {
  let seed = 3;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 300; k++) {
    const ids = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].slice(0, 2 + (k % 7));
    let s = newGame(ids, { rng, dealer: k });
    for (let step = 0; !s.winner && step < 50; step++) {
      const id = viewFor(s, ids[0]).waitingOn[0];
      const r = applyAction(s, id, botAction(viewFor(s, id)));
      assert.ok(r.ok);
      s = r.state;
    }
    assert.ok(s.winner);
    assert.equal(Object.values(s.points).reduce((a, n) => a + n, 0), 0);
  }
});
