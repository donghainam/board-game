import { test } from 'node:test';
import assert from 'node:assert/strict';
import { card, newGame, applyAction, viewFor, forceSkip, arrange, isMeld } from '../phom/engine.js';
import { botAction } from '../phom/bot.js';
import { slideMoved } from '../phom/slide.js';

const c = (s) => s.split(' ').map((t) => card(t.slice(0, -1), t.slice(-1)));
const seeded = (n) => () => ((n = (n * 16807) % 2147483647) / 2147483647);
const P = (id, hand, extra = {}) => ({ id, hand: c(hand).sort((a, b) => a - b), eaten: [], discards: [], melds: null, dead: null, mom: false, ...extra });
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
  let t = mk([P('A', '3♠ 4♠ 5♠ 7♣ 7♦ 7♥ J♠ J♣ 2♦', { eaten: c('5♠ 7♥') }), P('C', '9♦', { discards: c('J♦') })], { eats, last: { card: card('J', '♦'), by: 'C' } });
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
    P('A', '3♠ 4♠ 5♠ 9♦ K♣ Q♥ 2♦ 8♣ 6♥', { discards: c('A♣ 2♣ 3♣') }),
    P('B', 'K♠ K♥ J♦ 9♣ 2♥ 4♦ 10♥ Q♣ 8♦', { discards: c('A♥ 3♥ 4♥') }),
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
    P('A', '3♠ 4♠ 5♠ 9♦ K♣ Q♥ 2♦ 8♣ 6♥', { discards: c('A♣ 2♣ 3♣') }),
    P('B', '7♣ 7♦ 7♥ J♦ 9♣ 2♥ 4♦ 10♥ 6♠', { discards: c('A♥ 3♥ 4♥') }),
  ], { phase: 'discard', deck: c('A♦') });
  g = applyAction(g, 'A', { type: 'discard', card: card('K', '♣') }).state;
  g = applyAction(g, 'B', { type: 'draw' }).state;
  g = applyAction(g, 'B', { type: 'discard', card: card('J', '♦') }).state;
  assert.ok(g.players[0].melds[0].includes(card('6', '♠'))); // B gửi 6♠ vào phỏm 3♠4♠5♠ của A
});

// ---------- Chuyển lá khi có người ăn (ANam chốt) ----------
const rows = (s) => s.players.map((p) => p.discards.length).join(' ');
const eat = (s, id) => { const r = applyAction(s, id, { type: 'eat' }); assert.ok(r.ok, r.error); return r.state; };
const act = (s, id, action) => { const r = applyAction(s, id, action); assert.ok(r.ok, r.error); return r.state; };

test('ăn giữa vòng: người đi đầu vòng chuyển lá vừa đánh gần nhất sang bù cho người bị ăn', () => {
  let s = mk([ // B đi đầu vòng 2, D vừa đánh 9♠
    P('A', '9♣ 9♦ 2♦ 4♠ 6♥ 8♣ J♣ K♥ A♦', { discards: c('K♦') }), P('B', '3♣', { discards: c('Q♦ 10♣') }),
    P('C', '3♦', { discards: c('Q♠ 10♥') }), P('D', '3♥', { discards: c('Q♥ 9♠') }),
  ], { last: { card: card('9', '♠'), by: 'D' } });
  s = eat(s, 'A');
  assert.equal(rows(s), '1 1 2 2');
  assert.deepEqual(s.players[1].discards, c('Q♦'));
  assert.deepEqual(s.players[3].discards, c('Q♥ 10♣'));
  assert.deepEqual(viewFor(s, 'C').moved, { card: card('10', '♣'), from: 'C', to: 'A' }); // lá B đánh nằm trước mặt C
  assert.match(s.logs.at(-1), /^A ăn 9♠ của D, lấy 10♣ ở chỗ C sang bù$/);
});

test('ăn lá của chính người đi đầu vòng: không ai phải bù', () => {
  let s = mk([
    P('A', '3♣', { discards: c('K♦ 10♦') }), P('B', '10♣ 10♥ 2♦ 4♠ 6♥ 8♣ J♣ K♥ A♦', { discards: c('Q♦') }),
    P('C', '3♦', { discards: c('Q♠') }), P('D', '3♥', { discards: c('Q♥') }),
  ], { turn: 1, last: { card: card('10', '♦'), by: 'A' } });
  s = eat(s, 'B');
  assert.equal(rows(s), '1 1 1 1');
  assert.equal(viewFor(s, 'C').moved, null);
});

test('người sắp đi đầu vòng mới ăn lá cuối vòng cũ: chính người đó bù, người kế tiếp thành người hạ trước', () => {
  let s = mk([
    P('A', '9♣ 9♦ 2♦ 4♠ 6♥ 8♣ J♣ K♥ A♦', { discards: c('K♦ K♠ K♣') }), P('B', '3♠ 4♥ 5♥ 7♦ 9♥ J♥ Q♥ 2♠ A♥', { discards: c('Q♦ 10♣ 2♣') }),
    P('C', '3♦', { discards: c('Q♠ 10♥ 2♥') }), P('D', '3♥', { discards: c('5♠ 5♣ 9♠') }),
  ], { last: { card: card('9', '♠'), by: 'D' }, deck: c('7♣ 8♠') });
  s = eat(s, 'A');
  assert.deepEqual(s.players[3].discards, c('5♠ 5♣ K♣'));
  s = act(s, 'A', { type: 'discard', card: card('K', '♥') });
  assert.equal(rows(s), '3 3 3 3');
  assert.equal(s.players[0].melds, null); // chưa phải hạ
  s = act(s, 'B', { type: 'draw' });
  s = act(s, 'B', { type: 'discard', card: card('Q', '♥') });
  assert.deepEqual(s.laidOrder, ['B']);
});

// Vòng 4: C đi đầu, đã hạ 2 phỏm và đánh K♥, D có đôi K. D ăn lá đó thì C tụt về 3 lá, được đánh thêm 1 lượt sau A và B.
// dead: rác của C. A và B bốc 7♣ 7♦, C bốc lá draw.
const chot = (dead, draw) => mk([
  P('A', '3♠ 4♥ 5♥ 9♥ J♥ Q♥ 2♦ A♥ 10♣', { discards: c('K♦ 10♠ 10♦') }), P('B', '3♣ 4♣ 6♥ 7♠ 9♣ J♣ Q♣ 2♣ 10♥', { discards: c('Q♦ 7♥ 5♣') }),
  P('C', '', { hand: [], melds: [c('A♠ A♣ A♦'), c('8♠ 8♣ 8♥')], dead: dead ? c(dead) : [], discards: c('Q♠ J♠ J♦ K♥') }),
  P('D', 'K♠ K♣ 9♠ 6♠ 6♣ 4♠ 3♥ 3♦ 2♥', { discards: c('5♠ 7♥ 5♣') }),
], { turn: 3, last: { card: card('K', '♥'), by: 'C' }, laidOrder: ['C'], deck: c('7♣ 7♦ ' + draw) });
const toC = (s) => { // D ăn, rồi D, A, B đánh lá thứ 4
  s = act(eat(s, 'D'), 'D', { type: 'discard', card: card('9', '♠') });
  s = act(act(s, 'A', { type: 'draw' }), 'A', { type: 'discard', card: card('Q', '♥') });
  return act(act(s, 'B', { type: 'draw' }), 'B', { type: 'discard', card: card('Q', '♣') });
};

test('lá thứ 4 bị ăn: người đã hạ được đánh thêm 1 lượt, hạ thêm phỏm rồi ván mới dừng ở đủ 4 lá', () => {
  let s = toC(chot('9♦ 5♦ 4♦ 2♠', '6♦'));
  assert.equal(s.winner, null);
  assert.equal(s.players[s.turn].id, 'C');
  assert.deepEqual([...viewFor(s, 'C').me.hand].sort((a, b) => a - b), c('2♠ 4♦ 5♦ 9♦')); // cầm lại lá rác
  s = act(act(s, 'C', { type: 'draw' }), 'C', { type: 'discard', card: card('9', '♦') }); // bốc 6♦: thêm phỏm 4♦ 5♦ 6♦
  assert.equal(rows(s), '4 4 4 4');
  assert.equal(s.endReason, 'diem');
  const p = s.players[2];
  assert.equal(p.melds.length, 3);
  assert.deepEqual(p.melds[2], c('4♦ 5♦ 6♦'));
  assert.deepEqual(p.dead, c('2♠'));
  assert.deepEqual(s.laidOrder, ['C', 'D', 'A', 'B']); // vẫn tính là hạ trước
});

test('lượt đánh thêm: lá bốc được gửi vào phỏm của chính mình cũng tính', () => {
  let s = toC(chot('9♦ 5♦ 2♠', '8♦'));
  s = act(act(s, 'C', { type: 'draw' }), 'C', { type: 'discard', card: card('9', '♦') });
  assert.ok(s.players[2].melds[1].includes(card('8', '♦')));
  assert.deepEqual(s.players[2].dead, c('5♦ 2♠'));
});

test('lượt đánh thêm mà ù: người ăn lá thứ 4 đền', () => {
  let s = toC(chot('9♦ 5♦ 4♦', '6♦'));
  s = act(s, 'C', { type: 'draw' });
  assert.equal(s.winner, 'C');
  assert.equal(s.endReason, 'u');
  assert.equal(s.den, 'D');
  assert.deepEqual(s.players[2].melds[2], c('4♦ 5♦ 6♦')); // hết ván thấy được phỏm ù
});

test('ù tròn: lượt đánh thêm chỉ còn 2 lá rác mà thành phỏm hết, không còn lá để đánh, vẫn là ù', () => {
  let s = toC(chot('5♦ 4♦', '6♦'));
  s = act(s, 'C', { type: 'draw' });
  assert.equal(s.winner, 'C');
  assert.equal(s.den, 'D');
});

test('lượt đánh thêm khi đã hết rác: vẫn 0 điểm, không tính ù', () => {
  let s = toC(chot('', '6♦'));
  s = act(s, 'C', { type: 'draw' });
  assert.equal(s.winner, null);
  s = act(s, 'C', { type: 'discard', card: card('6', '♦') });
  assert.equal(s.endReason, 'diem');
  assert.equal(s.ranking[0].id, 'C');
  assert.equal(s.ranking[0].points, 0);
});

test('ván lưu từ bản cũ (hàng lá đang lệch, B đã hạ mà còn thiếu 2 lá) mở ra chơi tiếp được, vẫn dừng ở đủ 4 lá', () => {
  // Bản cũ: mỗi người đánh đúng 4 lần, lá bị ăn không được bù; state chưa có moved, eats chưa có short.
  let s = mk([
    { ...P('A', '2♦ 4♠ 6♥ 8♣ 10♦ Q♠ 3♣ 5♥ 7♦', { discards: c('K♠') }), turns: 3 },
    { ...P('B', '', { hand: [], discards: c('K♦ J♣'), melds: [c('A♠ A♣ A♦')], dead: c('9♠ 7♥ 4♥ 3♠ 2♣') }), turns: 4 },
    { ...P('C', 'A♥ 3♦ 5♠ 7♣ 9♦ J♠ K♥ 2♥ 4♣', { discards: c('Q♥ 10♥ 10♠') }), turns: 3 },
  ], { turn: 2, last: { card: card('J', '♣'), by: 'B' }, laidOrder: ['B'], eats: [{ by: 'B', from: 'A', card: card('A', '♦') }], deck: c('8♥ 6♠ 5♣ J♦ 8♠ 6♣ Q♣ 9♣') });
  for (let k = 0; !s.winner; k++) {
    assert.ok(k < 60);
    s = act(s, s.players[s.turn].id, botAction(viewFor(s, s.players[s.turn].id)));
  }
  assert.equal(s.endReason, 'diem');
  assert.equal(rows(s), '4 4 4');
  const all = s.players.flatMap((p) => [...p.discards, ...p.melds.flat(), ...p.dead]);
  assert.equal(all.length, 3 * 13 - 1); // B lúc lưu có 8 lá: không ai mất hay thừa lá khi được đánh thêm
  assert.equal(new Set(all).size, all.length);
});

test('lá được chuyển trượt từ đúng chỗ cũ, kể cả khi bàn vẽ 2 lần liền (máy chủ bàn bấm Ăn)', async () => {
  // Bàn giả: chỉ bàn đang nằm trong trang mới đo được vị trí, bàn đã bị thay ra thì trình duyệt trả toàn số 0.
  const runs = [];
  const bàn = (left, top) => { const b = { querySelector: () => ({ getBoundingClientRect: () => (page === b ? { left, top } : { left: 0, top: 0 }), animate: (frames) => runs.push(frames[0].transform) }) }; return b; };
  let page = bàn(116, 278);
  const keep = [globalThis.document, globalThis.window];
  globalThis.document = { hidden: false, querySelector: (q) => page.querySelector(q) };
  globalThis.window = {};
  try {
    const moved = { card: 21, from: 'B', to: 'A' };
    for (let k = 0; k < 2; k++) { const next = bàn(255, 370); slideMoved(next, moved); page = next; }
    await new Promise((r) => setTimeout(r));
    assert.ok(runs.length);
    assert.ok(runs.every((x) => x === 'translate(-139px, -92px)'), runs.join(' '));
  } finally { [globalThis.document, globalThis.window] = keep; }
});

for (const n of [2, 3, 4]) {
  test(`toàn bot, bàn ${n} người, 300 ván: không ai ù thì trước mặt mỗi người đúng 4 lá, giữa ván luôn cân bằng`, () => {
    let ate = 0, again = 0;
    for (let g = 1; g <= 300; g++) {
      const ids = ['A', 'B', 'C', 'D'].slice(0, n);
      let s = newGame(ids, { rng: seeded(g * 7 + n) });
      for (let k = 0; !s.winner; k++) {
        assert.ok(k < 200, `ván ${g} không kết thúc`);
        const id = s.players[s.turn].id;
        if (s.phase === 'draw' && s.players[s.turn].melds) again++;
        s = act(s, id, botAction(viewFor(s, id)));
        if (s.winner) break;
        // Kể từ người đang tới lượt theo vòng: số lá không giảm và chênh nhau nhiều nhất 1.
        const r = s.players.map((_, j) => s.players[(s.turn + j) % n].discards.length);
        assert.ok(r.every((x, j) => (j === 0 || x >= r[j - 1]) && x - r[0] <= 1), `ván ${g}: ${r}`);
        const all = [...s.deck, ...s.players.flatMap((p, j) => [...p.discards, ...(p.melds || []).flat(), ...(p.melds && !(j === s.turn) ? p.dead : p.hand)])];
        assert.equal(new Set(all).size, 52, `ván ${g}: mất lá`);
        assert.equal(all.length, 52, `ván ${g}: trùng lá`);
      }
      ate += s.eats.length;
      if (s.endReason !== 'diem') continue;
      assert.equal(rows(s), Array(n).fill(4).join(' '), `ván ${g}`);
      assert.equal(s.deck.length, 52 - 13 * n);
    }
    assert.ok(ate > 100 && again > 10); // có đủ ván ăn và ván được đánh thêm để phép thử có nghĩa
  });
}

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
