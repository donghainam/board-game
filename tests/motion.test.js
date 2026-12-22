import test from 'node:test';
import assert from 'node:assert/strict';
import { movesBetween, boardSound } from '../shared/motion.js';
import * as chess from '../covua/engine.js';
import { start, apply, viewFor } from '../cangua/engine.js';
import { horseSteps, horseRun, center } from '../cangua/board.js';

const sq = (s) => (8 - s[1]) * 8 + s.charCodeAt(0) - 97;
const line = (...moves) => {
  let s = chess.start(['A', 'B']);
  const boards = [s];
  for (const m of moves) {
    const r = chess.apply(s, chess.viewFor(s, 'A').turn, { type: 'move', from: sq(m.slice(0, 2)), to: sq(m.slice(2)) });
    assert.ok(r.ok, m);
    boards.push(s = r.state);
  }
  return boards;
};

test('quân trượt: nước thường 1 quân, nhập thành thêm xe, đi lại / bàn không đổi thì không trượt', () => {
  const b = line('e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'e1g1');
  const [prev, last] = b.slice(-2);
  assert.deepEqual(movesBetween(b[0].board, b[1].board, b[1].last), [{ from: sq('e2'), to: sq('e4') }]);
  assert.deepEqual(movesBetween(prev.board, last.board, last.last), [{ from: sq('e1'), to: sq('g1') }, { from: sq('h1'), to: sq('f1') }]);
  assert.deepEqual(movesBetween(last.board, last.board, last.last), []);
  assert.deepEqual(movesBetween(b[2].board, b[1].board, b[1].last), []); // xin đi lại: bàn lùi 1 nước
  assert.deepEqual(movesBetween(last.board, b[0].board, b[0].last), []); // ván mới
  assert.deepEqual(movesBetween(null, b[1].board, b[1].last), []); // mới mở trang
});

test('tiếng bàn cờ: đi, ăn quân, chiếu, bàn không đổi', () => {
  const b = line('e2e4', 'd7d5', 'e4d5', 'd8d5', 'b1c3', 'd5e5').map((s) => chess.viewFor(s, 'A'));
  assert.equal(boardSound(b[0], b[1]), 'move');
  assert.equal(boardSound(b[2], b[3]), 'capture');
  assert.equal(boardSound(b[5], b[6]), 'check');
  assert.equal(boardSound(b[1], b[1]), null);
});

test('cá ngựa: biết con vừa đi và con bị đá; đường chạy kết thúc đúng ô, gieo trùng số vẫn đếm lần mới', () => {
  const P = (a, b) => [{ id: 'A', color: 0, horses: a }, { id: 'B', color: 2, horses: b }];
  const prev = P([5, -1, -1, -1], [34, -1, -1, -1]), next = P([8, -1, -1, -1], [-1, -1, -1, -1]);
  const s = horseSteps(prev, next);
  assert.deepEqual(s, { walk: { pi: 0, h: 0, from: 5, to: 8 }, kick: { pi: 1, h: 0, from: 34, to: -1 } });
  const [walk, kick] = horseRun(s, next);
  assert.equal(walk.frames.length, 1 + 2 * 3); // 3 ô, mỗi ô nhảy lên rồi đáp
  assert.equal(walk.frames.at(-1).transform, 'translate(0px, 0px)');
  assert.equal(kick.delay, walk.ms); // ngựa tới nơi mới đá
  assert.deepEqual(center(0, 8, 0), center(2, 34, 0)); // cùng một ô trên đường chạy
  assert.equal(horseSteps(prev, prev), null);
  assert.equal(horseSteps(next, P([-1, -1, -1, -1], [-1, -1, -1, -1])), null); // ván mới
  assert.equal(horseSteps(null, next), null);

  const six = () => 5.5 / 6;
  let g = start(['A', 'B']);
  g = apply(g, 'A', { type: 'roll' }, six).state;
  assert.equal(viewFor(g, 'B').rolls, 1);
  g = apply(g, 'A', { type: 'move', horse: 0 }, six).state;
  g = apply(g, 'A', { type: 'roll' }, six).state;
  assert.equal(viewFor(g, 'B').rolls, 2);
});
