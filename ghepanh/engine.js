// Luật Ghép ảnh — thuần logic. ANam chốt: cả phòng ghép cùng một ảnh, cắt giống nhau, mỗi người một bàn riêng; khung dọc 3×4 đứng yên, mảnh rời xếp ở khay bên dưới;
// có người xong thì những người còn lại ghép tiếp để xếp hạng; không hiện tiến độ của nhau; ảnh gốc chỉ xem lúc đầu ván.
// Máy chủ bàn chỉ giữ hạt giống + ai xong / bỏ cuộc. Vị trí mảnh nằm ở máy từng người (main.js), nên tin "xong" là tin nhau.

import { rng, shuffle } from '../shared/util.js';
import { startRace } from '../shared/race.js';
export { NONE, apply, forceSkip, viewFor } from '../shared/race.js';

// n: số mảnh bề ngang, bội của 3 để khung 3×4 chia ra mảnh vuông; peek: số giây xem ảnh gốc đầu ván, spin: phải xoay mảnh.
// (30×40 là lưới 3×4 nhỏ nhất vượt 1024 mảnh.)
export const LEVELS = [
  { name: 'Dễ', n: 3, peek: 10 }, { name: 'Vừa', n: 6, peek: 10 }, { name: 'Khó', n: 9, peek: 10 },
  { name: 'Siêu khó', n: 9, peek: 15, spin: true }, { name: 'Siêu siêu khó', n: 30, peek: 60 },
];
// file trong ghepanh/anh/ (kèm <file>-nho cho ảnh thu nhỏ). Thêm ảnh: chép .jpg/.png vào đó, chạy `node typhu/ve/xuat.mjs ghepanh` (tự cắt về 3×4) rồi thêm dòng ở đây.
export const IMAGES = [
  { file: 'phongcanh1', name: 'Biển hoàng hôn' }, { file: 'phongcanh2', name: 'Thuyền trên sông' }, { file: 'phongcanh3', name: 'Ruộng bậc thang' },
  { file: 'phongcanh4', name: 'Bình minh trên núi' }, { file: 'phongcanh5', name: 'Hồ núi chiều muộn' }, { file: 'phongcanh6', name: 'Núi soi bóng hồ' },
];

// ---------------- Ván (chạy ở máy chủ bàn) ----------------
const pick = (list, i) => (list[i] ? i : 0);

export function start(ids, { config } = {}, now = Date.now()) {
  const level = pick(LEVELS, config?.level), img = pick(IMAGES, config?.img);
  return startRace(ids, now + LEVELS[level].peek * 1000, { level, img });
}

// ---------------- Ghép (chạy ở máy từng người) ----------------
// Mảnh rời nằm trong khay (tray), đã đưa vào khung thì nằm trong groups. Đơn vị là 1 cạnh mảnh.
// Cụm: { x, y, rot, ps } với ps là các mảnh; x, y là độ lệch so với chỗ đúng (trong khay thì chưa dùng),
// tức mảnh ở cột c hàng r nằm tại (c + x, r + y). Hai cụm lệch như nhau là đang khớp nhau.
const SNAP = 0.2;
export const homeOf = (i, n) => ({ c: i % n, r: Math.floor(i / n) });
export const boardSize = (n) => ({ w: n, h: n * 4 / 3 });

// Kiểu cắt và cách xáo sinh từ hạt giống. right[i] / down[i]: đường cắt bên phải / bên dưới mảnh i;
// dấu là chiều ngàm (dương: mảnh i lồi ra), độ lớn là chỗ đặt ngàm trên cạnh (0,42–0,58).
export function deal(level, seed) {
  const { n, spin } = LEVELS[level], rand = rng(seed), count = n * boardSize(n).h;
  const cut = () => (rand() < 0.5 ? -1 : 1) * (0.42 + rand() * 0.16);
  const right = Array.from({ length: count }, cut), down = Array.from({ length: count }, cut);
  const tray = shuffle(Array.from({ length: count }, (_, i) => ({ x: 0, y: 0, rot: spin ? Math.floor(rand() * 4) : 0, ps: [i] })), rand);
  return { right, down, tray };
}

// Giữ cả cụm nằm trong khung.
function inside(g, n) {
  const { w, h } = boardSize(n), at = g.ps.map((p) => homeOf(p, n));
  const clamp = (v, key, size) => Math.min(size - 1 - Math.max(...at.map((a) => a[key])), Math.max(0 - Math.min(...at.map((a) => a[key])), v));
  return { ...g, x: clamp(g.x, 'c', w), y: clamp(g.y, 'r', h) };
}

// Dính cụm k với mọi cụm kề đang khớp; cụm to xếp trước (vẽ dưới) để không che mảnh lẻ.
function join(groups, k, n) {
  const g = { ...groups[k], ps: [...groups[k].ps] }, gone = new Set([groups[k]]);
  if (!g.rot) {
    const owner = new Map();
    for (const h of groups) if (!h.rot && h !== groups[k]) for (const p of h.ps) owner.set(p, h);
    for (let q = 0; q < g.ps.length; q++) { // g.ps dài thêm khi dính: mảnh mới dính cũng được xét
      const p = g.ps[q], c = p % n;
      for (const near of [c > 0 ? p - 1 : -1, c < n - 1 ? p + 1 : -1, p - n, p + n]) {
        const h = owner.get(near);
        if (!h || gone.has(h) || Math.abs(h.x - g.x) > SNAP || Math.abs(h.y - g.y) > SNAP) continue;
        gone.add(h);
        g.x = h.x; g.y = h.y;
        g.ps.push(...h.ps);
      }
    }
  }
  return [...groups.filter((h) => !gone.has(h)), inside(g, n)].sort((a, b) => b.ps.length - a.ps.length);
}

// Thả cụm k ở độ lệch (x, y): giữ trong khung rồi dính với hàng xóm nếu đủ sát.
export const drop = (groups, k, x, y, n) => join(groups.with(k, inside({ ...groups[k], x, y }, n)), k, n);

// Xoay mảnh lẻ 90°; cụm đã dính thì đã đúng chiều, không xoay nữa.
export function turn(groups, k, n) {
  const g = groups[k];
  return g.ps.length > 1 ? groups : join(groups.with(k, { ...g, rot: (g.rot + 1) % 4 }), k, n);
}

// Cụm trên cùng tại điểm (x, y) của khung, -1 là chỗ trống.
export const pieceAt = (groups, x, y, n) => groups.findLastIndex((g) => g.ps.some((p) => {
  const { c, r } = homeOf(p, n), dx = x - c - g.x, dy = y - r - g.y;
  return dx >= 0 && dx < 1 && dy >= 0 && dy < 1;
}));

// Viền mảnh i dạng đường SVG, đơn vị 1 cạnh mảnh, góc trên trái ở (0, 0); ngàm thò ra tối đa TAB. Mép ngoài ảnh thì thẳng.
export const TAB = 0.26;
const NGAM = [[-0.25, 0], [-0.02, -0.04], [-0.08, 0.08], [-0.16, 0.16], [-0.12, TAB], [0, TAB], [0.12, TAB], [0.16, 0.16], [0.08, 0.08], [0.02, -0.04], [0.25, 0]];
export function outline(i, n, { right, down }) {
  const { c, r } = homeOf(i, n), { h } = boardSize(n);
  const side = (v, at, back) => { // at(t, d): t dọc theo cạnh, d là độ lồi
    const pts = v ? [[0, 0], ...NGAM.map(([t, d]) => [Math.abs(v) + t, d * Math.sign(v)]), [1, 0]] : [[0, 0], [1, 0]];
    const [, ...rest] = (back ? pts.reverse() : pts).map(([t, d]) => at(t, d).map((k) => +k.toFixed(4)).join(' '));
    return (v ? 'C' : 'L') + rest.join(' ');
  };
  return 'M0 0' + side(r > 0 && down[i - n], (t, d) => [t, d]) + side(c < n - 1 && right[i], (t, d) => [1 + d, t])
    + side(r < h - 1 && down[i], (t, d) => [t, 1 + d], true) + side(c > 0 && right[i - 1], (t, d) => [d, t], true) + 'Z';
}
