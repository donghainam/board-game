import { test } from 'node:test';
import assert from 'node:assert/strict';
import { card, newGame, applyAction, viewFor, forceSkip, playError, classify } from '../samloc/engine.js';
import { botAction } from '../samloc/bot.js';

const c = (s) => s.split(' ').map((t) => card(t.slice(0, -1), t.slice(-1)));
const seeded = (n) => () => ((n = (n * 16807) % 2147483647) / 2147483647);
const mk = (hands, extra = {}) => ({
  players: hands.map((h, i) => ({ id: 'ABCD'[i], hand: c(h).sort((a, b) => a - b) })),
  turn: 0, trick: null, passed: [], phase: 'play', samAsk: {}, sam: null, winner: null, endReason: null, logs: [], ...extra,
});
const err = (hand, cards, trick) => playError(c(hand), c(cards), trick && classify(c(trick)));

test('không xét chất: bằng số không chặn được, lớn hơn thì chặn', () => {
  assert.match(err('9♠ 3♠', '9♠', '9♥'), /chặn/);
  assert.equal(err('10♠ 3♠', '10♠', '9♥'), null);
  assert.equal(err('10♠ 10♥ 3♠', '10♠ 10♥', '9♣ 9♦'), null);
});

test('sảnh: A-2-3 và 2-3-4 hợp lệ, nhỏ hơn 3-4-5; không có K-A-2', () => {
  assert.ok(classify(c('A♠ 2♥ 3♦')));
  assert.ok(classify(c('2♥ 3♦ 4♣')));
  assert.equal(classify(c('K♠ A♥ 2♦')), null);
  assert.equal(classify(c('3♠ 5♥ 4♥ 2♦ A♠')).type, 'straight');
  assert.equal(err('3♠ 4♥ 5♦ 9♠', '3♠ 4♥ 5♦', 'A♠ 2♥ 3♣'), null);
  assert.match(err('A♠ 2♥ 3♣ 9♠', 'A♠ 2♥ 3♣', '3♠ 4♥ 5♦'), /chặn/);
  assert.equal(err('2♥ 3♣ 4♦ 9♠', '2♥ 3♣ 4♦', 'A♠ 2♣ 3♥'), null);
});

test('tứ quý chặt heo và tứ quý nhỏ hơn, không chặt đôi heo', () => {
  assert.equal(err('5♠ 5♣ 5♦ 5♥ 3♠', '5♠ 5♣ 5♦ 5♥', '2♥'), null);
  assert.match(err('5♠ 5♣ 5♦ 5♥ 3♠', '5♠ 5♣ 5♦ 5♥', '2♦ 2♥'), /chặn/);
  assert.equal(err('6♠ 6♣ 6♦ 6♥ 3♠', '6♠ 6♣ 6♦ 6♥', '5♠ 5♣ 5♦ 5♥'), null);
});

test('báo Sâm: chờ mọi người trả lời; người báo đi trước; bị chặn thì người chặn thắng', () => {
  let s = newGame(['A', 'B', 'C'], { rng: seeded(2), leader: 'A' });
  assert.equal(viewFor(s, 'A').turn, null);
  assert.deepEqual(viewFor(s, 'A').waitingOn, ['A', 'B', 'C']);
  assert.equal(applyAction(s, 'A', { type: 'play', cards: [s.players[0].hand[0]] }).ok, false);
  s = applyAction(s, 'A', { type: 'sam', yes: false }).state;
  assert.equal(applyAction(s, 'A', { type: 'sam', yes: true }).ok, false); // không đổi ý
  s = applyAction(s, 'C', { type: 'sam', yes: true }).state;
  s = applyAction(s, 'B', { type: 'sam', yes: false }).state;
  assert.equal(s.sam, 'C');
  assert.equal(viewFor(s, 'A').turn, 'C');

  let t = mk(['3♠ 4♠', '5♠ 9♠'], { sam: 'A' });
  t = applyAction(t, 'A', { type: 'play', cards: c('3♠') }).state;
  t = applyAction(t, 'B', { type: 'play', cards: c('5♠') }).state;
  assert.equal(t.winner, 'B');
  assert.equal(t.endReason, 'chan-sam');

  let u = mk(['3♠', '5♠ 9♠'], { sam: 'A' });
  u = applyAction(u, 'A', { type: 'play', cards: c('3♠') }).state;
  assert.equal(u.endReason, 'sam');
});

test('forceSkip: lúc hỏi Sâm trả lời "không" hộ; đi trước thì đánh hộ lá nhỏ nhất', () => {
  let s = newGame(['A', 'B'], { rng: seeded(9), leader: 'A' });
  s = forceSkip(s, ['A', 'B']);
  assert.equal(s.phase, 'play');
  const before = s.players[s.turn].hand.length;
  s = forceSkip(s);
  assert.equal(s.players.find((p) => p.hand.length === before - 1).id, 'A');
});

test('toàn bot: mọi hành động hợp lệ và ván luôn kết thúc', () => {
  for (let g = 0; g < 300; g++) {
    const ids = Array.from({ length: 2 + (g % 4) }, (_, i) => 'bot' + i);
    let s = newGame(ids, { rng: seeded(g + 1) });
    let steps = 0;
    while (!s.winner && steps++ < 3000) {
      const v0 = viewFor(s, ids[0]);
      const actor = v0.turn || v0.waitingOn[0];
      const r = applyAction(s, actor, botAction(viewFor(s, actor)));
      assert.equal(r.ok, true, `ván ${g}, bước ${steps}: ${r.error}`);
      s = r.state;
    }
    assert.ok(s.winner, `ván ${g} không kết thúc`);
  }
});
