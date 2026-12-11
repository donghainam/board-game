// Gợi ý chọn bài (ANam chốt) cho các game đánh theo bộ (Tiến Lên, Sâm Lốc). Lá bài = số 0..51, rank = c>>2.
// Chỉ dùng ở lần chạm đầu tiên (chưa chọn lá nào); sau đó chạm từng lá như cũ để người chơi tự sửa.
// - Đi trước: rút bộ cùng số lớn nhất có lá vừa chạm mà đánh được (cả nhóm, hoặc đôi cùng màu ở miền Bắc);
//   không có thì rút sảnh dài nhất có lá đó (miền Bắc: sảnh đồng chất).
// - Đang chặn: rút bộ nhỏ nhất có lá vừa chạm mà chặn được: cùng số lá với bộ trên bàn trước, không có mới tới bộ chặt (4, 6, 8 lá).
// Không có gợi ý hợp lệ thì chỉ chọn đúng lá vừa chạm.
// err(cards): lý do không đánh được (null = được) — dùng đúng hàm kiểm tra của engine. classify(cards).top: to nhỏ của bộ.

const subsets = (a, k) => (k === 0 ? [[]] : a.flatMap((x, i) => subsets(a.slice(i + 1), k - 1).map((s) => [x, ...s])));

// So từng phần tử, phần tử đầu khác nhau quyết định.
const less = (a, b) => { const i = a.findIndex((v, j) => v !== b[j]); return i >= 0 && a[i] < b[i]; };

// Sảnh dài nhất có lá c mà đánh được. Mỗi số lấy 1 lá (số của c thì lấy c): thử lá cùng chất với c (sảnh đồng chất,
// Tiến Lên miền Bắc) và lá nhỏ nhất mỗi số (sảnh trộn chất); thứ tự số thường 3…2 và thứ tự A 2 3 … K (Sâm Lốc: A-2-3).
// classify của từng game quyết định sảnh nào hợp lệ. Bằng số lá thì lấy sảnh nhỏ hơn.
const ORDERS = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], [11, 12, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]];
// must: lá thứ hai bắt buộc có trong sảnh (mặc định chỉ cần c).
function longestRun(hand, c, err, classify, must = c) {
  let best = null;
  for (const pick of [(r) => hand.find((x) => x >> 2 === r && (x & 3) === (c & 3)), (r) => hand.find((x) => x >> 2 === r)]) {
    const at = (r) => (r === c >> 2 ? c : r === must >> 2 ? must : pick(r));
    for (const order of ORDERS) {
      const i = order.indexOf(c >> 2), j = order.indexOf(must >> 2);
      let a = i, b = i; // đoạn liên tiếp lớn nhất quanh c mà số nào cũng có lá
      while (a > 0 && at(order[a - 1]) !== undefined) a--;
      while (b < order.length - 1 && at(order[b + 1]) !== undefined) b++;
      for (let x = a; x <= Math.min(i, j); x++) for (let y = Math.max(i, j, x + 2); y <= b; y++) {
        const run = order.slice(x, y + 1).map(at);
        if (err(run) || classify(run)?.type !== 'straight') continue;
        const key = [-run.length, run.reduce((u, v) => u + v, 0)];
        if (!best || less(key, best.key)) best = { run, key };
      }
    }
  }
  return best && best.run.sort((u, v) => u - v);
}

// Đang chọn đúng 1 lá (vd bỏ bớt 1 lá của đôi vừa gợi ý) rồi chạm lá khác số: rút sảnh dài nhất có cả 2 lá. null = không có.
export const suggestRun = (hand, picked, c, err, classify) => (picked >> 2 === c >> 2 ? null : longestRun(hand, c, err, classify, picked));

export function suggest(hand, c, trickCards, err, classify) {
  if (!trickCards) {
    const others = hand.filter((x) => x >> 2 === c >> 2 && x !== c);
    for (let k = others.length; k >= 1; k--) { // nhóm to nhất trước; nhóm không đánh được (vd đôi 1 đỏ 1 đen) thì thử nhóm nhỏ hơn
      const set = subsets(others, k).map((sub) => [c, ...sub]).find((g) => !err(g));
      if (set) return set.sort((a, b) => a - b);
    }
    return longestRun(hand, c, err, classify) || [c];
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
