import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handOrder, moveTo } from '../shared/handsort.js';

test('xếp bài: giữ thứ tự đã kéo, bỏ lá đã đánh, lá mới về nằm cuối', () => {
  assert.deepEqual(handOrder([1, 2, 3, 4]), [1, 2, 3, 4]);
  // kéo lá 1 tới sau lá 3 (tâm các lá: 10, 20, 30, 40; thả ở x = 35)
  const moved = moveTo([1, 2, 3, 4], 1, [10, 20, 30, 40], 35);
  assert.deepEqual(moved, [2, 3, 1, 4]);
  assert.deepEqual(moveTo([1, 2, 3, 4], 4, [10, 20, 30, 40], 0), [4, 1, 2, 3]);
  assert.deepEqual(moveTo([1, 2, 3, 4], 2, [10, 20, 30, 40], 99), [1, 3, 4, 2]);
});

test('handOrder: ván mới thì thứ tự cũ không còn lá nào, dùng thứ tự engine', () => {
  handOrder([5, 6, 7]);
  assert.deepEqual(handOrder([7, 9, 5, 8]), [5, 7, 9, 8]);
  assert.deepEqual(handOrder([20, 21]), [20, 21]);
});

test('handOrder: sang ván mới thì bỏ thứ tự ván trước, dù bài mới có lá trùng', () => {
  handOrder([5, 6, 7], true);
  assert.deepEqual(handOrder([7, 6, 9], false), [6, 7, 9], 'cùng ván: giữ thứ tự');
  assert.deepEqual(handOrder([2, 6, 8, 9], true), [2, 6, 8, 9], 'ván mới: đúng thứ tự engine phát');
  assert.deepEqual(handOrder([6, 9, 2, 8], false), [2, 6, 8, 9], 'vẽ lại trong ván đó: giữ nguyên');
});

import { sortHand, comboGroups } from '../shared/handsort.js';
import * as B from '../tienlenbac/engine.js';
import * as N from '../tienlen/engine.js';
import * as P from '../phom/engine.js';

const cB = (s) => s.split(' ').map((t) => B.card(t.slice(0, -1), t.slice(-1)));
const lb = (xs) => xs.map(B.label).join(' ');

test('nút xếp: theo số, theo chất (chủ xếp cuối)', () => {
  const h = cB('K♥ 3♦ 9♠ 3♠ 2♣');
  assert.equal(lb(sortHand(h, 'so')), '3♠ 3♦ 9♠ K♥ 2♣');
  assert.equal(lb(sortHand(h, 'chat')), '3♠ 9♠ 2♣ 3♦ K♥');
  assert.equal(lb(sortHand(h, 'chat', { trump: 0 })), '2♣ 3♦ K♥ 3♠ 9♠'); // ♠ là chủ → cuối
});

test('xếp theo bộ: đôi / sám trước, rồi sảnh, lá rác cuối', () => {
  // miền Nam: sảnh trộn chất được
  assert.equal(lb(sortHand(cB('9♥ 4♣ 3♠ 5♦ K♠ K♥ J♣'), 'bo', { classify: N.classify })), '3♠ 4♣ 5♦ K♠ K♥ 9♥ J♣');
  // miền Bắc: sảnh phải đồng chất → 3♠ 4♣ 5♦ không thành sảnh
  assert.equal(lb(sortHand(cB('9♥ 4♣ 3♠ 5♦ K♠ K♣ J♣'), 'bo', { classify: B.classify })), 'K♠ K♣ 3♠ 4♣ 5♦ 9♥ J♣');
  assert.equal(lb(sortHand(cB('K♠ K♥ 3♠'), 'bo', { classify: B.classify })), '3♠ K♠ K♥'); // đôi lẫn màu không gom
  assert.equal(comboGroups(cB('6♠ 7♠ 8♠ 9♠ 2♥'), B.classify).length, 1);
});

test('Phỏm xếp theo bộ: gom phỏm (cách ít điểm rác nhất) rồi tới rác', () => {
  const c = (s) => s.split(' ').map((t) => P.card(t.slice(0, -1), t.slice(-1)));
  const h = c('K♦ 5♠ 3♠ 7♥ 4♠ 7♣ 7♦ 2♥');
  const got = sortHand(h, 'bo', { groups: (x) => P.arrange(x)?.melds || [] }).map(P.label).join(' ');
  assert.equal(got, '3♠ 4♠ 5♠ 7♣ 7♦ 7♥ 2♥ K♦');
});
