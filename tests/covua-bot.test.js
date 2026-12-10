import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, apply, viewFor } from '../covua/engine.js';
import { botAction } from '../covua/bot.js';

const seeded = (n) => () => ((n = (n * 16807) % 2147483647) / 2147483647);
const sq = (n) => (8 - Number(n[1])) * 8 + (n.charCodeAt(0) - 97);

test('toàn bot: mọi nước bot chọn đều hợp lệ và ván luôn kết thúc', () => {
  for (let g = 0; g < 30; g++) {
    const rng = seeded(g + 1);
    let s = start(['b0', 'b1'], { round: g });
    let steps = 0;
    while (!s.winner && steps++ < 3000) {
      const actor = viewFor(s, 'b0').turn;
      const r = apply(s, actor, botAction(viewFor(s, actor), rng));
      assert.equal(r.ok, true, `ván ${g}, bước ${steps}: ${r.error}`);
      s = r.state;
    }
    assert.ok(s.winner, `ván ${g} không kết thúc`);
  }
});

test('bot chiếu hết khi có thể, và trả lời lời xin', () => {
  let s = start(['W', 'B']);
  for (const [a, b] of [['f2', 'f3'], ['e7', 'e5'], ['g2', 'g4']]) s = apply(s, s.turn === 'w' ? 'W' : 'B', { type: 'move', from: sq(a), to: sq(b) }).state;
  assert.deepEqual(botAction(viewFor(s, 'B')), { type: 'move', from: sq('d8'), to: sq('h4') });
  const asked = apply(s, 'W', { type: 'draw-ask' }).state;
  assert.equal(botAction(viewFor(asked, 'B')).type, 'draw-no');
  const undo = apply(s, 'W', { type: 'undo-ask' }).state;
  assert.equal(botAction(viewFor(undo, 'B')).type, 'undo-yes');
});
