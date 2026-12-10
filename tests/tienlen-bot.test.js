import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, applyAction, viewFor } from '../tienlen/engine.js';
import { botAction } from '../tienlen/bot.js';

// rng có seed để chạy lại được.
const seeded = (n) => () => ((n = (n * 16807) % 2147483647) / 2147483647);

test('toàn bot: mọi hành động bot chọn đều hợp lệ và ván luôn kết thúc', () => {
  for (let g = 0; g < 200; g++) {
    const ids = Array.from({ length: 2 + (g % 3) }, (_, i) => 'bot' + i);
    let s = newGame(ids, { rng: seeded(g + 1) });
    let steps = 0;
    while (!s.winner && steps++ < 2000) {
      const actor = viewFor(s, ids[0]).turn;
      const r = applyAction(s, actor, botAction(viewFor(s, actor)));
      assert.equal(r.ok, true, `ván ${g}, bước ${steps}: ${r.error}`);
      s = r.state;
    }
    assert.ok(s.winner, `ván ${g} không kết thúc`);
  }
});

test('bot chặn bằng bộ nhỏ nhất cùng loại, chặt heo bằng 3 đôi thông', () => {
  const v = (hand, trick) => ({ me: { id: 'A', hand: [...hand].sort((a, b) => a - b) }, trick: trick && { cards: trick } });
  // Đôi 5 (♠♣ = 8,9) trên bàn; trên tay đôi 6 (12,13) và đôi 7 (16,17) → đánh đôi 6.
  assert.deepEqual(botAction(v([12, 13, 16, 17], [8, 9])).cards, [12, 13]);
  // Heo ♠ (48) trên bàn; tay có 3 đôi thông 3-4-5 → chặt.
  assert.equal(botAction(v([0, 1, 4, 5, 8, 9, 20], [48])).cards.length, 6);
  // Không chặn được → bỏ lượt.
  assert.deepEqual(botAction(v([0, 4], [51])), { type: 'pass' });
});
