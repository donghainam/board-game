// Bot đơn giản cho Cờ Vua: chỉ nhìn đúng góc nhìn (view) của nó, trả về 1 hành động hợp lệ.
// Có lời xin thì: cho đi lại, không nhận hoà. Đi: chiếu hết được thì chiếu, không thì ăn quân giá nhất, không thì đi ngẫu nhiên.
import { legalMoves, makeMove, inCheck } from './engine.js';

const VALUE = { P: 1, N: 3, B: 3, R: 5, Q: 9 };

export function botAction(v, rng = Math.random) {
  if (v.undoAsk && v.undoAsk !== v.me) return { type: 'undo-yes' };
  if (v.drawAsk && v.drawAsk !== v.me) return { type: 'draw-no' };
  const foe = v.myColor === 'w' ? 'b' : 'w';
  const moves = legalMoves(v.board, v.myColor, v.castling, v.ep).filter((m) => !m.promo || m.promo === 'Q');
  const mate = moves.find((m) => {
    const b = makeMove(v.board, m);
    const ep = v.board[m.from][1] === 'P' && Math.abs(m.to - m.from) === 16 ? (m.from + m.to) / 2 : null;
    return inCheck(b, foe) && !legalMoves(b, foe, '', ep).length; // nhập thành không cứu được vua đang bị chiếu
  });
  const gain = (m) => VALUE[v.board[m.to]?.[1]] || 0;
  const best = Math.max(...moves.map(gain));
  const pool = mate ? [mate] : moves.filter((m) => gain(m) === best);
  return { type: 'move', ...pool[Math.floor(rng() * pool.length)] };
}
