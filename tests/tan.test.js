import { test } from 'node:test';
import assert from 'node:assert/strict';
import { card, newGame, applyAction, viewFor, forceSkip, beats } from '../tan/engine.js';
import { botAction } from '../tan/bot.js';

const c = (s) => s.split(' ').map((t) => card(t.slice(0, -1), t.slice(-1)));
const seeded = (n) => () => ((n = (n * 16807) % 2147483647) / 2147483647);
const H = 3; // chủ ♥
const mk = (hands, deck = '', extra = {}) => ({
  players: hands.map((h, i) => ({ id: 'ABCD'[i], hand: h ? c(h).sort((a, b) => a - b) : [], out: false })),
  deck: deck ? c(deck) : [], trump: H, att: 0, def: 1, bout: [], done: [], firstOut: null, outs: [], winner: null, loser: null, logs: [], ...extra,
});
const act = (s, id, type, cs) => applyAction(s, id, { type, card: cs && c(cs)[0] });

test('đỡ: cùng chất lớn hơn, hoặc chủ đỡ lá thường; chủ chỉ đỡ bằng chủ lớn hơn', () => {
  const [s5, s9, h2, h3, d9] = c('5♠ 9♠ 2♥ 3♥ 9♦');
  assert.ok(beats(s9, s5, H));
  assert.ok(!beats(s5, s9, H));
  assert.ok(beats(h2, s9, H));
  assert.ok(!beats(d9, s5, H));
  assert.ok(beats(h3, h2, H));
  assert.ok(!beats(s9, h2, H));
});

test('chia 8 lá, chủ là lá cuối chồng bài, người cầm 2 chủ tự đổi', () => {
  const s = newGame(['A', 'B', 'C'], { rng: seeded(5) });
  assert.ok(s.players.every((p) => p.hand.length === 8));
  assert.equal(s.deck.length, 52 - 24);
  assert.equal(s.deck.at(-1) & 3, s.trump);
  assert.equal(s.deck.at(-1) >> 2 === 0 || !s.players.some((p) => p.hand.includes(s.trump)), true);
  assert.equal(s.def, (s.att + 1) % 3);
});

test('tấn thêm: ai cũng tấn được lá cùng số; đỡ hết thì người đỡ tấn tiếp và bốc theo vòng cho đủ 8', () => {
  let s = mk(['5♠ 7♣', '9♠ 9♣ 3♦', '5♦ K♣'], '4♠ 4♣ 4♦ 6♠ 6♣ 6♦ 8♠ 8♣ 8♦ 10♠ 10♣ 10♦ J♠ J♣ J♦ Q♠ Q♣ Q♦');
  assert.equal(act(s, 'C', 'attack', '5♦').ok, false); // chưa mở tấn thì chỉ người tấn
  s = act(s, 'A', 'attack', '5♠').state;
  assert.equal(viewFor(s, 'A').turn, 'B');
  assert.equal(act(s, 'C', 'attack', '5♦').ok, false); // chờ đỡ xong
  assert.equal(act(s, 'B', 'defend', '3♦').ok, false);
  s = act(s, 'B', 'defend', '9♠').state;
  assert.deepEqual(viewFor(s, 'A').waitingOn, ['A', 'C']);
  assert.equal(act(s, 'C', 'attack', 'K♣').ok, false); // khác số
  s = act(s, 'C', 'attack', '5♦').state;
  assert.equal(act(s, 'B', 'defend', '9♣').ok, false); // khác chất, không phải chủ
  s = act(s, 'B', 'take').state;
  assert.deepEqual(viewFor(s, 'A').waitingOn, ['A', 'C']); // chịu bốc: cả bàn còn được ném thêm
  s = applyAction(s, 'A', { type: 'done' }).state;
  s = applyAction(s, 'C', { type: 'done' }).state;
  assert.equal(s.players[1].hand.length, 4 + 0 + 4); // 1 lá còn lại + 4 lá trên bàn, rồi bốc đủ 8
  assert.equal(s.att, 2); // bốc bài: người sau người đỡ tấn
  assert.ok(s.players.every((p) => p.hand.length >= 8));

  let t = mk(['5♠', '9♠ 3♦'], '4♠ 4♣ 4♦ 6♠ 6♣ 6♦ 8♠ 8♣ 8♦ 10♠ 10♣ 10♦ J♠ J♣ J♦ Q♠');
  t = act(t, 'A', 'attack', '5♠').state;
  assert.equal(t.players[0].hand.length, 8); // hết bài giữa lượt tấn thì bốc ngay
  t = act(t, 'B', 'defend', '9♠').state;
  t = applyAction(t, 'A', { type: 'done' }).state;
  assert.equal(t.att, 1); // đỡ được: người đỡ tấn tiếp
});

test('hết chồng bài: ai hết bài trước thắng, chơi tiếp tới người cuối cùng thua', () => {
  let s = mk(['5♠', '9♠ 3♦', '7♣ 8♣']);
  s = act(s, 'A', 'attack', '5♠').state;
  s = act(s, 'B', 'defend', '9♠').state;
  s = applyAction(s, 'C', { type: 'done' }).state;
  assert.equal(s.firstOut, 'A');
  assert.equal(s.winner, null);
  assert.equal(s.att, 1);
  s = act(s, 'B', 'attack', '3♦').state;
  s = act(s, 'C', 'take').state;
  assert.equal(s.winner, 'A');
  assert.equal(s.loser, 'C');
});

test('forceSkip: người đỡ offline thì bốc; người mở tấn offline thì tấn hộ', () => {
  let s = mk(['5♠ 6♠', '9♠ 3♦', '7♣ 8♣'], '4♠ 4♣ 4♦ 6♣ 6♦ 8♠ 8♦ 10♠ 10♣ 10♦ J♠ J♣ J♦ Q♠ Q♣ Q♦');
  s = forceSkip(s);
  assert.equal(s.bout.length, 1);
  s = forceSkip(s); // người đỡ offline: chịu bốc hộ
  s = forceSkip(s, ['A', 'C']); // người được ném thêm offline: Xong hộ
  assert.equal(s.att, 2);
});

test('toàn bot: mọi hành động hợp lệ và ván luôn kết thúc', () => {
  for (let g = 0; g < 300; g++) {
    const ids = Array.from({ length: 2 + (g % 5) }, (_, i) => 'bot' + i), rng = seeded(g + 1);
    let s = newGame(ids, { rng });
    let steps = 0;
    while (!s.winner && steps++ < 5000) {
      const v0 = viewFor(s, ids[0]);
      const actor = v0.turn || v0.waitingOn[0];
      const r = applyAction(s, actor, botAction(viewFor(s, actor), undefined, rng));
      assert.equal(r.ok, true, `ván ${g}, bước ${steps}: ${r.error}`);
      s = r.state;
    }
    assert.ok(s.winner, `ván ${g} không kết thúc`);
    const cards = s.players.flatMap((p) => p.hand).length;
    assert.ok(s.deck.length === 0 && cards >= 0);
  }
});

test('toàn bot: thế 3 người chuyền nhau mãi mấy lá Q♥, 9, 10 (ván thật từng lặp) vẫn kết thúc', () => {
  for (let g = 1; g <= 50; g++) {
    const rng = seeded(g * 7919);
    let s = mk(['9♠ 9♣ 9♥ 10♣ 10♦ 10♥ A♠ A♦', '5♠ Q♠ Q♥ K♦', '10♠ J♥'], '', { trump: 0, att: 1, def: 2 });
    let steps = 0;
    while (!s.winner && steps++ < 10000) {
      const v0 = viewFor(s, 'A'), actor = v0.turn || v0.waitingOn[0];
      s = applyAction(s, actor, botAction(viewFor(s, actor), undefined, rng)).state;
    }
    assert.ok(s.winner, `seed ${g} không kết thúc`);
  }
});

test('chịu bốc: cả bàn ném thêm lá cùng số (không cần đỡ), mọi người Xong thì người đỡ bốc hết', () => {
  let s = mk(['5♠ 5♦ 9♣', '3♦ 4♣ 6♦', '5♥ K♣ 7♠'], '4♠ 4♦ 6♠ 6♣ 8♠ 8♣ 8♦ 10♠ 10♣ 10♦ J♠ J♣ J♦ Q♠ Q♣ Q♦');
  s = act(s, 'A', 'attack', '5♠').state;
  s = act(s, 'B', 'take').state;
  assert.equal(viewFor(s, 'B').turn, null);
  assert.equal(viewFor(s, 'B').taking, true);
  assert.equal(act(s, 'B', 'defend', '6♦').ok, false); // đã chịu bốc thì không đỡ nữa
  s = act(s, 'C', 'attack', '5♥').state; // ném thêm, không cần đỡ
  s = act(s, 'A', 'attack', '5♦').state;
  assert.equal(act(s, 'C', 'attack', 'K♣').ok, false); // khác số
  s = applyAction(s, 'A', { type: 'done' }).state;
  assert.equal(s.bout.length, 3); // C chưa Xong: chưa bốc
  s = applyAction(s, 'C', { type: 'done' }).state;
  assert.equal(s.bout.length, 0);
  assert.ok([card('5', '♠'), card('5', '♥'), card('5', '♦')].every((x) => s.players[1].hand.includes(x)));
  assert.equal(s.att, 2); // bốc bài: người sau người đỡ tấn
});

test('không giới hạn 8 lá: người đỡ hết bài mà chồng còn thì bốc đủ 8 và vẫn bị tấn tiếp', () => {
  const pairs = ['5♣/9♣', '3♣/4♣', '3♦/4♦', '3♥/4♥', '6♠/7♠', '6♣/7♣', '6♦/7♦'].map((p) => { const [a, d] = p.split('/'); return { a: c(a)[0], d: c(d)[0] }; });
  let s = mk(['5♠ 5♦', '9♠', '5♥ K♣'], '8♠ 8♣ 8♦ 10♠ 10♣ 10♦ J♠ J♣ J♦ Q♠', { bout: pairs });
  s = act(s, 'A', 'attack', '5♠').state;
  s = act(s, 'B', 'defend', '9♠').state;
  assert.equal(s.bout.length, 8);
  assert.equal(s.players[1].hand.length, 8); // bốc ngay đủ 8
  assert.deepEqual(viewFor(s, 'A').waitingOn, ['A', 'C']); // vẫn chờ mọi người
  s = act(s, 'C', 'attack', '5♥').state; // lá thứ 9 vẫn tấn được
  assert.equal(s.bout.length, 9);
});
