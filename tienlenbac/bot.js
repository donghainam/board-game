// Bot đơn giản cho Tiến Lên miền Bắc: chỉ nhìn góc nhìn (view) của nó.
// Liệt kê mọi bộ lấy được từ bài trên tay, giữ bộ hợp luật (playError của engine), đánh bộ nhỏ nhất; chặt bằng tứ quý sau cùng.
import { classify, playError } from './engine.js';

const rankOf = (c) => c >> 2;

const subsets = (a, k) => (k === 0 ? [[]] : a.flatMap((x, i) => subsets(a.slice(i + 1), k - 1).map((s) => [x, ...s])));

export function combos(hand) {
  const out = hand.map((c) => [c]);
  const byRank = Array.from({ length: 13 }, (_, r) => hand.filter((c) => rankOf(c) === r));
  for (const g of byRank) for (let k = 2; k <= g.length; k++) out.push(...subsets(g, k));
  for (let suit = 0; suit < 4; suit++) { // sảnh đồng chất: mọi đoạn liên tiếp từ 3 lá
    const has = (r) => hand.includes(r * 4 + suit);
    for (let a = 0; a < 12; a++) for (let b = a + 2; b < 12 && [...Array(b - a + 1)].every((_, i) => has(a + i)); b++) {
      out.push(Array.from({ length: b - a + 1 }, (_, i) => (a + i) * 4 + suit));
    }
  }
  return out;
}

export function botAction(v) {
  const hand = v.me.hand;
  const cur = v.trick && classify(v.trick.cards);
  const ok = combos(hand).filter((cards) => !playError(hand, cards, cur, v.mustInclude)).map((cards) => classify(cards));
  if (!ok.length) return { type: 'pass' }; // không chặn được, hoặc đi trước mà chỉ còn 1 heo (stuck)
  ok.sort(cur
    ? (a, b) => (a.type === 'quad') - (b.type === 'quad') || a.top - b.top
    : (a, b) => rankOf(a.cards[0]) - rankOf(b.cards[0]) || b.len - a.len); // đi trước: xả lá nhỏ nhất kèm cả bộ dài nhất của nó
  return { type: 'play', cards: ok[0].cards };
}
