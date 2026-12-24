import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { initialBoard, legalMoves, inCheck, start, apply, viewFor } from '../covua/engine.js';

// Ô theo ký hiệu cờ vua: 'e4' → chỉ số mảng.
const sq = (n) => (8 - Number(n[1])) * 8 + (n.charCodeAt(0) - 97);
const board = (map) => { const b = Array(64).fill(null); for (const [k, p] of Object.entries(map)) b[sq(k)] = p; return b; };
const mkState = (b, extra = {}) => ({
  board: b, white: 'W', black: 'B', turn: 'w', castling: '', ep: null, half: 0, keys: [], last: null, history: [],
  undoAsk: null, drawAsk: null, winner: null, endReason: null, ...extra,
});
const id = (s) => (s.turn === 'w' ? 'W' : 'B');
// Đi một loạt nước dạng 'e2e4' / 'e7e8q', mỗi nước phải hợp lệ.
const play = (s, ...ms) => ms.reduce((st, m) => {
  const r = apply(st, id(st), { type: 'move', from: sq(m.slice(0, 2)), to: sq(m.slice(2, 4)), ...(m[4] ? { promo: m[4].toUpperCase() } : {}) });
  assert.equal(r.ok, true, `${m}: ${r.error}`);
  return r.state;
}, s);
const fresh = () => start(['W', 'B']);

test('thế cờ ban đầu: mỗi bên 20 nước', () => {
  assert.equal(legalMoves(initialBoard(), 'w', 'KQkq').length, 20);
  assert.equal(legalMoves(initialBoard(), 'b', 'KQkq').length, 20);
});

test('chiếu hết nhanh nhất (Fool\'s mate): Đen thắng', () => {
  const s = play(fresh(), 'f2f3', 'e7e5', 'g2g4', 'd8h4');
  assert.equal(s.winner, 'B');
  assert.equal(s.endReason, 'chieu-het');
});

test('không được đi nước để vua mình bị chiếu (quân bị ghim)', () => {
  const b = board({ e1: 'wK', e2: 'wR', e8: 'bR', a8: 'bK' });
  assert.ok(legalMoves(b, 'w').filter((m) => m.from === sq('e2')).every((m) => m.to % 8 === 4));
});

test('nhập thành hai cánh, xe nhảy qua vua, mất quyền sau khi vua đi', () => {
  const b = board({ e1: 'wK', a1: 'wR', h1: 'wR', e8: 'bK' });
  const ks = legalMoves(b, 'w', 'KQ').filter((m) => m.from === sq('e1')).map((m) => m.to);
  assert.ok(ks.includes(sq('g1')) && ks.includes(sq('c1')));
  let s = play(mkState(b, { castling: 'KQ' }), 'e1g1');
  assert.equal(s.board[sq('f1')], 'wR');
  assert.equal(s.board[sq('h1')], null);
  assert.equal(s.castling, '');
});

test('không nhập thành khi đang bị chiếu, đi qua ô bị khống chế, hoặc ô giữa có quân', () => {
  const kings = { e1: 'wK', a1: 'wR', h1: 'wR', a8: 'bK' };
  const castles = (b) => legalMoves(b, 'w', 'KQ').filter((m) => m.from === sq('e1') && Math.abs(m.to - m.from) === 2).length;
  assert.equal(castles(board({ ...kings, e8: 'bR' })), 0); // đang bị chiếu
  assert.equal(castles(board({ ...kings, f8: 'bR' })), 1); // f1 bị khống chế → chỉ còn cánh hậu
  assert.equal(castles(board({ ...kings, b1: 'wN' })), 1); // b1 có quân → chỉ còn cánh vua
});

test('xe bị ăn ở góc thì mất quyền nhập thành cánh đó', () => {
  const s = play(mkState(board({ e1: 'wK', h1: 'wR', e8: 'bK', h8: 'bR' }), { castling: 'Kk' }), 'h1h8');
  assert.equal(s.castling, '');
});

test('bắt tốt qua đường: chỉ ngay nước sau, tốt bị bắt biến mất', () => {
  let s = play(fresh(), 'e2e4', 'a7a6', 'e4e5', 'd7d5');
  assert.equal(s.ep, sq('d6'));
  const after = play(s, 'e5d6');
  assert.equal(after.board[sq('d5')], null);
  assert.equal(after.board[sq('d6')], 'wP');
  const late = play(s, 'a2a3', 'h7h6');
  assert.ok(!legalMoves(late.board, 'w', late.castling, late.ep).some((m) => m.to === sq('d6')));
});

test('phong cấp: phải chọn quân, chọn Mã được', () => {
  const s = mkState(board({ a7: 'wP', e1: 'wK', h8: 'bK' }));
  const r = apply(s, 'W', { type: 'move', from: sq('a7'), to: sq('a8') });
  assert.equal(r.ok, false);
  assert.equal(play(s, 'a7a8n').board[sq('a8')], 'wN');
  assert.equal(apply(s, 'W', { type: 'move', from: sq('a7'), to: sq('a8'), promo: 'K' }).ok, false);
});

test('hết nước mà không bị chiếu → hoà, không ai thắng', () => {
  const s = play(mkState(board({ a8: 'bK', c6: 'wK', b1: 'wQ' })), 'b1b6');
  assert.deepEqual(s.winner, []);
  assert.equal(s.endReason, 'het-nuoc');
});

test('thiếu quân: vua + tượng đối vua → hoà', () => {
  const t = play(mkState(board({ e1: 'wK', c1: 'wB', e8: 'bK', b2: 'bR' })), 'c1b2');
  assert.deepEqual(t.winner, []);
  assert.equal(t.endReason, 'thieu-quan');
});

test('lặp lại thế cờ 3 lần → hoà', () => {
  const s = play(fresh(), 'g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8');
  assert.deepEqual(s.winner, []);
  assert.equal(s.endReason, 'lap-3');
});

test('50 nước không ăn quân, không đi tốt → hoà', () => {
  const s = mkState(board({ a1: 'wK', h8: 'bK', d4: 'wR', e5: 'bR' }), { half: 99 });
  const r = play(s, 'd4d3');
  assert.deepEqual(r.winner, []);
  assert.equal(r.endReason, '50-nuoc');
});

test('xin hoà: đối thủ đồng ý thì hoà, từ chối thì đi tiếp; đang chờ thì không đi được', () => {
  let s = apply(fresh(), 'W', { type: 'draw-ask' }).state;
  assert.deepEqual(viewFor(s, 'W').waitingOn, ['B']);
  assert.equal(apply(s, 'W', { type: 'move', from: sq('e2'), to: sq('e4') }).ok, false);
  assert.equal(apply(s, 'W', { type: 'draw-yes' }).ok, false);
  assert.equal(apply(s, 'B', { type: 'draw-no' }).state.drawAsk, null);
  const d = apply(s, 'B', { type: 'draw-yes' }).state;
  assert.deepEqual(d.winner, []);
});

test('đầu hàng: đối thủ thắng', () => {
  const s = apply(fresh(), 'W', { type: 'resign' }).state;
  assert.equal(s.winner, 'B');
  assert.equal(s.endReason, 'dau-hang');
});

test('xin đi lại trả về đúng thế cờ trước, kể cả quyền nhập thành và bộ đếm lặp', () => {
  const s0 = play(fresh(), 'e2e4', 'e7e5');
  const s1 = play(s0, 'e1e2');
  const asked = apply(s1, 'W', { type: 'undo-ask' }).state;
  const back = apply(asked, 'B', { type: 'undo-yes' }).state;
  assert.deepEqual(back.board, s0.board);
  assert.equal(back.castling, 'KQkq');
  assert.equal(back.keys.length, s0.keys.length);
});

test('người xem không đi được, sai lượt bị từ chối', () => {
  assert.equal(apply(fresh(), 'X', { type: 'move', from: sq('e2'), to: sq('e4') }).ok, false);
  assert.equal(apply(fresh(), 'B', { type: 'move', from: sq('e7'), to: sq('e5') }).ok, false);
});

test('đổi màu giữa các ván', () => {
  assert.equal(start(['A', 'B'], { round: 1 }).white, 'B');
});

test('chiếu: view báo check', () => {
  const s = mkState(board({ e1: 'wK', e8: 'bR', a8: 'bK' }));
  assert.equal(inCheck(s.board, 'w'), true);
  assert.equal(viewFor(s, 'W').check, true);
});

// Perft: đếm số thế cờ sau đúng n nước, so với số chuẩn đã công bố (bắt lỗi sinh nước: nhập thành, qua đường, phong cấp).
const fromFen = (fen) => {
  const [rows, turn, cas, ep] = fen.split(' ');
  const b = rows.split('/').flatMap((r) => [...r].flatMap((ch) => (/\d/.test(ch) ? Array(+ch).fill(null)
    : [(ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase()])));
  return mkState(b, { turn, castling: cas === '-' ? '' : cas, ep: ep === '-' ? null : sq(ep) });
};
const perft = (s, n) => {
  const moves = legalMoves(s.board, s.turn, s.castling, s.ep);
  if (n === 1) return moves.length;
  return moves.reduce((t, m) => t + perft(apply(s, id(s), { type: 'move', ...m }).state, n - 1), 0);
};

test('perft thế ban đầu độ sâu 3 = 8902', () => assert.equal(perft(fresh(), 3), 8902));
test('perft "Kiwipete" độ sâu 2 = 2039', () => {
  assert.equal(perft(fromFen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -'), 2), 2039);
});
test('perft thế 3 (qua đường, ghim ngang) độ sâu 4 = 43238', () => {
  assert.equal(perft(fromFen('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -'), 4), 43238);
});

test('đủ ảnh 12 quân đã xuất', () => {
  for (const p of new Set(initialBoard().filter(Boolean))) assert.ok(existsSync(new URL(`../covua/hinh/${p}.webp`, import.meta.url)), `thiếu ${p}.webp, chạy covua/ve/quan.py bằng Blender`);
});
