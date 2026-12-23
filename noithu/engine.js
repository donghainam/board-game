// Luật Nối thú — thuần logic. ANam chốt: cả phòng nhận cùng một bàn, mỗi người dọn trên máy mình, ai sạch bàn trước thì thắng;
// hai con giống nhau nối được bằng đường tối đa 3 đoạn thẳng, được vòng ra ngoài mép bàn; hết nước đi thì tự xáo lại.
// Phần ván (xong, bỏ cuộc, xếp hạng) ở shared/race.js.

import { fail, rng, shuffle } from '../shared/util.js';
import { NONE, startRace, apply as raceApply, forceSkip as raceSkip, viewFor as raceView } from '../shared/race.js';
export { NONE } from '../shared/race.js';

// Bàn dọc cho vừa điện thoại. kinds: số loại thú (mỗi loại chẵn con nên bàn nào cũng dọn hết được).
// falls: các màn phải qua, mỗi màn là kiểu các con dồn sau mỗi lần nối ('' là đứng yên, xem fall). secs: số giây của thanh giờ từng màn, không có là không giới hạn giờ.
// tries: xáo chừng ấy lần rồi lấy bàn ít cặp nối được nhất, cho khó.
// ANam chốt Siêu khó: màn khó hơn Cổ điển. Cổ điển: 5 màn liền, có thanh giờ. Cả hai 144 con mỗi màn (máy tính hiện thành bàn ngang 16×9, xem main.js).
export const LEVELS = [
  { name: 'Dễ', w: 6, h: 8, kinds: 12, falls: [''] }, { name: 'Vừa', w: 8, h: 10, kinds: 20, falls: [''] }, { name: 'Khó', w: 9, h: 16, kinds: 24, falls: [''] },
  { name: 'Cổ điển', w: 9, h: 16, kinds: 24, falls: ['', 'xuống', 'lên', 'trái', 'phải'], secs: [300, 280, 260, 240, 220] },
  { name: 'Siêu khó', w: 9, h: 16, kinds: 24, falls: ['đổi', 'đổi góc', 'giữa', 'xuống phải'], secs: [220, 200, 190, 180], tries: 6 },
];
export const BONUS = 2; // số giây được cộng khi nối đúng một cặp, thanh giờ không vượt mức đầy của màn
export const POINTS = 10; // điểm mỗi cặp; qua màn thì cộng thêm số giây còn lại
// file trong noithu/hinh/, nguồn vẽ ở ve.js, xuất bằng typhu/ve/xuat.mjs
export const THU = [
  { file: 'vit', name: 'Vịt' }, { file: 'cavoi', name: 'Cá voi' }, { file: 'ong', name: 'Ong' }, { file: 'rua', name: 'Rùa' }, { file: 'ocsen', name: 'Ốc sên' }, { file: 'cua', name: 'Cua' },
  { file: 'huou', name: 'Hươu cao cổ' }, { file: 'honghac', name: 'Hồng hạc' }, { file: 'canhcut', name: 'Chim cánh cụt' }, { file: 'meo', name: 'Mèo' }, { file: 'cu', name: 'Cú' }, { file: 'ga', name: 'Gà' },
  { file: 'heo', name: 'Heo' }, { file: 'cao', name: 'Cáo' }, { file: 'gautruc', name: 'Gấu trúc' }, { file: 'sutu', name: 'Sư tử' }, { file: 'tho', name: 'Thỏ' }, { file: 'ech', name: 'Ếch' },
  { file: 'voi', name: 'Voi' }, { file: 'bachtuoc', name: 'Bạch tuộc' }, { file: 'buom', name: 'Bướm' }, { file: 'ran', name: 'Rắn' }, { file: 'borua', name: 'Bọ rùa' }, { file: 'saobien', name: 'Sao biển' },
];

// out: người hết giờ → { score, stage }. Họ cũng nằm trong quit nên phần ván đua coi như đã dừng chơi.
export const start = (ids, { config } = {}, now = Date.now()) => startRace(ids, now, { level: LEVELS[config?.level] ? config.level : 0, out: {} });

// Không ai qua hết các màn thì người hết giờ nhiều điểm nhất thắng (bằng điểm thì cùng thắng). Chơi một mình mà hết giờ là thua.
function crown(s) {
  const out = s.out || {}, best = Math.max(0, ...Object.values(out).map((o) => o.score));
  if (s.winner !== NONE || s.ids.length < 2 || !best) return s;
  const { points, ...rest } = s, ws = s.ids.filter((id) => out[id]?.score === best);
  return { ...rest, winner: ws.length > 1 ? ws : ws[0] };
}

const whole = (n, max) => Number.isInteger(n) && n >= 0 && n < max;
export function apply(s, id, action, now = Date.now()) {
  const out = action?.type === 'out', { falls, secs } = LEVELS[s.level];
  if (out && !(secs && whole(action.score, 1e5) && whole(action.stage, falls.length))) return fail('Thao tác không hợp lệ.');
  const r = raceApply(s, id, out ? { type: 'quit' } : action, now);
  if (!r.ok || r.state === s) return r;
  return { ok: true, state: crown(out ? { ...r.state, out: { ...s.out, [id]: { score: action.score, stage: action.stage } } } : r.state) };
}
export const forceSkip = (s, ids) => crown(raceSkip(s, ids));
export const viewFor = (s, id) => raceView({ out: {}, ...s }, id); // ván lưu từ bản cũ chưa có out

// ---------------- Bàn (chạy ở máy từng người) ----------------
// Mảng (w + 2) × (h + 2) kể cả viền trống quanh bàn để đường nối vòng ra ngoài. 0: ô trống, còn lại: số loại thú + 1.
export function deal(level, seed, stage = 0) {
  seed += stage * 1000; // chừa chỗ cho hạt giống của các lần xáo (seed + 1, seed + 2…)
  const { w, h, kinds, tries } = LEVELS[level], W = w + 2, cells = Array(W * (h + 2)).fill(0);
  const thu = shuffle(THU.map((_, i) => i + 1), rng(seed)); // mức ít loài thì loài nào có mặt cũng theo hạt giống
  for (let i = 0; i < w * h; i++) cells[(Math.floor(i / w) + 1) * W + (i % w) + 1] = thu[i % kinds];
  return mix(cells, W, seed, tries);
}

// Xáo các con còn lại tại chỗ cho tới khi có nước đi. Luôn dừng: hai con trên cùng của hai cột (hoặc hai con liền nhau
// khi chỉ còn một cột) lúc nào cũng nối được, nên luôn có cách xếp ra nước đi.
export function mix(cells, W, seed, tries = 1) {
  const at = cells.flatMap((c, i) => (c ? [i] : [])), kinds = at.map((i) => cells[i]), rand = rng(seed);
  let best = cells, least = Infinity;
  for (let t = 0; at.length && (t < tries || least === Infinity); t++) {
    const out = [...cells];
    shuffle(kinds, rand); at.forEach((i, k) => { out[i] = kinds[k]; });
    const n = at.reduce((sum, i) => sum + links(out, W, i).size, 0);
    if (n && n < least) { least = n; best = out; }
  }
  return best;
}

// Hướng dồn của lần nối sắp tới. Màn 'đổi' và 'đổi góc' xoay hướng sau mỗi cặp, tính từ số con đã dọn nên tải lại trang vẫn đúng.
const VONG = { 'đổi': ['xuống', 'trái', 'lên', 'phải'], 'đổi góc': ['xuống phải', 'xuống trái', 'lên trái', 'lên phải'] };
export function turnDir(cells, W, dir) {
  const full = (W - 2) * (cells.length / W - 2);
  return VONG[dir]?.[((full - cells.filter(Boolean).length) / 2) % 4] ?? dir;
}

// Dồn các con theo hướng, giữ nguyên thứ tự trong hàng / cột. 'giữa': hai nửa cột ép vào giữa. Hai hướng ('xuống phải') là dồn lần lượt, tức vào góc.
export const fall = (cells, W, dir) => dir.split(' ').reduce((c, d) => fallOne(c, W, d), cells);
function fallOne(cells, W, dir) {
  if (!dir) return cells;
  const out = [...cells], H = cells.length / W, dung = ['xuống', 'lên', 'giữa'].includes(dir);
  const pack = (line) => { const kept = line.map((i) => cells[i]).filter(Boolean); line.forEach((i, k) => { out[i] = kept[k] || 0; }); }; // dồn về đầu danh sách
  for (let n = 1; n < (dung ? W : H) - 1; n++) {
    const line = Array.from({ length: (dung ? H : W) - 2 }, (_, k) => (dung ? (k + 1) * W + n : n * W + k + 1)); // từ mép trên / mép trái
    if (dir === 'giữa') { pack(line.slice(0, line.length / 2).reverse()); pack(line.slice(line.length / 2)); }
    else pack(dir === 'xuống' || dir === 'phải' ? line.reverse() : line);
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
