import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suggest, suggestRun } from '../shared/suggest.js';
import * as B from '../tienlenbac/engine.js';
import * as N from '../tienlen/engine.js';
import * as S from '../samloc/engine.js';

const cB = (s) => s.split(' ').map((t) => B.card(t.slice(0, -1), t.slice(-1))).sort((a, b) => a - b);
const lb = (xs) => xs.map(B.label).join(' ');

// Tiến Lên miền Bắc: err = playError của engine
const bac = (hand, tap, trick) => {
  const h = cB(hand), t = trick ? cB(trick) : null;
  return lb(suggest(h, cB(tap)[0], t, (cards) => B.playError(h, cards, t && B.classify(t)), B.classify));
};

test('đi trước: chạm 1 lá thì rút cả nhóm cùng số', () => {
  assert.equal(bac('5♠ 9♦ 9♥ K♣', '9♥'), '9♦ 9♥');
  assert.equal(bac('5♠ 9♠ 9♣ 9♥ K♣', '9♠'), '9♠ 9♣ 9♥');
  assert.equal(bac('5♠ 9♠ K♣', '9♠'), '9♠');
  assert.equal(bac('5♠ 6♠ 7♠ 8♥ 9♠ K♣', '6♠'), '5♠ 6♠ 7♠'); // miền Bắc: sảnh đồng chất, 8♥ khác chất nên dừng
  assert.equal(bac('5♠ 5♣ 6♠ 7♠', '5♠'), '5♠ 5♣'); // lá có đôi thì vẫn rút đôi
  assert.equal(bac('5♠ 5♣ 6♠ 7♠', '6♠'), '5♠ 6♠ 7♠'); // lá lẻ trong sảnh thì rút sảnh
  assert.equal(bac('5♠ 5♥ 6♠ 7♠ 9♣', '5♠'), '5♠ 6♠ 7♠'); // đôi 1 đỏ 1 đen không đánh được: gợi ý sảnh đồng chất
  assert.equal(bac('5♠ 5♣ 5♥ 9♣', '5♥'), '5♠ 5♣ 5♥'); // sám thì rút cả sám
  assert.equal(bac('5♠ 5♥ 5♦ 9♣', '5♦'), '5♠ 5♦ 5♥');
  assert.equal(bac('5♠ 5♥ 5♦ 9♣ 9♥', '9♥'), '9♥'); // 9♣ 9♥ lẫn màu, không có sảnh: chỉ lá đó
  assert.equal(bac('2♠ 2♥', '2♠'), '2♠'); // cả đôi heo là về bằng heo: không gợi ý cả nhóm
});

test('đang chặn: rút bộ nhỏ nhất có lá vừa chạm mà chặn được', () => {
  assert.equal(bac('9♠ 9♣ 9♦ 9♥ 3♠', '9♦', '5♦ 5♥'), '9♦ 9♥'); // đôi đỏ chặn đôi đỏ
  assert.equal(bac('9♠ 9♣ 9♦ 9♥ 3♠', '9♠', '5♦ 5♥'), '9♠'); // 9♠ không có đôi đỏ nào chặn được: chỉ chọn lá đó
  assert.equal(bac('6♠ 7♠ 8♠ 9♠ 3♥', '7♠', '3♠ 4♠ 5♠'), '6♠ 7♠ 8♠');
  assert.equal(bac('5♠ 5♣ 5♦ 5♥ 3♥', '5♣', '2♥'), '5♠ 5♣ 5♦ 5♥'); // tứ quý chặt heo
});

test('Tiến Lên miền Nam: đôi thông chặt heo; lượt đầu phải có lá bắt buộc', () => {
  const h = [0, 1, 4, 5, 8, 9, 20]; // 3♠3♣ 4♠4♣ 5♠5♣ 8♠
  const t = [48]; // heo ♠
  const err = (cards) => { const cb = N.classify(cards); return cb && N.canBeat(cb, N.classify(t)) ? null : 'x'; };
  assert.deepEqual(suggest(h, 4, t, err, N.classify), [0, 1, 4, 5, 8, 9]);
  const lead = (cards) => (N.classify(cards) && cards.includes(0) ? null : 'x');
  assert.deepEqual(suggest([0, 1, 20], 1, null, lead, N.classify), [0, 1]);
});

test('Sâm Lốc: không xét chất, chặn đôi bằng đôi lớn hơn', () => {
  const h = [S.card('7', '♠'), S.card('7', '♥'), S.card('9', '♣'), S.card('9', '♦')].sort((a, b) => a - b);
  const t = [S.card('6', '♠'), S.card('6', '♥')];
  const got = suggest(h, S.card('9', '♦'), t, (cards) => S.playError(h, cards, S.classify(t)), S.classify);
  assert.deepEqual(got, [S.card('9', '♣'), S.card('9', '♦')]);
});

test('đi trước, lá lẻ: rút sảnh dài nhất có lá đó (miền Nam trộn chất, Sâm Lốc có A-2-3)', () => {
  const ok = (cards) => (N.classify(cards) ? null : 'x');
  assert.deepEqual(suggest([4, 9, 14, 19, 40], 9, null, ok, N.classify), [4, 9, 14, 19]); // 4♠ 5♣ 6♦ 7♥
  const h = [S.card('A', '♠'), S.card('2', '♥'), S.card('3', '♦'), S.card('9', '♣')].sort((a, b) => a - b);
  const got = suggest(h, S.card('2', '♥'), null, (cards) => S.playError(h, cards, null), S.classify);
  assert.deepEqual(got, [S.card('3', '♦'), S.card('A', '♠'), S.card('2', '♥')].sort((a, b) => a - b));
});

test('miền Nam: còn 1 lá được chọn, chạm lá khác số thì rút sảnh dài nhất có cả 2 lá', () => {
  const ok = (cards) => (N.classify(cards) ? null : 'x');
  const h = [4, 5, 9, 14, 19, 40]; // 4♠ 4♣ 5♣ 6♦ 7♥ K♠
  assert.deepEqual(suggest(h, 4, null, ok, N.classify), [4, 5]); // chạm 4♠: gợi ý đôi
  assert.deepEqual(suggestRun(h, 4, 14, ok, N.classify), [4, 9, 14, 19]); // bỏ 4♣, chạm 6♦: sảnh 4-7 giữ 4♠
  assert.equal(suggestRun(h, 4, 40, ok, N.classify), null); // K không nối được sảnh với 4
  assert.equal(suggestRun(h, 4, 5, ok, N.classify), null); // cùng số: để chọn tay như cũ
  const t = [N.card('3', '♠'), N.card('4', '♠'), N.card('5', '♠')]; // đang chặn sảnh 3 lá: đúng 3 lá nhỏ nhất
  const beat = (cards) => { const cb = N.classify(cards); return cb && N.canBeat(cb, N.classify(t)) ? null : 'x'; };
  assert.deepEqual(suggestRun(h, 4, 14, beat, N.classify), [4, 9, 14]);
});

test('miền Bắc + Sâm Lốc: còn 1 lá được chọn, chạm lá khác số thì rút sảnh có cả 2 lá', () => {
  const h = cB('5♠ 5♣ 6♠ 7♠ 8♥');
  const run = (picked, tap) => { const r = suggestRun(h, cB(picked)[0], cB(tap)[0], (cards) => B.playError(h, cards, null), B.classify); return r && lb(r); };
  assert.equal(run('5♠', '7♠'), '5♠ 6♠ 7♠'); // đồng chất, 8♥ khác chất nên dừng
  assert.equal(run('5♣', '7♠'), null); // 5♣ khác chất: không có sảnh đồng chất
  const hs = [S.card('A', '♠'), S.card('2', '♥'), S.card('3', '♦'), S.card('3', '♣')].sort((a, b) => a - b);
  const got = suggestRun(hs, S.card('A', '♠'), S.card('3', '♦'), (cards) => S.playError(hs, cards, null), S.classify);
  assert.deepEqual(got, [S.card('3', '♦'), S.card('A', '♠'), S.card('2', '♥')].sort((a, b) => a - b)); // A-2-3
});
