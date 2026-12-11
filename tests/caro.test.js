import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, apply, viewFor, winLine, key } from '../caro/engine.js';
import { botAction } from '../caro/bot.js';

const put = (pairs) => Object.fromEntries(pairs.map(([x, y, m]) => [key(x, y), m]));
const row = (m, xs, y = 0) => xs.map((x) => [x, y, m]);

test('5 quân liền là thắng; bị chặn cả 2 đầu thì không; chặn 1 đầu vẫn thắng; 6 quân vẫn thắng', () => {
  assert.ok(winLine(put(row('x', [0, 1, 2, 3, 4])), 4, 0));
  assert.equal(winLine(put([...row('x', [0, 1, 2, 3, 4]), [-1, 0, 'o'], [5, 0, 'o']]), 2, 0), null);
  assert.ok(winLine(put([...row('x', [0, 1, 2, 3, 4]), [-1, 0, 'o']]), 2, 0));
  assert.ok(winLine(put(row('x', [0, 1, 2, 3, 4, 5])), 5, 0));
  assert.ok(winLine(put([0, 1, 2, 3, 4].map((i) => [i, i, 'o'])), 2, 2)); // chéo
  assert.equal(winLine(put(row('x', [0, 1, 2, 3])), 3, 0), null);
});

test('luật đi: đúng lượt, ô trống, người xem không đi được, ván xong thì khoá', () => {
  let s = start(['A', 'B']);
  assert.equal(apply(s, 'B', { type: 'move', x: 0, y: 0 }).ok, false);
  assert.equal(apply(s, 'C', { type: 'move', x: 0, y: 0 }).ok, false);
  assert.equal(apply(s, 'A', { type: 'move', x: 0.5, y: 0 }).ok, false);
  s = apply(s, 'A', { type: 'move', x: 0, y: 0 }).state;
  assert.equal(apply(s, 'B', { type: 'move', x: 0, y: 0 }).ok, false);
  for (let i = 1; i < 5; i++) { s = apply(s, 'B', { type: 'move', x: i, y: 5 }).state; s = apply(s, 'A', { type: 'move', x: i, y: 0 }).state; }
  assert.equal(s.winner, 'A');
  assert.equal(s.line.length, 5);
  assert.equal(apply(s, 'B', { type: 'move', x: 9, y: 9 }).ok, false);
  assert.equal(start(['A', 'B'], { round: 1 }).x, 'B'); // mỗi ván đổi bên đi trước
});

test('bot: thắng ngay khi có thể, chặn hàng 4 của đối thủ, chặn hàng 3 mở', () => {
  const v = (stones, myMark = 'o') => ({ stones: put(stones), myMark });
  const win = botAction(v([...row('o', [0, 1, 2, 3], 3), ...row('x', [0, 1, 2], 0)]), 'Khó', Math.random, 300);
  assert.equal(win.y, 3); assert.ok([-1, 4].includes(win.x));
  const block = botAction(v([...row('x', [0, 1, 2, 3]), [0, 3, 'o'], [5, 5, 'o']]), 'Khó', Math.random, 300);
  assert.equal(block.y, 0); assert.ok([-1, 4].includes(block.x));
  const three = botAction(v([...row('x', [0, 1, 2]), [5, 5, 'o']]), 'Khó', Math.random, 300);
  assert.equal(three.y, 0); assert.ok([-1, 3, -2, 4].includes(three.x));
});

test('toàn bot: mọi nước hợp lệ, ván kết thúc', () => {
  let s = start(['A', 'B']);
  for (let i = 0; i < 120 && !s.winner; i++) {
    const id = viewFor(s, 'A').turn;
    const r = apply(s, id, botAction(viewFor(s, id), 'Khó', Math.random, 60));
    assert.equal(r.ok, true, r.error);
    s = r.state;
  }
  assert.ok(s.winner);
});
