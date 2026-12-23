// Luật Gom thú — thuần logic. ANam chốt: chơi một mình, không cần phòng; ô chồng nhiều lớp, ô bị đè thì chưa lấy được;
// lấy ô xuống khay 7 chỗ, đủ 3 con giống nhau thì biến mất; dọn hết bàn là qua cấp, đầy khay là thua; 50 cấp.
// Mỗi ván có 4 loại trợ giúp, dùng càng ít càng nhiều sao.

import { rng, shuffle } from '../shared/util.js';
import { THU } from '../noithu/engine.js'; // dùng chung 24 con vật với Nối thú
export { THU };

export const TRAY = 7;
export const HELPS = { undo: 3, out: 1, hint: 2, mix: 3 }; // hoàn tác, đưa 3 ô ra khỏi khay, gợi ý, xáo

// Hình của mỗi lớp: u, v là khoảng cách từ tâm bàn, 0 ở giữa tới 1 ở mép (bàn đối xứng trái-phải và trên-dưới).
const SHAPES = {
  vuong: () => true,
  thoi: (u, v) => u + v <= 1.15,
  cheo: (u, v) => Math.abs(u - v) <= 0.36,
  thap: (u, v) => u <= 0.36 || v <= 0.36,
  vong: (u, v) => Math.max(u, v) >= 0.55,
  no: (u, v) => v <= u + 0.2,
  cat: (u, v) => u <= v + 0.1, // đồng hồ cát
  sao: (u, v) => u <= 0.2 || v <= 0.2 || Math.abs(u - v) <= 0.2,
  dao: (u, v) => u >= 0.25 && v >= 0.25, // bốn đảo
  cua: (u, v) => Math.max(u, v) >= 0.8 || Math.max(u, v) <= 0.4, // cửa sổ
  cot: (u) => u <= 0.15 || (u >= 0.5 && u <= 0.65), // ba cột
};
// [số ô (chia hết cho 3), số lớp, số loài, hình]. Bàn rộng nhất 7×8 ô cho vừa điện thoại. Hình ghép 'a+b': các lớp xen kẽ a, b.
// Chỉ thêm vào cuối: đổi hay chèn vào giữa là hỏng ván đang dở và lệch sao của người đang chơi. Từ cấp 21 cứ 5 cấp có một cấp dễ hơn để nghỉ.
export const LEVELS = [
  [18, 2, 5, 'vuong'], [24, 2, 6, 'thoi'], [30, 3, 7, 'thap'], [36, 3, 8, 'cheo'], [42, 3, 9, 'no'],
  [48, 3, 9, 'vong'], [54, 4, 10, 'thoi'], [57, 4, 10, 'cheo'], [60, 4, 11, 'vuong'], [66, 4, 11, 'thap'],
  [69, 4, 12, 'no'], [72, 4, 12, 'vong'], [78, 5, 12, 'thoi'], [81, 5, 13, 'cheo'], [84, 5, 13, 'vuong'],
  [90, 5, 14, 'thap'], [96, 5, 14, 'no'], [102, 6, 15, 'vong'], [111, 6, 15, 'cheo'], [120, 6, 16, 'vuong'],
  [126, 7, 17, 'dao'], [120, 7, 16, 'cat'], [126, 7, 17, 'thoi+vuong'], [132, 7, 18, 'cua'], [120, 6, 15, 'sao'],
  [123, 7, 16, 'cot'], [135, 7, 18, 'no+cat'], [144, 8, 19, 'vong+thap'], [129, 7, 17, 'dao+thoi'], [129, 6, 16, 'thap'],
  [150, 7, 18, 'cua+sao'], [150, 7, 18, 'cat'], [150, 7, 18, 'vuong+dao'], [150, 7, 19, 'cheo+thoi'], [147, 6, 16, 'cot+vuong'],
  [150, 7, 18, 'sao'], [153, 7, 18, 'vong+thoi'], [156, 7, 18, 'no'], [159, 8, 19, 'dao+thap'], [150, 6, 17, 'cat+no'],
  [156, 8, 19, 'vuong'], [159, 8, 19, 'cua+cheo'], [168, 8, 19, 'thoi+sao'], [165, 7, 19, 'cot+cua'], [162, 6, 18, 'vong+dao'],
  [180, 7, 20, 'cheo'], [171, 8, 20, 'thap+vuong'], [180, 8, 21, 'sao+vong'], [180, 7, 19, 'cat+dao'], [192, 8, 21, 'vuong+thoi'],
].map(([n, layers, kinds, shape]) => ({ n, layers, kinds, shape, w: n < 30 ? 5 : n < 54 ? 6 : 7, h: n < 30 ? 5 : n < 54 ? 7 : 8 }));

// Chỗ của các ô, mỗi cấp cố định một hình. x, y tính theo nửa ô; lớp lẻ lệch nửa ô so với lớp chẵn. Ô lớp dưới đứng trước trong mảng.
export function layout(level) {
  const { n, layers, shape, w, h } = LEVELS[level], shapes = shape.split('+'), rand = rng(level + 1), out = [];
  for (let z = 0; z < layers; z++) {
    const o = z % 2, W = w - o, H = h - o, groups = []; // mỗi nhóm là các ô đối xứng nhau, thêm cả nhóm để hình luôn cân
    for (let y = 0; y < H / 2; y++) for (let x = 0; x < W / 2; x++) {
      const inside = SHAPES[shapes[z % shapes.length]](Math.abs(2 * x + 1 - W) / W, Math.abs(2 * y + 1 - H) / H);
      const at = new Map([[x, y], [W - 1 - x, y], [x, H - 1 - y], [W - 1 - x, H - 1 - y]].map((p) => [p.join(), p]));
      groups.push({ inside, at: [...at.values()] });
    }
    shuffle(groups, rand).sort((a, b) => b.inside - a.inside); // hết chỗ trong hình mới lấn ra ngoài
    const goal = Math.round((n * (z + 1)) / layers);
    for (const { at } of groups) for (const [x, y] of at) if (out.length < goal) out.push({ x: 2 * x + o, y: 2 * y + o, z });
  }
  return out;
}

// above[i]: các ô ở lớp trên đang đè lên ô i (chồng lên nhau dù chỉ một phần).
export const above = (tiles) => tiles.map((t) => tiles.flatMap((u, j) => (u.z > t.z && Math.abs(u.x - t.x) < 2 && Math.abs(u.y - t.y) < 2 ? [j] : [])));

// Chia con vật sao cho luôn có cách dọn hết: gỡ thử cả bàn theo một thứ tự hợp lệ, lấy tới đâu gán con tới đó, không để khay thử bị đầy.
// Trả { kinds: loài của từng ô, order: thứ tự gỡ đã thử }.
export function deal(level, seed) {
  const cover = above(layout(level)), n = cover.length, rand = rng(seed), kinds = Array(n).fill(-1), order = [];
  const pool = shuffle(THU.map((_, i) => i), rand).slice(0, LEVELS[level].kinds);
  let open = [], held = 0, started = 0; // open: các bộ 3 đang gom dở { kind, need }; held: số ô trong khay thử
  while (order.length < n) {
    const free = kinds.flatMap((k, i) => (k < 0 && cover[i].every((j) => kinds[j] >= 0) ? [i] : []));
    const i = free[Math.floor(rand() * free.length)], room = n - order.length;
    // Khay còn 6 ô thì phải có bộ chỉ thiếu 1, không thì ô kế tiếp làm đầy khay.
    const near = open.filter((g) => g.need === 1), canStart = held + 1 < TRAY - 1 && room > open.reduce((s, g) => s + g.need, 0);
    const pick = canStart && (!open.length || rand() < 0.55) ? null : held === TRAY - 1 ? near : open;
    let g;
    if (!pick) { g = { kind: pool[started++ % pool.length], need: 3 }; open.push(g); } else g = pick[Math.floor(rand() * pick.length)];
    kinds[i] = g.kind; order.push(i); held++;
    if (!--g.need) { open = open.filter((x) => x !== g); held -= 3; }
  }
  return { kinds, order };
}

// ---------------- Ván chơi ----------------
// on: ô còn trên bàn; tray, aside: số thứ tự các ô trong khay / đã đưa ra ngoài; past: các bước hoàn tác được.
export function start(level, seed) {
  const { kinds } = deal(level, seed);
  return { level, seed, kinds, on: kinds.map(() => true), tray: [], aside: [], left: { ...HELPS }, past: [], over: null };
}

const covers = []; // cấp nào chơi tới mới tính
const coverOf = (level) => (covers[level] ??= above(layout(level)));
export const isFree = (s, i) => (s.on[i] ? coverOf(s.level)[i].every((j) => !s.on[j]) : s.aside.includes(i));
export const usedHelps = (s) => Object.keys(HELPS).reduce((n, k) => n + HELPS[k] - s.left[k], 0);
// Cấp cao nhất được chơi: cấp ngay sau cấp cao nhất đã qua. Tính cả từ sao, vì ai phá đảo lúc game còn ít cấp thì open lưu lại dừng ở cấp cuối cũ.
export const unlocked = (open, best) => Math.min(LEVELS.length - 1, Math.max(open, best.findLastIndex((n) => n > 0) + 1));
export const stars = (s) => { const n = usedHelps(s); return n === 0 ? 3 : n <= 3 ? 2 : 1; };

// Con cùng loài đứng cạnh nhau trong khay.
export function drop(s, i) {
  const at = s.tray.findLastIndex((j) => s.kinds[j] === s.kinds[i]);
  return s.tray.toSpliced(at < 0 ? s.tray.length : at + 1, 0, i);
}

// Mọi hàm dưới trả ván mới, không làm được thì trả lại đúng ván cũ.
export function take(s, i) {
  if (s.over || !isFree(s, i)) return s;
  const full = drop(s, i), same = full.filter((j) => s.kinds[j] === s.kinds[i]);
  const tray = same.length === 3 ? full.filter((j) => !same.includes(j)) : full;
  const on = s.on.with(i, false), aside = s.aside.filter((j) => j !== i);
  return { ...s, on, tray, aside, past: [...s.past, { on: s.on, tray: s.tray, aside: s.aside }].slice(-HELPS.undo),
    over: tray.length >= TRAY ? 'lose' : !tray.length && !aside.length && !on.includes(true) ? 'win' : null };
}

const spend = (s, k, next) => ({ ...s, ...next, left: { ...s.left, [k]: s.left[k] - 1 } });
export const undo = (s) => (s.over || !s.left.undo || !s.past.length ? s : spend(s, 'undo', { ...s.past.at(-1), past: s.past.slice(0, -1) }));
// Đưa ra ngoài hay xáo xong thì không hoàn tác ngược qua bước đó được.
export const takeOut = (s) => (s.over || !s.left.out || !s.tray.length ? s : spend(s, 'out', { tray: s.tray.slice(3), aside: [...s.aside, ...s.tray.slice(0, 3)], past: [] }));
export function mix(s, rand = Math.random) {
  const at = s.on.flatMap((on, i) => (on ? [i] : []));
  if (s.over || !s.left.mix || at.length < 2) return s;
  const kinds = shuffle(at.map((i) => s.kinds[i]), rand), out = [...s.kinds];
  at.forEach((i, k) => { out[i] = kinds[k]; });
  return spend(s, 'mix', { kinds: out, past: [] });
}

// Các ô cần lấy (kể cả ô phải gỡ ra trước) để gom xong bộ 3 gần nhất mà không đầy khay; null nếu không có bộ nào như vậy.
export function plan(s) {
  const cover = coverOf(s.level);
  const dig = (i, set = new Set()) => { if (!set.has(i)) { set.add(i); if (s.on[i]) for (const j of cover[i]) if (s.on[j]) dig(j, set); } return set; };
  const all = [...s.on.flatMap((on, i) => (on ? [i] : [])), ...s.aside];
  let best = null;
  for (const kind of new Set(all.map((i) => s.kinds[i]))) {
    const need = 3 - s.tray.filter((i) => s.kinds[i] === kind).length, set = new Set();
    for (let k = 0; k < need; k++) { // mỗi lần thêm con tốn ít ô phải gỡ nhất
      const more = all.filter((i) => s.kinds[i] === kind && !set.has(i)).map((i) => [...dig(i)].filter((j) => !set.has(j))).sort((a, b) => a.length - b.length)[0];
      if (more) for (const j of more) set.add(j);
    }
    if (s.tray.length + set.size <= TRAY && (!best || set.size < best.length)) best = [...set];
  }
  return best;
}
// Không có gì để gợi ý thì không mất lượt.
export function hint(s) {
  const tiles = s.over || !s.left.hint ? null : plan(s);
  return tiles ? { state: spend(s, 'hint', {}), tiles } : { state: s, tiles: null };
}

// Ván lưu trên máy: chỉ nhận lại khi khớp với bàn chia từ hạt giống, không thì null.
export function restore(o) {
  try {
    if (!LEVELS[o.level] || !Number.isInteger(o.seed) || o.over) return null;
    const s = start(o.level, o.seed), n = s.kinds.length, ids = (a) => Array.isArray(a) && a.every((i) => Number.isInteger(i) && i >= 0 && i < n);
    const bag = (a) => [...a].sort((x, y) => x - y).join();
    if (o.on.length !== n || !ids(o.tray) || !ids(o.aside) || o.tray.length >= TRAY || bag(o.kinds) !== bag(s.kinds)) return null;
    const off = [...o.tray, ...o.aside], left = Object.fromEntries(Object.keys(HELPS).map((k) => [k, o.left[k]]));
    if (new Set(off).size !== off.length || off.some((i) => o.on[i]) || Object.keys(HELPS).some((k) => !Number.isInteger(left[k]) || left[k] < 0 || left[k] > HELPS[k])) return null;
    const rest = {}; // số con chưa biến mất của mỗi loài phải còn chia hết cho 3
    o.kinds.forEach((k, i) => { if (o.on[i] || off.includes(i)) rest[k] = (rest[k] || 0) + 1; });
    if (!off.length && !o.on.includes(true) || Object.values(rest).some((c) => c % 3)) return null;
    return { ...s, kinds: o.kinds, on: o.on.map(Boolean), tray: o.tray, aside: o.aside, left };
  } catch { return null; }
}
