// Bot đơn giản cho Sâm Lốc: không báo Sâm; liệt kê mọi bộ lấy được, đánh bộ hợp luật nhỏ nhất (đi trước: xả lá nhỏ nhất kèm bộ dài nhất).
import { classify, playError } from './engine.js';

const rankOf = (c) => c >> 2;
const subsets = (a, k) => (k === 0 ? [[]] : a.flatMap((x, i) => subsets(a.slice(i + 1), k - 1).map((s) => [x, ...s])));
const LOW = [11, 12, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; // A 2 3 … K

export function combos(hand) {
  const g = Array.from({ length: 13 }, (_, r) => hand.filter((c) => rankOf(c) === r));
  const out = hand.map((c) => [c]);
  for (const grp of g) for (let k = 2; k <= grp.length; k++) out.push(...subsets(grp, k));
  // Sảnh: lấy 1 lá mỗi số trên mọi đoạn liên tiếp (thứ tự thường 3…A và thứ tự A 2 3 … K); classify lọc đoạn sai.
  const runs = (order) => {
    for (let a = 0; a < order.length; a++) for (let b = a + 2; b < order.length && order.slice(a, b + 1).every((r) => g[r].length); b++) {
      out.push(order.slice(a, b + 1).map((r) => g[r][0]));
    }
  };
  runs([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  runs(LOW);
  return out.filter((x) => classify(x));
}

export function botAction(v) {
  if (v.waitingOn?.includes(v.me.id)) return { type: 'sam', yes: false };
  const hand = v.me.hand;
  const cur = v.trick && classify(v.trick.cards);
  const ok = combos(hand).filter((cards) => !playError(hand, cards, cur)).map(classify);
  if (!ok.length) return { type: 'pass' };
  ok.sort(cur
    ? (a, b) => (a.type === 'quad') - (b.type === 'quad') || a.top - b.top
    : (a, b) => rankOf(a.cards[0]) - rankOf(b.cards[0]) || b.len - a.len);
  return { type: 'play', cards: ok[0].cards };
}
