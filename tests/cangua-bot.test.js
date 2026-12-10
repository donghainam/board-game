import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, apply, viewFor } from '../cangua/engine.js';
import { botAction } from '../cangua/bot.js';

const seeded = (n) => () => ((n = (n * 16807) % 2147483647) / 2147483647);

test('toàn bot: mọi hành động bot chọn đều hợp lệ và ván luôn kết thúc', () => {
  for (let g = 0; g < 100; g++) {
    const rng = seeded(g + 1);
    const ids = Array.from({ length: 2 + (g % 3) }, (_, i) => 'bot' + i);
    let s = start(ids, {});
    let steps = 0;
    while (!s.winner && steps++ < 20000) {
      const actor = viewFor(s, ids[0]).turn;
      const r = apply(s, actor, botAction(viewFor(s, actor)), rng);
      assert.equal(r.ok, true, `ván ${g}, bước ${steps}: ${r.error}`);
      s = r.state;
    }
    assert.ok(s.winner, `ván ${g} không kết thúc`);
  }
});

test('bot ưu tiên đá ngựa đối thủ hơn đi con xa nhất', () => {
  // Đỏ (màu 0) ngựa 0 ở bước 3, ngựa 1 ở bước 20; Vàng (màu 2) có ngựa ở ô tuyệt đối 5 = bước 31 của màu 2.
  const v = {
    me: 'A', roll: 2, movable: [0, 1],
    players: [{ id: 'A', color: 0, horses: [3, 20, -1, -1] }, { id: 'B', color: 2, horses: [31, -1, -1, -1] }],
  };
  assert.deepEqual(botAction(v), { type: 'move', horse: 0 });
});
