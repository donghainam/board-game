// Bot đơn giản cho Tấn: mở tấn bằng lá thường nhỏ nhất; đỡ bằng lá nhỏ nhất đỡ được (lá thường trước, chủ sau), không có thì bốc;
// tấn thêm lá thường nhỏ nhất cùng số với bàn, không có thì Xong. Không bao giờ tấn thêm bằng chủ.
import { beats } from './engine.js';

const rankOf = (c) => c >> 2;

export function botAction(v) {
  const me = v.me.id, hand = v.me.hand, trump = v.trump;
  const byValue = (a, b) => ((a & 3) === trump) - ((b & 3) === trump) || rankOf(a) - rankOf(b); // lá thường trước, nhỏ trước
  const sorted = [...hand].sort(byValue);
  if (v.turn === me && !v.bout.length) return { type: 'attack', card: sorted[0] };
  const open = v.bout.find((x) => x.d === null);
  if (v.turn === me && open) {
    const d = sorted.find((c) => beats(c, open.a, trump));
    return d === undefined ? { type: 'take' } : { type: 'defend', card: d };
  }
  const ranks = new Set(v.bout.flatMap((x) => [x.a, x.d]).filter((c) => c !== null).map(rankOf));
  const add = sorted.find((c) => (c & 3) !== trump && ranks.has(rankOf(c)));
  return add === undefined ? { type: 'done' } : { type: 'attack', card: add };
}
