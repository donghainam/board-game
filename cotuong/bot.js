// Bot đơn giản cho Cờ tướng: chỉ nhìn đúng góc nhìn (view) của nó, trả về 1 hành động hợp lệ.
// Nhìn trước 1 nước: thắng ngay được thì đi; còn lại chọn nước được lời nhất = quân ăn được
// trừ quân đắt nhất của mình mà đối thủ ăn được ngay sau đó. Người chơi xin đi lại thì bot luôn đồng ý.
import { legalMoves, inCheck } from './engine.js';

const VALUE = { K: 0, R: 9, C: 4.5, N: 4, B: 2, A: 2, P: 1 };
const crossed = (p, i) => (p[0] === 'r' ? i < 45 : i >= 45); // tốt qua sông
const worth = (p, i) => (p[1] === 'P' && crossed(p, i) ? 2 : VALUE[p[1]]);

// Phá thế hoà điểm theo bàn cờ + nước đi, để bot không đi đi lại lại một nước khi các nước ngang điểm.
function tiebreak(board, m) {
  let h = m.from * 131 + m.to * 31;
  for (let i = 0; i < 90; i++) if (board[i]) h = (h * 33 + i + board[i].charCodeAt(1)) % 1000003;
  return (h % 1000) / 10000;
}

export function botAction(v) {
  if (v.undoAsk && v.undoAsk !== v.turn) return { type: 'undo-yes' }; // đối thủ (người vừa đi) xin đi lại
  const me = v.myColor, foe = me === 'r' ? 'b' : 'r';
  let best = null, bestScore = -Infinity;
  for (const m of legalMoves(v.board, me)) {
    const b = v.board.slice();
    const taken = b[m.to];
    b[m.to] = b[m.from]; b[m.from] = null;
    const replies = legalMoves(b, foe);
    let score;
    if (!replies.length) score = 1000; // chiếu bí / đối thủ hết nước
    else {
      // Lỗ = quân đắt nhất của mình đối thủ ăn được ngay sau nước này (không tính chuyện ăn lại).
      const loss = Math.max(0, ...replies.map((r) => (b[r.to] ? worth(b[r.to], r.to) : 0)));
      score = (taken ? worth(taken, m.to) : 0) - loss + (inCheck(b, foe) ? 0.3 : 0);
      if (b[m.to][1] === 'P') score += 0.05; // khuyến khích đẩy tốt
    }
    score += tiebreak(v.board, m);
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return { type: 'move', ...best };
}
