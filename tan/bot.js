// Bot đơn giản cho Tấn: mở tấn bằng lá thường nhỏ nhất; đỡ bằng lá nhỏ nhất đỡ được (lá thường trước, chủ sau), không có thì bốc;
// tấn thêm lá thường nhỏ nhất cùng số với bàn, không có thì Xong. Không bao giờ tấn thêm bằng chủ.
// Hết chồng bài thì 1/10 lần mở tấn bằng lá bất kỳ: lúc nào cũng lá nhỏ nhất thì 3 người có thể chuyền nhau mãi mấy lá, ván không dứt.
import { beats } from './engine.js';

const rankOf = (c) => c >> 2;

export function botAction(v, _level, rng = Math.random) {
  const me = v.me.id, hand = v.me.hand, trump = v.trump;
  const byValue = (a, b) => ((a & 3) === trump) - ((b & 3) === trump) || rankOf(a) - rankOf(b); // lá thường trước, nhỏ trước
  const sorted = [...hand].sort(byValue);
  if (v.turn === me && !v.bout.length) return { type: 'attack', card: sorted[!v.deckCount && rng() < 0.1 ? Math.floor(rng() * sorted.length) : 0] };
  const open = v.bout.find((x) => x.d === null);
  if (v.turn === me && open) {
    const d = sorted.find((c) => beats(c, open.a, trump));
    return d === undefined ? { type: 'take' } : { type: 'defend', card: d };
  }
  const ranks = new Set(v.bout.flatMap((x) => [x.a, x.d]).filter((c) => c !== null).map(rankOf));
  const add = sorted.find((c) => (c & 3) !== trump && ranks.has(rankOf(c)));
  return add === undefined ? { type: 'done' } : { type: 'attack', card: add };
}
