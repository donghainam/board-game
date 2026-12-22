// Luật Nối thú — thuần logic. ANam chốt: cả phòng nhận cùng một bàn, mỗi người dọn trên máy mình, ai sạch bàn trước thì thắng;
// hai con giống nhau nối được bằng đường tối đa 3 đoạn thẳng, được vòng ra ngoài mép bàn; hết nước đi thì tự xáo lại.
// Phần ván (xong, bỏ cuộc, xếp hạng) ở shared/race.js.

import { rng, shuffle } from '../shared/util.js';
import { startRace } from '../shared/race.js';
export { NONE, apply, forceSkip, viewFor } from '../shared/race.js';

// Bàn dọc cho vừa điện thoại. kinds: số loại thú (mỗi loại chẵn con nên bàn nào cũng dọn hết được).
// falls: các màn phải qua, mỗi màn là hướng các con dồn sau mỗi lần nối ('' là đứng yên). ANam chốt Cổ điển: 5 màn liền, không giới hạn giờ.
export const LEVELS = [
  { name: 'Dễ', w: 6, h: 8, kinds: 12, falls: [''] }, { name: 'Vừa', w: 8, h: 10, kinds: 20, falls: [''] }, { name: 'Khó', w: 9, h: 16, kinds: 24, falls: [''] },
  { name: 'Cổ điển', w: 8, h: 10, kinds: 20, falls: ['', 'xuống', 'lên', 'trái', 'phải'] },
];
// file trong noithu/hinh/, nguồn vẽ ở ve.js, xuất bằng typhu/ve/xuat.mjs
export const THU = [
  { file: 'meo', name: 'Mèo' }, { file: 'cho', name: 'Chó' }, { file: 'heo', name: 'Heo' }, { file: 'trau', name: 'Trâu' }, { file: 'bo', name: 'Bò' }, { file: 'ga', name: 'Gà' },
  { file: 'vit', name: 'Vịt' }, { file: 'tho', name: 'Thỏ' }, { file: 'ho', name: 'Hổ' }, { file: 'sutu', name: 'Sư tử' }, { file: 'voi', name: 'Voi' }, { file: 'khi', name: 'Khỉ' },
  { file: 'gautruc', name: 'Gấu trúc' }, { file: 'cao', name: 'Cáo' }, { file: 'chuot', name: 'Chuột' }, { file: 'ech', name: 'Ếch' }, { file: 'rua', name: 'Rùa' }, { file: 'ran', name: 'Rắn' },
  { file: 'ca', name: 'Cá' }, { file: 'cua', name: 'Cua' }, { file: 'buom', name: 'Bướm' }, { file: 'ong', name: 'Ong' }, { file: 'cu', name: 'Cú' }, { file: 'canhcut', name: 'Chim cánh cụt' },
];

export const start = (ids, { config } = {}, now = Date.now()) => startRace(ids, now, { level: LEVELS[config?.level] ? config.level : 0 });

// ---------------- Bàn (chạy ở máy từng người) ----------------
// Mảng (w + 2) × (h + 2) kể cả viền trống quanh bàn để đường nối vòng ra ngoài. 0: ô trống, còn lại: số loại thú + 1.
export function deal(level, seed, stage = 0) {
  seed += stage * 1000; // chừa chỗ cho hạt giống của các lần xáo (seed + 1, seed + 2…)
  const { w, h, kinds } = LEVELS[level], W = w + 2, cells = Array(W * (h + 2)).fill(0);
  const thu = shuffle(THU.map((_, i) => i + 1), rng(seed)); // mức ít loài thì loài nào có mặt cũng theo hạt giống
  for (let i = 0; i < w * h; i++) cells[(Math.floor(i / w) + 1) * W + (i % w) + 1] = thu[i % kinds];
  return mix(cells, W, seed);
}

// Xáo các con còn lại tại chỗ cho tới khi có nước đi. Luôn dừng: hai con trên cùng của hai cột (hoặc hai con liền nhau
// khi chỉ còn một cột) lúc nào cũng nối được, nên luôn có cách xếp ra nước đi.
export function mix(cells, W, seed) {
  const at = cells.flatMap((c, i) => (c ? [i] : [])), kinds = at.map((i) => cells[i]), rand = rng(seed), out = [...cells];
  do { shuffle(kinds, rand); at.forEach((i, k) => { out[i] = kinds[k]; }); } while (at.length && !hint(out, W));
  return out;
}

// Dồn mọi con về một hướng, giữ nguyên thứ tự trong hàng / cột.
export function fall(cells, W, dir) {
  if (!dir) return cells;
  const out = [...cells], H = cells.length / W, dung = dir === 'xuống' || dir === 'lên';
  for (let n = 1; n < (dung ? W : H) - 1; n++) {
    const line = Array.from({ length: (dung ? H : W) - 2 }, (_, k) => (dung ? (k + 1) * W + n : n * W + k + 1)); // từ mép trên / mép trái
    if (dir === 'xuống' || dir === 'phải') line.reverse();
    const kept = line.map((i) => cells[i]).filter(Boolean);
    line.forEach((i, k) => { out[i] = kept[k] || 0; });
  }
  return out;
}

// Mọi con cùng loại nối được với ô a: Map(ô → các điểm gấp của đường nối, kể cả hai đầu). Đường thẳng được tìm trước đường gấp.
function links(cells, W, a) {
  const from = new Map([[a, null]]), found = new Map();
  const trail = (i) => { const out = []; for (let p = i; p != null; p = from.get(p)) out.unshift(p); return out; };
  let edge = [a];
  for (let seg = 0; seg < 3; seg++) {
    const next = [];
    for (const p of edge) for (const d of [1, -1, W, -W]) {
      for (let q = p + d; q >= 0 && q < cells.length && (Math.abs(d) > 1 || Math.floor(q / W) === Math.floor(p / W)); q += d) {
        if (cells[q]) { if (q !== a && cells[q] === cells[a] && !found.has(q)) found.set(q, [...trail(p), q]); break; }
        if (!from.has(q)) { from.set(q, p); next.push(q); }
      }
    }
    edge = next;
  }
  return found;
}

// Đường nối a với b, null nếu không nối được.
export const link = (cells, W, a, b) => (cells[a] && links(cells, W, a).get(b)) || null;

// Một cặp đang nối được, null là hết nước đi.
export function hint(cells, W) {
  for (let a = 0; a < cells.length; a++) if (cells[a]) for (const b of links(cells, W, a).keys()) return [a, b];
  return null;
}
