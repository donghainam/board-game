import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, apply, viewFor, validate, SPECIAL } from '../masoi/engine.js';
import { botAction } from '../masoi/bot.js';

const seeded = (n) => () => ((n = (n * 16807) % 2147483647) / 2147483647);
const bots = (n) => Array.from({ length: n }, (_, i) => 'bot-' + i);
const due = (s, ids) => ids.find((id) => botAction(viewFor(s, id), undefined, () => 0.5)); // như botDue ở main.js
const step = (s, id, rng, note) => {
  const a = botAction(viewFor(s, id), undefined, rng), r = apply(s, id, a, rng, 0);
  assert.equal(r.ok, true, `${note} ${s.phase} ${id} ${JSON.stringify(a)}: ${r.error}`);
  return r.state;
};

test('toàn bot, đủ kiểu vai: nước nào cũng hợp lệ, không lúc nào kẹt, ván nào cũng xong', () => {
  for (let g = 1; g <= 300; g++) {
    const rng = seeded(g * 7919), n = 5 + (g % 12), ids = bots(n);
    const config = { wolves: 1 + Math.floor(rng() * 2), talkMin: 2, ...Object.fromEntries(SPECIAL.map((r) => [r, rng() < 0.5])) };
    if (validate(ids, config)) continue;
    let s = start(ids, { config }, rng), k = 0;
    while (!s.winner && k++ < 3000) {
      if (s.phase === 'talk') { s = apply(s, s.hostId, { type: 'skip-talk' }, rng, 0).state; continue; }
      const id = due(s, ids);
      assert.ok(id, `ván ${g}: kẹt ở pha ${s.phase}, không bot nào có việc`);
      s = step(s, id, rng, `ván ${g}`);
    }
    assert.ok(s.winner, `ván ${g} không kết thúc`);
  }
});

test('bầy có người thật: bot Sói chờ rồi cắn theo, người đổi ý trước khi cả bầy thống nhất thì bot đổi theo', () => {
  const ids = ['nguoi', ...bots(7)], rng = seeded(5);
  let s = start(ids, { config: { wolves: 3, talkMin: 2 } }, rng);
  s.players.forEach((p, i) => { p.wolf = i < 3; p.role = i < 3 ? 'soi' : 'dan'; });
  const act = (id) => botAction(viewFor(s, id), undefined, rng);
  assert.equal(act('bot-0'), null, 'người thật chưa chọn thì chờ');
  s = apply(s, 'nguoi', { type: 'night', target: 'bot-4' }, rng, 0).state;
  assert.deepEqual(act('bot-0'), { type: 'night', target: 'bot-4' });
  s = step(s, 'bot-0', rng, '');
  assert.equal(act('bot-0'), null, 'đã cắn theo thì thôi');
  s = apply(s, 'nguoi', { type: 'night', target: 'bot-5' }, rng, 0).state;
  assert.equal(act('bot-0').target, 'bot-5');
});

test('Phù thuỷ bot chờ bầy Sói chọn xong; bot chết hoặc đang thảo luận thì không làm gì', () => {
  const ids = bots(5), rng = seeded(9);
  let s = start(ids, { config: { wolves: 1, phuthuy: true, talkMin: 2 } }, rng);
  s.players.forEach((p, i) => { p.role = ['soi', 'phuthuy', 'dan', 'dan', 'dan'][i]; p.wolf = i === 0; });
  assert.equal(botAction(viewFor(s, 'bot-1'), undefined, rng), null);
  s = step(s, 'bot-0', rng, '');
  assert.equal(botAction(viewFor(s, 'bot-1'), undefined, rng).type, 'night');
  assert.equal(botAction({ ...viewFor(s, 'bot-2'), phase: 'talk' }, undefined, rng), null);
  s.players[2].alive = false;
  assert.equal(botAction(viewFor(s, 'bot-2'), undefined, rng), null);
});
