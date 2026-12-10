import { test } from 'node:test';
import assert from 'node:assert/strict';
import { card, newGame, applyAction, viewFor, forceSkip, playError, classify } from '../tienlenbac/engine.js';
import { botAction } from '../tienlenbac/bot.js';

const c = (s) => s.split(' ').map((t) => card(t.slice(0, -1), t.slice(-1)));
const seeded = (n) => () => ((n = (n * 16807) % 2147483647) / 2147483647);
const mk = (hands, extra = {}) => ({
  players: hands.map((h, i) => ({ id: 'ABCD'[i], hand: c(h).sort((a, b) => a - b) })),
  turn: 0, trick: null, passed: [], mustInclude: null, winner: null, endReason: null, logs: [], ...extra,
});
const err = (hand, cards, trick) => playError(c(hand), c(cards), trick && classify(c(trick)));

test('rác chặn phải cùng chất, heo đè mọi rác', () => {
  assert.equal(err('9♠ 9♥', '9♠', '5♠'), null);
  assert.match(err('9♠ 9♥', '9♥', '5♠'), /chặn/);
  assert.equal(err('2♠ 3♠', '2♠', 'A♥'), null);
  assert.equal(err('2♥ 3♠', '2♥', '2♠'), null);
});

test('đôi chặn phải cùng màu; đôi heo đè mọi đôi', () => {
  assert.equal(err('9♦ 9♥ 3♠', '9♦ 9♥', '5♦ 5♥'), null);
  assert.match(err('9♠ 9♣ 3♠', '9♠ 9♣', '5♦ 5♥'), /chặn/); // đôi đen không chặn được đôi đỏ
  assert.match(err('9♠ 9♥ 3♠', '9♠ 9♥'), /cùng màu/); // đôi 1 đỏ 1 đen: không phải đôi
  assert.equal(classify(c('2♠ 2♥')), null);
  assert.equal(err('2♠ 2♣ 3♠', '2♠ 2♣', 'A♦ A♥'), null);
});

test('sám chặn phải cùng bộ chất; sám heo đè mọi sám', () => {
  assert.equal(err('8♠ 8♣ 8♦ 3♥', '8♠ 8♣ 8♦', '5♠ 5♣ 5♦'), null);
  assert.match(err('8♠ 8♣ 8♥ 3♥', '8♠ 8♣ 8♥', '5♠ 5♣ 5♦'), /chặn/);
  assert.equal(err('2♠ 2♣ 2♥ 3♥', '2♠ 2♣ 2♥', 'A♠ A♣ A♦'), null);
});

test('sảnh phải đồng chất, chặn bằng sảnh cùng chất; không có đôi thông', () => {
  assert.equal(classify(c('3♠ 4♠ 5♥')), null);
  assert.equal(classify(c('3♠ 3♣ 4♠ 4♣ 5♠ 5♣')), null);
  assert.equal(err('6♠ 7♠ 8♠ 3♥', '6♠ 7♠ 8♠', '3♠ 4♠ 5♠'), null);
  assert.match(err('6♥ 7♥ 8♥ 3♥', '6♥ 7♥ 8♥', '3♠ 4♠ 5♠'), /chặn/);
});

test('chỉ tứ quý chặt heo / đôi heo', () => {
  assert.equal(err('5♠ 5♣ 5♦ 5♥ 3♠', '5♠ 5♣ 5♦ 5♥', '2♥'), null);
  assert.equal(err('5♠ 5♣ 5♦ 5♥ 3♠', '5♠ 5♣ 5♦ 5♥', '2♦ 2♥'), null);
  assert.match(err('5♠ 5♣ 5♦ 5♥ 3♠', '5♠ 5♣ 5♦ 5♥', 'A♥'), /chặn/);
});

test('không được về bằng heo; đánh xong chỉ còn heo thì thối 2, về bét, bị bỏ qua', () => {
  assert.match(err('2♠', '2♠'), /heo/);
  assert.match(err('2♠ 2♣', '2♠ 2♣'), /heo/);
  assert.equal(applyAction(mk(['3♠', '4♠']), 'A', { type: 'pass' }).ok, false); // đi trước không bỏ lượt được
  // 3 người: A đánh 5♠, còn lại 2♠ 2♥ → thối 2; ván tiếp với B, C và A bị bỏ qua
  let s = mk(['5♠ 2♠ 2♥', '6♠ 9♣', '7♠ 9♦']);
  s = applyAction(s, 'A', { type: 'play', cards: c('5♠') }).state;
  assert.deepEqual(s.thoi, ['A']);
  assert.equal(s.winner, null);
  s = applyAction(s, 'B', { type: 'play', cards: c('6♠') }).state;
  s = applyAction(s, 'C', { type: 'play', cards: c('7♠') }).state;
  assert.equal(s.players[s.turn].id, 'B'); // bỏ qua A
  s = applyAction(s, 'B', { type: 'pass' }).state;
  assert.equal(s.players[s.turn].id, 'C'); // vòng mới: C đi trước
  // người thối đánh lá cuối thường rồi cả bàn bỏ: vòng mới về người kế tiếp còn chơi
  let t = mk(['5♠ 2♠', '6♥ 9♣', '7♥ 9♦']);
  t = applyAction(t, 'A', { type: 'play', cards: c('5♠') }).state;
  t = applyAction(t, 'B', { type: 'pass' }).state;
  t = applyAction(t, 'C', { type: 'pass' }).state;
  assert.equal(t.players[t.turn].id, 'B');
  // 2 người: một người thối 2 thì người kia thắng luôn
  const u = applyAction(mk(['5♠ 2♠', '6♥ 9♣']), 'A', { type: 'play', cards: c('5♠') }).state;
  assert.equal(u.winner, 'B');
  assert.equal(u.endReason, 'con-lai');
});

test('ván đầu người có lá nhỏ nhất đi trước, phải đánh lá đó; hết bài thì thắng', () => {
  const s = newGame(['A', 'B', 'C', 'D'], { rng: seeded(4) });
  assert.equal(s.mustInclude, 0);
  assert.ok(s.players[s.turn].hand.includes(0));
  const w = applyAction(mk(['3♠', '4♠']), 'A', { type: 'play', cards: c('3♠') }).state;
  assert.equal(w.winner, 'A');
  assert.equal(viewFor(w, 'B').left.length, 2);
  assert.equal(forceSkip(mk(['3♠', '4♠'])).turn, 1);
});

test('toàn bot: mọi hành động hợp lệ và ván luôn kết thúc', () => {
  for (let g = 0; g < 300; g++) {
    const ids = Array.from({ length: 2 + (g % 3) }, (_, i) => 'bot' + i);
    let s = newGame(ids, { rng: seeded(g + 1) });
    let steps = 0;
    while (!s.winner && steps++ < 3000) {
      const actor = s.players[s.turn].id;
      const r = applyAction(s, actor, botAction(viewFor(s, actor)));
      assert.equal(r.ok, true, `ván ${g}, bước ${steps}: ${r.error}`);
      s = r.state;
    }
    assert.ok(s.winner, `ván ${g} không kết thúc`);
    assert.ok(s.logs.length <= 12);
  }
});

test('có người về: ai chưa đánh lá nào thì cháy (úp bài, bét); còn lại chơi tiếp xếp hạng', () => {
  // A về Nhất ngay lượt đầu; B chưa đánh → cháy; C, D đã đánh → chơi tiếp
  let s = mk(['3♠', '4♠ 9♣', '5♠ 9♦', '6♠ 9♥'], { played: ['C', 'D'] });
  s = applyAction(s, 'A', { type: 'play', cards: c('3♠') }).state;
  assert.deepEqual(s.done, ['A']);
  assert.deepEqual(s.chay, ['B']);
  assert.equal(s.winner, null);
  assert.deepEqual(viewFor(s, 'B').me.hand, []); // úp bài
  assert.equal(s.players[s.turn].id, 'C'); // bỏ qua B
  s = applyAction(s, 'C', { type: 'play', cards: c('5♠') }).state;
  s = applyAction(s, 'D', { type: 'play', cards: c('6♠') }).state;
  s = applyAction(s, 'C', { type: 'pass' }).state; // vòng mới: D đi trước
  s = applyAction(s, 'D', { type: 'play', cards: c('9♥') }).state; // D về Nhì, chỉ còn C → hết ván
  assert.equal(s.winner, 'A');
  assert.deepEqual(s.ranking.map((r) => r.id + (r.bet ? ':' + r.bet : '')), ['A', 'D', 'C', 'B:cháy']);
});
