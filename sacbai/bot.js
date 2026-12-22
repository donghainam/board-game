// Bot đơn giản cho UNO: chỉ nhìn đúng góc nhìn (view) của nó, trả về 1 hành động hợp lệ.
// Còn 1 lá thì hô UNO ngay; đang bị phạt (chơi cộng dồn) thì chặn bằng lá cùng loại nếu có, không thì bốc phạt; còn lại đánh lá màu trước, lá đen sau, hết cách mới bốc.
import { COLORS, canPlay } from './engine.js';

export function botAction(v) {
  const me = v.me;
  if (v.unannounced === me.id) return { type: 'bao' };
  const ok = (c) => canPlay({ penalty: v.penalty, color: v.color, discard: [v.top] }, c, me.hand);
  const hand = v.drew ? me.hand.filter((c) => c.id === v.drawnId) : me.hand;
  const card = hand.filter(ok).sort((a, b) => (a.c === 'k') - (b.c === 'k'))[0];
  if (!card) return { type: v.drew ? 'pass' : 'draw' };
  if (card.c !== 'k') return { type: 'play', card: card.id };
  // Lá đen: chọn màu có nhiều lá nhất trên tay.
  const color = COLORS.map((c) => [c, me.hand.filter((x) => x.c === c).length]).sort((a, b) => b[1] - a[1])[0][0];
  return { type: 'play', card: card.id, color };
}
