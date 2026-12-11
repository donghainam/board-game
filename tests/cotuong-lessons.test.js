import { test } from 'node:test';
import assert from 'node:assert/strict';
import { learnGame as g } from '../cotuong/lessons.js';
import { mateIn } from '../shared/mate.js';

const ids = (side) => (side === g.first ? ['me', 'may'] : ['may', 'me']);

test('bài thế cờ tướng: lời giải đúng luật, chiếu hết đúng số nước, mỗi nước máy đỡ đều không thoát', () => {
  for (const p of g.puzzles) {
    let s = g.puzzleState(ids(p.side), p.rows, p.side);
    assert.equal(s.board.length, 90, p.id);
    assert.ok(mateIn(g, s, p.mate), `${p.id}: không có chiếu hết trong ${p.mate} nước`);
    if (p.mate > 1) assert.equal(mateIn(g, s, p.mate - 1), null, `${p.id}: chiếu hết nhanh hơn ${p.mate} nước`);
    p.line.forEach((t, k) => {
      const who = g.viewFor(s, 'me').turn;
      const r = g.apply(s, who, { type: 'move', ...g.move(t) });
      assert.equal(r.ok, true, `${p.id} nước ${k + 1} (${t}): ${r.error}`);
      s = r.state;
      if (k % 2 === 1) assert.ok(mateIn(g, s, (p.line.length - k) / 2 | 0 || 1), `${p.id}: sau nước máy ${t} không còn chiếu hết`);
    });
    assert.equal(s.winner, 'me', `${p.id}: hết lời giải mà chưa thắng`);
  }
});

test('khai cuộc cờ tướng: mỗi nước đều có giải thích', () => {
  for (const o of g.openings) assert.equal(o.notes?.length, o.moves.length, o.name);
});
