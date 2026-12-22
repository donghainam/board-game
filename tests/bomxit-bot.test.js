import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, apply, viewFor, onTimer } from '../bomxit/engine.js';
import { botAction } from '../bomxit/bot.js';

const seeded = (n) => () => ((n = (n * 16807) % 2147483647) / 2147483647);

test('toàn bot: mọi hành động bot chọn đều hợp lệ và ván luôn kết thúc', () => {
  for (let g = 0; g < 200; g++) {
    const rng = seeded(g + 1);
    const ids = Array.from({ length: 2 + (g % 4) }, (_, i) => 'bot' + i);
    let s = start(ids, {}, rng);
    let steps = 0, now = 0;
    while (!s.winner && steps++ < 2000) {
      const actor = viewFor(s, ids[0]).turn;
      const v = viewFor(s, actor);
      if (v.busyUntil) { now = v.busyUntil; s = onTimer(s, now, rng); continue; } // bot chờ hết cửa sổ Chặn như driveBots
      const r = apply(s, actor, botAction(v), rng, now);
      assert.equal(r.ok, true, `ván ${g}, bước ${steps}: ${r.error}`);
      s = r.state;
    }
    assert.ok(s.winner, `ván ${g} không kết thúc`);
  }
});

test('bot Né khi Soi thấy Bom trên cùng', () => {
  const v = { me: { hand: [{ t: 'ne', id: 1 }] }, peek: [{ t: 'bom' }, { t: 'soi' }] };
  assert.deepEqual(botAction(v), { type: 'play', card: 1 });
});
