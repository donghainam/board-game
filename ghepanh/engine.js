// Luật Ghép ảnh — thuần logic. ANam chốt: cả phòng ghép cùng một ảnh, cắt giống nhau, mỗi người một bàn riêng; kéo mảnh đi đâu cũng được;
// có người xong thì những người còn lại ghép tiếp để xếp hạng; không hiện tiến độ của nhau; ảnh gốc chỉ xem lúc đầu ván.
// Máy chủ bàn chỉ giữ hạt giống + ai xong / bỏ cuộc. Vị trí mảnh nằm ở máy từng người (main.js), nên tin "xong" là tin nhau.

import { fail, rng, shuffle } from '../shared/util.js';

// n: số mảnh mỗi cạnh, peek: số giây xem ảnh gốc đầu ván, spin: phải xoay mảnh. (33×33 là lưới vuông nhỏ nhất vượt 1024 mảnh.)
export const LEVELS = [
  { name: 'Dễ', n: 4, peek: 10 }, { name: 'Vừa', n: 6, peek: 10 }, { name: 'Khó', n: 8, peek: 10 },
  { name: 'Siêu khó', n: 8, peek: 15, spin: true }, { name: 'Siêu siêu khó', n: 33, peek: 60 },
];
// file trong ghepanh/anh/ (kèm <file>-nho cho ảnh thu nhỏ), xuất bằng typhu/ve/xuat.mjs
export const IMAGES = [
  { file: 'tet', name: 'Chiếu ngày Tết' }, { file: 'aosen', name: 'Ao sen đêm trăng' }, { file: 'hoadao', name: 'Hoa đào bên hiên' },
  { file: 'chieubai', name: 'Chiếu bài' }, { file: 'ngua', name: 'Đua ngựa' }, { file: 'meo', name: 'Mèo ôm bom' },
];
export const NONE = 'bo'; // winner khi ai cũng bỏ cuộc: không phải id người chơi nào nên không ai được cộng điểm

// ---------------- Ván (chạy ở máy chủ bàn) ----------------
const pick = (list, i) => (list[i] ? i : 0);

export function start(ids, { config } = {}, now = Date.now()) {
  const level = pick(LEVELS, config?.level), img = pick(IMAGES, config?.img);
  return { ids, level, img, seed: Math.floor(Math.random() * 2 ** 32), startAt: now + LEVELS[level].peek * 1000, done: [], quit: [], winner: null };
}

const playing = (s) => s.ids.filter((id) => !s.quit.includes(id) && !s.done.some((d) => d.id === id));

function settle(s) {
  if (playing(s).length) return s;
  return s.done.length ? { ...s, winner: s.done[0].id } : { ...s, winner: NONE, points: {} };
}

export function apply(s, id, action, now = Date.now()) {
  if (s.winner) return fail('Ván đã kết thúc.');
  if (s.done.some((d) => d.id === id)) return { ok: true, state: s }; // máy người chơi gửi lại vì chưa thấy trả lời
  if (!playing(s).includes(id)) return fail('Bạn không còn trong ván này.');
  if (action?.type === 'quit') return { ok: true, state: settle({ ...s, quit: [...s.quit, id] }) };
  if (action?.type !== 'done') return fail('Thao tác không hợp lệ.');
  if (now < s.startAt) return fail('Chưa hết giờ xem ảnh.');
  return { ok: true, state: settle({ ...s, done: [...s.done, { id, ms: now - s.startAt }] }) };
}

// Chủ bàn bỏ qua người đang offline: tính như bỏ cuộc.
export const forceSkip = (s, ids) => settle({ ...s, quit: [...s.quit, ...playing(s).filter((id) => ids.includes(id))] });

export const viewFor = (s, id) => (s.ids.includes(id) ? { ...s, waitingOn: playing(s) } : null);

// ---------------- Ghép (chạy ở máy từng người) ----------------
// Đơn vị là 1 cạnh mảnh. Cụm: { x, y, rot, ps } với ps là các mảnh; x, y là độ lệch so với chỗ đúng,
// tức mảnh ở cột c hàng r nằm tại (c + x, r + y). Hai cụm lệch như nhau là đang khớp nhau.
const SNAP = 0.2;
export const homeOf = (i, n) => ({ c: i % n, r: Math.floor(i / n) });
export const boardSize = (n) => ({ w: n * 1.2, h: n * 2 });

// Kiểu cắt và cách xáo sinh từ hạt giống. right[i] / down[i]: đường cắt bên phải / bên dưới mảnh i;
// dấu là chiều ngàm (dương: mảnh i lồi ra), độ lớn là chỗ đặt ngàm trên cạnh (0,42–0,58).
export function deal(level, seed) {
  const { n, spin } = LEVELS[level], rand = rng(seed), { w, h } = boardSize(n);
  const cut = () => (rand() < 0.5 ? -1 : 1) * (0.42 + rand() * 0.16);
  const right = Array.from({ length: n * n }, cut), down = Array.from({ length: n * n }, cut);
  // Chia bàn thành ô, mỗi mảnh một ô rồi xê dịch chút: rải khắp bàn mà không mảnh nào bị che kín.
  const cols = Math.floor(w), rows = Math.floor(h), cw = w / cols, ch = h / rows;
  const slots = shuffle(Array.from({ length: cols * rows }, (_, k) => k), rand);
  const groups = Array.from({ length: n * n }, (_, i) => {
    const { c, r } = homeOf(i, n), sx = slots[i] % cols, sy = Math.floor(slots[i] / cols);
    const x = Math.min(w - 1, sx * cw + rand() * 0.2), y = Math.min(h - 1, sy * ch + rand() * 0.2);
    return { x: x - c, y: y - r, rot: spin ? Math.floor(rand() * 4) : 0, ps: [i] };
  });
  return { right, down, groups };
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
  return [...groups.filter((h) => !gone.has(h)), g].sort((a, b) => b.ps.length - a.ps.length);
}

// Thả cụm k ở độ lệch (x, y): giữ trong bàn rồi dính với hàng xóm nếu đủ sát.
export function drop(groups, k, x, y, n) {
  const { w, h } = boardSize(n), at = groups[k].ps.map((p) => homeOf(p, n));
  const clamp = (v, key, size) => Math.min(size - 1 - Math.max(...at.map((a) => a[key])), Math.max(0 - Math.min(...at.map((a) => a[key])), v));
  return join(groups.with(k, { ...groups[k], x: clamp(x, 'c', w), y: clamp(y, 'r', h) }), k, n);
}

// Xoay mảnh lẻ 90°; cụm đã dính thì đã đúng chiều, không xoay nữa.
export function turn(groups, k, n) {
  const g = groups[k];
  return g.ps.length > 1 ? groups : join(groups.with(k, { ...g, rot: (g.rot + 1) % 4 }), k, n);
}

// Cụm trên cùng tại điểm (x, y) của bàn, -1 là chỗ trống.
export const pieceAt = (groups, x, y, n) => groups.findLastIndex((g) => g.ps.some((p) => {
  const { c, r } = homeOf(p, n), dx = x - c - g.x, dy = y - r - g.y;
  return dx >= 0 && dx < 1 && dy >= 0 && dy < 1;
}));

// Viền mảnh i dạng đường SVG, đơn vị 1 cạnh mảnh, góc trên trái ở (0, 0); ngàm thò ra tối đa TAB. Mép ngoài ảnh thì thẳng.
export const TAB = 0.26;
const NGAM = [[-0.25, 0], [-0.02, -0.04], [-0.08, 0.08], [-0.16, 0.16], [-0.12, TAB], [0, TAB], [0.12, TAB], [0.16, 0.16], [0.08, 0.08], [0.02, -0.04], [0.25, 0]];
export function outline(i, n, { right, down }) {
  const { c, r } = homeOf(i, n);
  const side = (v, at, back) => { // at(t, d): t dọc theo cạnh, d là độ lồi
    const pts = v ? [[0, 0], ...NGAM.map(([t, d]) => [Math.abs(v) + t, d * Math.sign(v)]), [1, 0]] : [[0, 0], [1, 0]];
    const [, ...rest] = (back ? pts.reverse() : pts).map(([t, d]) => at(t, d).map((k) => +k.toFixed(4)).join(' '));
    return (v ? 'C' : 'L') + rest.join(' ');
  };
  return 'M0 0' + side(r > 0 && down[i - n], (t, d) => [t, d]) + side(c < n - 1 && right[i], (t, d) => [1 + d, t])
    + side(r < n - 1 && down[i], (t, d) => [t, 1 + d], true) + side(c > 0 && right[i - 1], (t, d) => [d, t], true) + 'Z';
}
