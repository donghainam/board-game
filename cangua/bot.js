// Bot đơn giản cho Cờ Cá Ngựa: chỉ nhìn đúng góc nhìn (view) của nó, trả về 1 hành động hợp lệ.
// Gieo; rồi ưu tiên: đá ngựa đối thủ > xuất ngựa > đi con đã chạy xa nhất.
import { absSquare, DOOR } from './engine.js';

export function botAction(v) {
  if (v.roll === null) return { type: 'roll' };
  const me = v.players.find((p) => p.id === v.me);
  const foes = new Set(v.players.filter((p) => p !== me)
    .flatMap((p) => p.horses.filter((x) => x >= 0 && x <= DOOR).map((x) => absSquare(p.color, x))));
  const kicks = (h) => { // ô tới (chỉ tính trên đường chạy) có ngựa đối thủ không
    const pos = me.horses[h];
    const to = pos === -1 ? 0 : pos + v.roll;
    return pos < DOOR && to <= DOOR && foes.has(absSquare(me.color, to));
  };
  const key = (h) => (kicks(h) ? 2000 : 0) + (me.horses[h] === -1 ? 999 : me.horses[h]);
  const pick = [...v.movable].sort((a, b) => key(b) - key(a))[0];
  return { type: 'move', horse: pick };
}
