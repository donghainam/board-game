import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, apply, viewFor, buildDeck } from '../sacbai/engine.js';

let nextId = 1000;
const C = (c, v) => ({ c, v, id: nextId++ });
// Dựng state tay: hands là mảng các mảng lá; top là lá trên cùng.
function mk(hands, top, extra = {}) {
  return {
    players: hands.map((h, i) => ({ id: 'ABCD'[i], hand: h })),
    deck: Array.from({ length: 20 }, () => C('g', '5')), discard: [top], color: top.c === 'k' ? 'r' : top.c,
    turn: 0, penalty: null, drew: false, drawnId: null, unannounced: null, winner: null, ...extra,
  };
}
const play = (s, id, card, color) => apply(s, id, { type: 'play', card: card.id, color });
const act = (s, id, type, more = {}) => apply(s, id, { type, ...more });

test('bộ bài 108 lá, chia 7 lá, lá mở đầu là lá số', () => {
  assert.equal(buildDeck().length, 108);
  const s = start(['A', 'B', 'C'], {});
  s.players.forEach((p) => assert.equal(p.hand.length, 7));
  assert.match(s.discard.at(-1).v, /^\d$/);
  assert.equal(s.deck.length + s.discard.length + 21, 108);
});

test('đánh theo màu hoặc số; lá đen phải chọn màu', () => {
  const r5 = C('r', '5'), g5 = C('g', '5'), g7 = C('g', '7'), doi = C('k', 'doi');
  const s = mk([[r5, g5, g7, doi], [C('y', '1')]], C('r', '2'));
  assert.equal(play(s, 'A', r5).ok, true);
  assert.equal(play(s, 'A', g7).ok, false);
  const s2 = mk([[g5, g7], [C('y', '1')]], C('r', '5'));
  assert.equal(play(s2, 'A', g5).ok, true);
  assert.equal(play(s, 'A', doi).ok, false);
  const r = play(s, 'A', doi, 'y');
  assert.equal(r.ok, true);
  assert.equal(r.state.color, 'y');
});

test('luật gốc: +2 / +4 thì người kế bốc ngay và mất lượt, không cộng dồn', () => {
  const p2 = C('r', '+2'), p4 = C('k', '+4');
  const s = play(mk([[p2, C('r', '1')], [C('b', '+2')], [C('y', '9')]], C('r', '4')), 'A', p2).state;
  assert.deepEqual([s.players[1].hand.length, s.penalty, s.players[s.turn].id], [3, null, 'C']);
  const f = play(mk([[p4, C('g', '1')], [C('b', '2')]], C('r', '4')), 'A', p4, 'g').state;
  assert.deepEqual([f.players[1].hand.length, f.color, f.players[f.turn].id], [5, 'g', 'A'], '2 người: người đánh đi tiếp');
});

test('Wild Draw Four: còn lá đúng màu thì không được đánh; chỉ trùng số thì được', () => {
  const p4 = C('k', '+4');
  assert.equal(play(mk([[p4, C('r', '9')], [C('y', '1')]], C('r', '4')), 'A', p4, 'g').ok, false);
  assert.equal(play(mk([[p4, C('g', '4')], [C('y', '1')]], C('r', '4')), 'A', p4, 'g').ok, true);
});

test('bật cộng dồn: +2 chồng +2, +4 chồng +4, không lẫn nhau', () => {
  assert.equal(start(['A', 'B'], { config: { stack: true } }).stack, true);
  const p2a = C('r', '+2'), p2b = C('b', '+2'), p4 = C('k', '+4'), p4b = C('k', '+4'), doi = C('k', 'doi');
  let s = mk([[p2a, C('r', '1')], [p2b, p4, doi, C('y', '3')], [p4b, C('y', '9')]], C('r', '4'), { stack: true });
  s = play(s, 'A', p2a).state;
  assert.deepEqual(s.penalty, { n: 2, kind: '+2' });
  assert.equal(play(s, 'B', doi, 'r').ok, false, 'đang bị phạt không đánh lá đổi màu');
  assert.equal(play(s, 'B', p4, 'g').ok, false, '+4 không chồng lên +2');
  s = play(s, 'B', p2b).state;
  assert.deepEqual(s.penalty, { n: 4, kind: '+2' });
  const d = act(s, 'C', 'draw').state;
  assert.deepEqual([d.players[2].hand.length, d.penalty, d.players[d.turn].id], [6, null, 'A']);
  const four = { ...s, penalty: { n: 4, kind: '+4' }, color: 'y' };
  assert.deepEqual(play(four, 'C', p4b, 'g').state.penalty, { n: 8, kind: '+4' }, 'chồng +4 thì không xét còn lá đúng màu');
});

test('Chặn: 3 người thì người kế mất lượt; 2 người thì đi tiếp', () => {
  const ch = C('r', 'chan');
  const s3 = play(mk([[ch, C('r', '1')], [C('y', '1')], [C('y', '2')]], C('r', '4')), 'A', ch).state;
  assert.equal(s3.players[s3.turn].id, 'C');
  const ch2 = C('r', 'chan');
  const s2 = play(mk([[ch2, C('r', '1')], [C('y', '1')]], C('r', '4')), 'A', ch2).state;
  assert.equal(s2.players[s2.turn].id, 'A');
});

test('bốc 1 lá: đánh được thì đánh luôn, không thì tự qua lượt', () => {
  const good = mk([[C('y', '1')], [C('y', '2')]], C('g', '4'), { deck: [C('g', '9')] });
  const d = act(good, 'A', 'draw').state;
  assert.equal(d.drew, true);
  assert.equal(d.players[d.turn].id, 'A');
  assert.equal(play(d, 'A', d.players[0].hand[0]).ok, false, 'chỉ được đánh lá vừa bốc');
  assert.equal(play(d, 'A', d.players[0].hand.at(-1)).ok, true);
  assert.equal(act(d, 'A', 'pass').ok, true);
  const bad = mk([[C('y', '1')], [C('y', '2')]], C('g', '4'), { deck: [C('r', '9')] });
  const d2 = act(bad, 'A', 'draw').state;
  assert.equal(d2.players[d2.turn].id, 'B');
  assert.equal(act(mk([[C('y', '1')], [C('y', '2')]], C('g', '4')), 'A', 'pass').ok, false, 'chưa bốc thì không qua');
});

test('BÁO và Bắt', () => {
  const a1 = C('r', '1'), a2 = C('r', '2');
  let s = play(mk([[a1, a2], [C('r', '7'), C('y', '8'), C('y', '9')], [C('y', '3')]], C('r', '4')), 'A', a1).state;
  assert.equal(s.unannounced, 'A');
  assert.equal(act(s, 'A', 'bat', { target: 'A' }).ok, false, 'không tự bắt mình');
  const baoed = act(s, 'A', 'bao').state;
  assert.equal(baoed.unannounced, null);
  assert.equal(act(baoed, 'C', 'bat', { target: 'A' }).ok, false, 'đã báo rồi thì không bắt được');
  const caught = act(s, 'C', 'bat', { target: 'A' }).state;
  assert.equal(caught.players[0].hand.length, 3);
  assert.equal(caught.unannounced, null);
  const moved = play(s, 'B', s.players[1].hand[0]).state; // người kế đã đi
  assert.equal(moved.unannounced, null);
  assert.equal(act(moved, 'C', 'bat', { target: 'A' }).ok, false);
});

test('hết bài thì thắng, chồng bài hết thì trộn lại', () => {
  const last = C('r', '1');
  const w = play(mk([[last], [C('y', '2')]], C('r', '4')), 'A', last).state;
  assert.equal(w.winner, 'A');
  assert.equal(act(w, 'B', 'draw').ok, false);
  const discard = [C('y', '1'), C('y', '2'), C('y', '3'), C('g', '4')];
  const s = { ...mk([[C('r', '1')], [C('y', '2')]], C('g', '4'), { deck: [] }), discard };
  const d = act(s, 'A', 'draw').state;
  assert.equal(d.players[0].hand.length, 2);
  assert.equal(d.discard.length, 1);
  assert.equal(d.discard[0].v, '4');
});

test('đầu vào rác bị từ chối, viewFor không lộ bài', () => {
  const s = mk([[C('r', '1')], [C('y', '2')]], C('r', '4'));
  for (const a of [null, { type: 'play' }, { type: 'play', card: 'x' }, { type: 'play', card: 99999 }, { type: 'zz' }, { type: 'bat' }]) {
    assert.equal(apply(s, 'A', a).ok, false, JSON.stringify(a));
  }
  const black = C('k', 'doi');
  assert.equal(play(mk([[black, C('r', '1')], [C('y', '2')]], C('r', '4')), 'A', black, 'purple').ok, false);
  const v = viewFor(s, 'B');
  assert.equal(v.me.hand.length, 1);
  assert.deepEqual(v.others, [{ id: 'A', count: 1 }]);
  assert.equal(JSON.stringify(v).includes('"deck"'), false);
  assert.equal(viewFor(s, 'Z'), null);
});

test('C1: lá vừa bốc chỉ chủ nhân biết', async () => {
  const { viewFor: vf } = await import('../sacbai/engine.js');
  const s = act(mk([[C('y', '1')], [C('y', '2')]], C('g', '4'), { deck: [C('g', '9')] }), 'A', 'draw').state;
  assert.equal(vf(s, 'B').drawnId, null);
  assert.equal(vf(s, 'A').drawnId, s.drawnId);
});

test('I1: forceSkip – bốc phạt / qua / bốc 1 rồi chuyển lượt', async () => {
  const { forceSkip } = await import('../sacbai/engine.js');
  const pen = forceSkip(mk([[C('y', '1')], [C('y', '2')]], C('g', '4'), { penalty: { n: 4, kind: '+2' } }));
  assert.equal(pen.players[0].hand.length, 5);
  assert.equal(pen.penalty, null);
  assert.equal(pen.turn, 1);
  const drew = forceSkip(act(mk([[C('y', '1')], [C('y', '2')]], C('g', '4'), { deck: [C('g', '9')] }), 'A', 'draw').state);
  assert.equal(drew.turn, 1);
  assert.equal(drew.players[0].hand.length, 2);
  const plain = forceSkip(mk([[C('g', '1')], [C('y', '2')]], C('g', '4'), { deck: [C('g', '9')] }));
  assert.equal(plain.turn, 1, 'kể cả bốc được lá đánh được vẫn chuyển lượt');
  assert.equal(plain.players[0].hand.length, 2);
});

test('Đảo chiều: vòng đánh quay ngược, Chặn theo chiều mới; 2 người thì như Chặn', () => {
  const ids = ['A', 'B', 'C', 'D'];
  const dao = { c: 'r', v: 'dao', id: 901 }, dao2 = { c: 'r', v: 'dao', id: 902 }, chan = { c: 'r', v: 'chan', id: 903 };
  const base = (n) => ({ ...start(ids.slice(0, n)), color: 'r', turn: 0, discard: [{ c: 'r', v: '5', id: 900 }] });
  let s = base(4);
  s.players[0].hand.push(dao); s.players[3].hand.push(chan); s.players[1].hand.push(dao2);
  s = apply(s, 'A', { type: 'play', card: 901 }).state;
  assert.equal(viewFor(s, 'B').turn, 'D');
  assert.equal(viewFor(s, 'B').dir, -1);
  s = apply(s, 'D', { type: 'play', card: 903 }).state;
  assert.equal(viewFor(s, 'B').turn, 'B', 'Chặn bỏ qua C (người kế theo chiều ngược)');
  s = apply(s, 'B', { type: 'play', card: 902 }).state;
  assert.equal(viewFor(s, 'B').turn, 'C', 'đảo lần nữa thì về chiều cũ');
  const two = base(2);
  two.players[0].hand.push(dao);
  assert.equal(viewFor(apply(two, 'A', { type: 'play', card: 901 }).state, 'A').turn, 'A');
});
