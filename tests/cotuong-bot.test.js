import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, apply, viewFor, legalMoves } from '../cotuong/engine.js';
import { botAction, OPENINGS } from '../cotuong/bot.js';

const seeded = (n) => () => ((n = (n * 16807) % 2147483647) / 2147483647);
const at = (r, c) => r * 9 + c;
const board = (...ps) => { const b = Array(90).fill(null); ps.forEach(([p, r, c]) => (b[at(r, c)] = p)); return b; };
const mkState = (b, turn = 'r') => ({ board: b, red: 'R', black: 'B', turn, last: null, history: [], undoAsk: null, drawAsk: null, winner: null, endReason: null });

// Cờ tướng không có luật hoà, 2 bot có thể đi mãi: chỉ kiểm nước nào cũng hợp lệ; khai cuộc ngẫu nhiên để mỗi ván một khác.
test('toàn bot: mọi nước bot chọn đều hợp lệ', () => {
  let ended = 0;
  for (let g = 0; g < 20; g++) {
    const rng = seeded(g + 1);
    let s = start(['R', 'B']);
    for (let k = 0; k < 6 && !s.winner; k++) {
      const ms = legalMoves(s.board, s.turn);
      s = apply(s, viewFor(s, 'R').turn, { type: 'move', ...ms[Math.floor(rng() * ms.length)] }).state;
    }
    for (let steps = 0; !s.winner && steps < 300; steps++) {
      const actor = viewFor(s, 'R').turn;
      const r = apply(s, actor, botAction(viewFor(s, actor), 'Dễ', rng)); // Dễ: nhìn 1 nước, chạy nhanh
      assert.equal(r.ok, true, `ván ${g}, nước ${steps}: ${r.error}`);
      s = r.state;
    }
    if (s.winner) ended++;
  }
  assert.ok(ended > 0, 'phải có ván kết thúc bằng chiếu bí / hết nước');
});

test('bot chiếu bí khi có thể, ăn quân không bị ăn lại, đồng ý cho đi lại', () => {
  // Xe đỏ giữ hàng 1, còn nước thắng ngay: bot phải chọn nước thắng, không phải nước chiếu thường.
  const mate = mkState(board(['bK', 0, 4], ['rR', 1, 8], ['rR', 5, 0], ['rK', 9, 3]));
  const m = botAction(viewFor(mate, 'R'));
  assert.equal(apply(mate, 'R', m).state.winner, 'R'); // chiếu bí hoặc làm đối thủ hết nước: luật repo đều tính thắng
  // Pháo đỏ ăn xe đen không ai bảo vệ.
  const grab = mkState(board(['bK', 0, 3], ['bR', 2, 8], ['rC', 6, 8], ['rP', 4, 8], ['rK', 9, 4]));
  assert.deepEqual(botAction(viewFor(grab, 'R')), { type: 'move', from: at(6, 8), to: at(2, 8) });
  const ask = { ...mkState(board(['bK', 0, 3], ['rK', 9, 4]), 'r'), undoAsk: 'B' };
  assert.deepEqual(botAction(viewFor(ask, 'R')), { type: 'undo-yes' });
});

test('sổ khai cuộc: mọi nước đều hợp lệ', () => {
  for (const o of OPENINGS) {
    let s = start(['R', 'B']);
    for (const m of o.moves) {
      const r = apply(s, s.turn === 'r' ? 'R' : 'B', { type: 'move', ...m });
      assert.equal(r.ok, true, `${o.name}: ${r.error}`);
      s = r.state;
    }
  }
});

test('Khó: không ăn quân bị ăn lại lỗ (Xe ăn Tốt có Mã giữ)', () => {
  // Xe đỏ có thể ăn Tốt đen (4,4) nhưng Mã đen (2,3) giữ ô đó → Xe ăn là mất Xe đổi Tốt.
  const s = mkState(board(['bK', 0, 4], ['bN', 2, 3], ['bP', 4, 4], ['rR', 7, 4], ['rK', 9, 3]));
  const m = botAction(viewFor(s, 'R'), 'Khó');
  assert.notEqual(m.to, at(4, 4));
});

test('bot từ chối xin hoà, dù đang tới lượt ai', () => {
  const b = board(['bK', 0, 3], ['rK', 9, 4]);
  for (const turn of ['r', 'b']) assert.deepEqual(botAction(viewFor({ ...mkState(b, turn), drawAsk: 'B' }, 'R')), { type: 'draw-no' });
});
