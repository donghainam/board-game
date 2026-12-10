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
