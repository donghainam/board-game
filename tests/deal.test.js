import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dealPlan, dealFx } from '../shared/deal.js';

test('chia theo vòng: mỗi người 1 lá một lượt, ai được thêm nhiều thì tới sau', () => {
  assert.deepEqual(dealPlan(['a', 'b', 'c'], {}, { a: 2, b: 2, c: 1 }), ['a', 'b', 'c', 'a', 'b']);
  assert.deepEqual(dealPlan(['a', 'b'], { a: 5, b: 3 }, { a: 6, b: 3 }), ['a']); // bốc 1 lá
  assert.deepEqual(dealPlan(['a', 'b'], { a: 5, b: 3 }, { a: 4, b: 3 }), []); // đánh ra thì không bay
});

test('dealFx chạy được ngoài trình duyệt (không có window) mà không lỗi', () => {
  dealFx({ order: ['a'], me: 'a', counts: { a: 3 }, logs: [] });
  dealFx({ order: ['a'], me: 'a', counts: { a: 4 }, deck: 1, logs: ['x'] });
});
