import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as TL from '../tienlen/engine.js';
import * as SB from '../sacbai/engine.js';
import * as BX from '../bomxit/engine.js';

const seeded = (n) => () => ((n = (n * 16807) % 2147483647) / 2147483647);

test('nhật ký nước đi: 3 game bài ghi logs bằng id, tối đa 12 dòng, có trong view', () => {
  let t = TL.newGame(['A', 'B'], { rng: seeded(1) }); // bài cố định: chia ngẫu nhiên thỉnh thoảng có người tới trắng, ván xong luôn
  const cur = t.players[t.turn];
  const c = t.mustInclude ?? Math.min(...cur.hand);
  t = TL.applyAction(t, cur.id, { type: 'play', cards: [c] }).state;
  assert.match(t.logs.at(-1), new RegExp(`^${cur.id} đánh `));
  assert.deepEqual(TL.viewFor(t, 'A').logs, t.logs);

  const rng = seeded(3);
  let s = SB.start(['A', 'B'], {}, rng);
  for (let i = 0; i < 20; i++) { const id = s.players[s.turn].id; s = SB.apply(s, id, { type: s.drew ? 'pass' : 'draw' }, rng).state; }
  assert.ok(s.logs.length <= 12 && s.logs.length > 0);
  assert.equal(SB.viewFor(s, 'A').logs.length, s.logs.length);

  let b = BX.start(['A', 'B'], {}, seeded(5));
  b = BX.apply(b, b.players[b.turn].id, { type: 'draw' }, seeded(5), 0).state;
  assert.ok(b.logs.length === 1 && b.logs[0].includes('bốc'));
});
