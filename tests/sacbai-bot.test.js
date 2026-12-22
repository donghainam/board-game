import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, apply, viewFor } from '../sacbai/engine.js';
import { botAction } from '../sacbai/bot.js';

const seeded = (n) => () => ((n = (n * 16807) % 2147483647) / 2147483647);

test('toàn bot: mọi hành động bot chọn đều hợp lệ và ván luôn kết thúc', () => {
  let baos = 0;
  for (let g = 0; g < 200; g++) {
    const rng = seeded(g + 1);
    const ids = Array.from({ length: 2 + (g % 9) }, (_, i) => 'bot' + i);
    let s = start(ids, { config: { stack: g % 2 === 1 } }, rng);
    let steps = 0;
    while (!s.winner && steps++ < 5000) {
      // Chọn bot như shared/table.js driveBots: tới lượt, hoặc đang được chờ (BÁO).
      const actor = ids.find((b) => { const v = viewFor(s, b); return v.turn === b || v.waitingOn.includes(b); });
      const a = botAction(viewFor(s, actor));
      if (a.type === 'bao') baos++;
      const r = apply(s, actor, a, rng);
      assert.equal(r.ok, true, `ván ${g}, bước ${steps}: ${r.error}`);
      s = r.state;
    }
    assert.ok(s.winner, `ván ${g} không kết thúc`);
  }
  assert.ok(baos > 0, 'bot phải biết BÁO khi còn 1 lá');
});
