// Gợi ý chọn bài (ANam chốt) cho các game đánh theo bộ (Tiến Lên, Sâm Lốc). Lá bài = số 0..51, rank = c>>2.
// Chỉ dùng ở lần chạm đầu tiên (chưa chọn lá nào); sau đó chạm từng lá như cũ để người chơi tự sửa.
// - Đi trước: rút cả nhóm cùng số với lá vừa chạm (đôi / sám / tứ quý), nếu nhóm đó đánh được.
// - Đang chặn: rút bộ nhỏ nhất có lá vừa chạm mà chặn được: cùng số lá với bộ trên bàn trước, không có mới tới bộ chặt (4, 6, 8 lá).
// Không có gợi ý hợp lệ thì chỉ chọn đúng lá vừa chạm.
// err(cards): lý do không đánh được (null = được) — dùng đúng hàm kiểm tra của engine. classify(cards).top: to nhỏ của bộ.

const subsets = (a, k) => (k === 0 ? [[]] : a.flatMap((x, i) => subsets(a.slice(i + 1), k - 1).map((s) => [x, ...s])));

// So từng phần tử, phần tử đầu khác nhau quyết định.
const less = (a, b) => { const i = a.findIndex((v, j) => v !== b[j]); return i >= 0 && a[i] < b[i]; };

export function suggest(hand, c, trickCards, err, classify) {
  if (!trickCards) {
    const group = hand.filter((x) => x >> 2 === c >> 2);
    return group.length > 1 && !err(group) ? group : [c];
  }
  const n = trickCards.length;
  const others = hand.filter((x) => x !== c);
  let best = null;
  for (const k of new Set([n, 4, 6, 8])) {
    if (k > hand.length) continue;
    for (const sub of subsets(others, k - 1)) {
      const cards = [c, ...sub];
      if (err(cards)) continue;
      const key = [k === n ? 0 : 1, classify(cards).top, cards.reduce((a, x) => a + x, 0)]; // cùng số lá trước, bộ nhỏ trước
      if (!best || less(key, best.key)) best = { cards, key };
    }
  }
  return best ? best.cards.sort((a, b) => a - b) : [c];
}
