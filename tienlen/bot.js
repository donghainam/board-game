// Bot đơn giản cho Tiến Lên: chỉ nhìn đúng góc nhìn (view) của nó, trả về 1 hành động hợp lệ.
// Đi trước: đánh cả nhóm lá nhỏ nhất (rác / đôi / sám / tứ quý). Chặn: bộ nhỏ nhất chặn được, cùng loại trước rồi mới chặt; không có thì bỏ lượt.
import { classify, canBeat } from './engine.js';

const rankOf = (c) => c >> 2;

// Các bộ (type, len) lấy được từ bài trên tay: lá nhỏ nhất cho phần dưới, thử mọi lá cho lá cao nhất (lá quyết định to nhỏ).
function gen(hand, type, len) {
  const g = Array.from({ length: 13 }, () => []);
  hand.forEach((c) => g[rankOf(c)].push(c)); // hand đã sắp tăng dần → mỗi nhóm cũng tăng dần
  const out = [];
  if (type === 'single') return hand.map((c) => [c]);
  if (type === 'pair' || type === 'triple' || type === 'quad') {
    for (const grp of g) for (let k = len - 1; k < grp.length; k++) out.push([...grp.slice(0, len - 1), grp[k]]);
    return out;
  }
  const per = type === 'pairseq' ? 2 : 1; // sảnh: 1 lá mỗi số; đôi thông: 2 lá mỗi số
  for (let r = 0; r + len <= 12; r++) { // không có heo (rank 12)
    const ranks = Array.from({ length: len }, (_, i) => r + i);
    if (!ranks.every((x) => g[x].length >= per)) continue;
    const base = ranks.slice(0, -1).flatMap((x) => g[x].slice(0, per));
    const top = g[r + len - 1];
    for (let k = per - 1; k < top.length; k++) out.push([...base, ...top.slice(0, per - 1), top[k]]);
  }
  return out;
}

export function botAction(v) {
  const hand = v.me.hand;
  if (!v.trick) return { type: 'play', cards: hand.filter((c) => rankOf(c) === rankOf(hand[0])) }; // lá nhỏ nhất luôn chứa mustInclude
  const cur = classify(v.trick.cards);
  const cands = [[cur.type, cur.len], ['quad', 4], ['pairseq', 3], ['pairseq', 4]]
    .flatMap(([t, l]) => gen(hand, t, l))
    .map((cards) => ({ cards, combo: classify(cards) }))
    .filter((x) => canBeat(x.combo, cur))
    .sort((a, b) => (a.combo.type !== cur.type) - (b.combo.type !== cur.type) || a.combo.top - b.combo.top);
  return cands.length ? { type: 'play', cards: cands[0].cards } : { type: 'pass' };
}
