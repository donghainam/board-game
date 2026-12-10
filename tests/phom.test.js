import { test } from 'node:test';
import assert from 'node:assert/strict';
import { card, newGame, applyAction, viewFor, forceSkip, arrange, isMeld } from '../phom/engine.js';
import { botAction } from '../phom/bot.js';

const c = (s) => s.split(' ').map((t) => card(t.slice(0, -1), t.slice(-1)));
const seeded = (n) => () => ((n = (n * 16807) % 2147483647) / 2147483647);
const P = (id, hand, extra = {}) => ({ id, hand: c(hand).sort((a, b) => a - b), eaten: [], discards: [], turns: 0, melds: null, dead: null, mom: false, ...extra });
const mk = (players, extra = {}) => ({ players, deck: c('K♠ K♣ K♦ Q♠ Q♣'), turn: 0, first: 0, phase: 'draw', last: null, eats: [], laidOrder: [], winner: null, endReason: null, ranking: null, logs: [], ...extra });

test('phỏm: 3+ cùng số hoặc 3+ liên tiếp cùng chất, A thấp nhất', () => {
  assert.ok(isMeld(c('7♠ 7♣ 7♦')));
  assert.ok(isMeld(c('A♥ 2♥ 3♥')));
  assert.ok(!isMeld(c('Q♥ K♥ A♥')));
  assert.ok(!isMeld(c('3♠ 4♥ 5♠')));
});

test('xếp phỏm ít điểm rác nhất, mỗi phỏm tối đa 1 lá đã ăn', () => {
  const a = arrange(c('3♠ 4♠ 5♠ 5♣ 5♦ K♥'));
  assert.equal(a.points, 13 + 3 + 4);
  const [e1, e2] = c('7♠ 7♣');
  assert.equal(arrange(c('7♠ 7♣ 7♦'), [e1, e2]), null); // 2 lá ăn chung 1 phỏm: không được
  assert.ok(arrange(c('7♠ 7♣ 7♦'), [e1]));
});

test('ăn: chỉ khi ghép được phỏm; lá đã ăn không được đánh', () => {
  let s = mk([P('A', '7♠ 7♣ 2♦ 9♥ J♣ 4♦ 3♠ Q♦ 8♣'), P('B', '7♦ 10♠ 2♣ 5♥ 6♦ 9♠ J♦ A♣ K♥')], { last: { card: card('7', '♥'), by: 'B' } });
  s.players[1].discards = [card('7', '♥')];
  s = applyAction(s, 'A', { type: 'eat' }).state;
  assert.deepEqual(s.players[0].eaten, [card('7', '♥')]);
  assert.equal(s.players[1].discards.length, 0);
  assert.equal(applyAction(s, 'A', { type: 'discard', card: card('7', '♥') }).ok, false);
  assert.equal(applyAction(s, 'A', { type: 'discard', card: card('7', '♠') }).ok, false); // vỡ phỏm chứa lá ăn
  assert.equal(applyAction(s, 'A', { type: 'discard', card: card('Q', '♦') }).ok, true);

  const t = mk([P('A', '2♦ 9♥ J♣ 4♦ 3♠ Q♦ 8♣ 5♠ 6♥'), P('B', '7♦')], { last: { card: card('7', '♥'), by: 'B' } });
  assert.equal(applyAction(t, 'A', { type: 'eat' }).ok, false);
  assert.equal(viewFor(t, 'A').canEat, false);
});

test('ù: bốc lên mà 9 lá đều thành phỏm thì thắng ngay; ăn lá thứ 3 rồi ù thì người bị ăn đền', () => {
  let s = mk([P('A', '3♠ 4♠ 5♠ 7♣ 7♦ 7♥ J♠ J♣ 2♦'), P('B', '9♦')], { deck: c('J♦ K♠') });
  s = applyAction(s, 'A', { type: 'draw' }).state;
  assert.equal(s.winner, 'A');
  assert.equal(s.endReason, 'u');
  const eats = [{ by: 'A', from: 'B' }, { by: 'A', from: 'C' }];
  let t = mk([P('A', '3♠ 4♠ 5♠ 7♣ 7♦ 7♥ J♠ J♣ 2♦', { eaten: c('5♠ 7♥') }), P('C', '9♦')], { eats, last: { card: card('J', '♦'), by: 'C' } });
  t = applyAction(t, 'A', { type: 'eat' }).state;
  assert.equal(t.winner, 'A');
  assert.equal(t.den, 'C');
});

test('ù khan: chia ra không có cạ nào', () => {
  const khan = c('A♠ 4♠ 7♠ 10♠ K♠ 2♣ 5♣ 8♣ J♣');
  const deck = [...khan, ...Array.from({ length: 52 }, (_, i) => i).filter((x) => !khan.includes(x))];
  const s = newGame(['A', 'B'], { deck, leader: 'B' });
  assert.equal(s.winner, 'A');
  assert.equal(s.endReason, 'u-khan');
});

test('lá đánh thứ 4 xong thì tự hạ phỏm, gửi lá vào phỏm người hạ trước; ít điểm nhất thắng, móm xếp cuối', () => {
  let s = mk([
    P('A', '3♠ 4♠ 5♠ 9♦ K♣ Q♥ 2♦ 8♣ 6♥', { turns: 3 }),
    P('B', 'K♠ K♥ J♦ 9♣ 2♥ 4♦ 10♥ Q♣ 8♦', { turns: 3 }),
  ], { phase: 'discard', deck: c('A♦') });
  s = applyAction(s, 'A', { type: 'discard', card: card('K', '♣') }).state;
  assert.deepEqual(s.players[0].melds, [c('3♠ 4♠ 5♠')]);
  assert.equal(s.players[0].hand.length, 0);
  s = applyAction(s, 'B', { type: 'draw' }).state; // bốc A♦ → không có phỏm
  s = applyAction(s, 'B', { type: 'discard', card: card('K', '♠') }).state;
  assert.equal(s.players[1].mom, true);
  assert.equal(s.winner, 'A');
  assert.deepEqual(s.ranking.map((r) => r.id), ['A', 'B']);

  let g = mk([
    P('A', '3♠ 4♠ 5♠ 9♦ K♣ Q♥ 2♦ 8♣ 6♥', { turns: 3 }),
    P('B', '7♣ 7♦ 7♥ J♦ 9♣ 2♥ 4♦ 10♥ 6♠', { turns: 3 }),
  ], { phase: 'discard', deck: c('A♦') });
  g = applyAction(g, 'A', { type: 'discard', card: card('K', '♣') }).state;
  g = applyAction(g, 'B', { type: 'draw' }).state;
  g = applyAction(g, 'B', { type: 'discard', card: card('J', '♦') }).state;
  assert.ok(g.players[0].melds[0].includes(card('6', '♠'))); // B gửi 6♠ vào phỏm 3♠4♠5♠ của A
});

test('toàn bot: mọi hành động hợp lệ và ván luôn kết thúc', () => {
  for (let g = 0; g < 200; g++) {
    const ids = Array.from({ length: 2 + (g % 3) }, (_, i) => 'bot' + i);
    let s = newGame(ids, { rng: seeded(g + 1) });
    let steps = 0;
    while (!s.winner && steps++ < 200) {
      const actor = s.players[s.turn].id;
      const r = applyAction(s, actor, botAction(viewFor(s, actor)));
      assert.equal(r.ok, true, `ván ${g}, bước ${steps}: ${r.error}`);
      s = r.state;
    }
    assert.ok(s.winner, `ván ${g} không kết thúc`);
    if (s.endReason === 'diem') assert.equal(s.ranking.length, ids.length);
  }
  const s = forceSkip(newGame(['a', 'b'], { rng: seeded(3) }));
  assert.ok(s.winner || s.players.some((p) => p.discards.length === 1));
});
