// Xuất hình SVG viết bằng code (thư mục này) ra ảnh WebP trong ../hinh cho game dùng. Chỉ cần chạy khi sửa hình.
//   node typhu/ve/xuat.mjs              xuất hết
//   node typhu/ve/xuat.mjs ghepanh      cắt ảnh .jpg/.png trong ghepanh/anh về dọc 3×4 cho Ghép ảnh, kèm ảnh thu nhỏ
//   node typhu/ve/xuat.mjs noithu       24 con vật 160×160 của Nối thú, ra noithu/hinh
//   node typhu/ve/xuat.mjs masoi        16 vai 240×240 của Ma Sói, ra masoi/hinh
//   node typhu/ve/xuat.mjs loanda       lá bài 192×192 và nhân vật 240×240 (nv-*) của BANG!, ra loanda/hinh
//   node typhu/ve/xuat.mjs bomxit       13 lá 192×192 của Exploding Kittens, ra bomxit/hinh
//   node typhu/ve/xuat.mjs sacbai       54 lá 240×336 của UNO, ra sacbai/hinh
//   node typhu/ve/xuat.mjs bia          19 tranh bìa trang chủ, ra shared/bia (Cờ vua, Cờ cá ngựa: shared/ve/bia3d.py)
//   node typhu/ve/xuat.mjs ban          mặt bàn đánh bài, ra shared/bia/ban.webp
//   node typhu/ve/xuat.mjs nguoi        11 nhân vật dùng chung mọi game, ra shared/nhanvat (Nón lá: shared/ve/nguoi3d.py)
//   node typhu/ve/xuat.mjs o/1 nha/3    chỉ xuất tranh ô 1 và nhà 3 tầng (đủ 6 màu); ghi "nghi" thì xuất cả nhóm khu nghỉ
// Cần Chrome; máy để chỗ khác thì đặt biến môi trường CHROME.
import { execFile } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { O } from './o.js';
import { NHA, NGHI } from './nha.js';
import { DUNG } from './dung.js';
import { NEN, NEN_SIZE } from './nen.js';
import { NGUOI, wrap } from '../../shared/ve/nguoi.js';
import { BIA, banBai } from '../../shared/ve/bia.js';
import { THU } from '../../noithu/ve.js';
import { VAI } from '../../masoi/ve.js';
import { LA as BANG, NV } from '../../loanda/ve.js';
import { LA as MEO } from '../../bomxit/ve.js';
import { LA as UNO } from '../../sacbai/ve.js';
import { AVATAR_COLORS } from '../../shared/avatars.js';

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const out = fileURLToPath(new URL('../hinh/', import.meta.url));
const NHANVAT = '../../shared/nhanvat', TRANGCHU = '../../shared/bia', GHEPANH = '../../ghepanh/anh', NOITHU = '../../noithu/hinh', MASOI = '../../masoi/hinh', LOANDA = '../../loanda/hinh', BOMXIT = '../../bomxit/hinh', SACBAI = '../../sacbai/hinh';
const tmp = mkdtempSync(join(tmpdir(), 'typhu-ve-'));
for (const g of ['o', 'nha', 'nghi', 'dung', 'nen', NHANVAT, TRANGCHU, GHEPANH, NOITHU, MASOI, LOANDA, BOMXIT, SACBAI]) mkdirSync(join(out, g), { recursive: true });
const COLORS = AVATAR_COLORS.slice(0, 6); // = --p0..--p5 trong main.js

function shot(worker, html, w, h, file) {
  const page = join(tmp, `${worker}.html`);
  writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>*{margin:0}body>svg,body>img{display:block;width:${w}px;height:${h}px}</style>${html}`);
  rmSync(file, { force: true }); // chụp hỏng thì thấy ngay là thiếu file, không nhầm với ảnh cũ
  return new Promise((ok, fail) => execFile(CHROME, ['--headless=new', '--no-first-run', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${join(tmp, 'p' + worker)}`,
    '--default-background-color=00000000', `--window-size=${w},${h}`, `--screenshot=${file}`, pathToFileURL(page).href], (e) => {
    try { statSync(file); ok(); } catch { fail(new Error(`Không xuất được ${file}: ${e?.message ?? ''}`)); }
  }));
}

// Ảnh của Ghép ảnh: mọi ảnh .jpg/.png để sẵn trong ghepanh/anh, cắt phần thừa cho vừa khung 3×4 (tên file = IMAGES trong ghepanh/engine.js).
// Mặc định lấy phần giữa ảnh, CAT chỉnh sang phần khác (như object-position).
const CAT = { phongcanh1: '100% 50%', phongcanh2: '62% 50%' };
const ANH = Object.fromEntries(readdirSync(join(out, GHEPANH)).filter((f) => /\.(jpe?g|png)$/i.test(f)).map((f) => {
  const id = f.replace(/\.\w+$/, '');
  return [id, () => `<img src="${pathToFileURL(join(out, GHEPANH, f)).href}" style="object-fit:cover;object-position:${CAT[id] ?? '50% 50%'}">`];
}));

// Mỗi việc: vẽ một lần ở cỡ lớn, rồi thu nhỏ ra các file [tên, rộng, cao].
const jobs = [
  ...Object.keys(O).map((id) => ({ key: `o/${id}`, svg: O[id], ...(id % 8 ? { w: 640, h: 480, files: [[`o/${id}-to`, 640, 480], [`o/${id}`, 320, 240]] } : { w: 480, h: 480, files: [[`o/${id}`, 240, 240]] }) })),
  ...Object.entries({ nha: NHA, nghi: NGHI }).flatMap(([g, set]) => Object.keys(set).flatMap((id) => COLORS.map((c, k) => ({ key: `${g}/${id}`, svg: () => set[id]().replaceAll('var(--own)', c), w: 520, h: 770, files: [[`${g}/${id}-${k}`, 260, 385]] })))),
  ...Object.entries(DUNG).map(([id, { svg, size: [w, h] }]) => ({ key: `dung/${id}`, svg, w: w * 2, h: h * 2, files: [[`dung/${id}`, w, h]] })),
  ...Object.entries(NEN).flatMap(([id, set]) => Object.keys(set).map((part) => { const [w, h] = NEN_SIZE[part]; return { key: `nen/${id}`, svg: set[part], w, h, files: [[`nen/${id}-${part}`, w, h]] }; })),
  // Bìa Cờ Tỷ Phú ghép từ ảnh đã xuất trong ../hinh.
  ...Object.entries(BIA).map(([id, svg]) => ({ key: `bia/${id}`, svg: () => svg((file) => pathToFileURL(join(out, `${file}.webp`)).href), w: 640, h: 400, files: [[`${TRANGCHU}/${id}`, 640, 400]] })),
  ...Object.entries(ANH).map(([id, svg]) => ({ key: `ghepanh/${id}`, svg, w: 1536, h: 2048, files: [[`${GHEPANH}/${id}`, 1536, 2048], [`${GHEPANH}/${id}-nho`, 210, 280]] })),
  ...Object.entries(THU).map(([id, svg]) => ({ key: `noithu/${id}`, svg, w: 480, h: 480, files: [[`${NOITHU}/${id}`, 160, 160]] })),
  ...Object.entries(VAI).map(([id, svg]) => ({ key: `masoi/${id}`, svg, w: 480, h: 480, files: [[`${MASOI}/${id}`, 240, 240]] })),
  ...Object.entries(BANG).map(([id, svg]) => ({ key: `loanda/${id}`, svg, w: 384, h: 384, files: [[`${LOANDA}/${id}`, 192, 192]] })),
  ...Object.entries(NV).map(([id, svg]) => ({ key: `loanda/nv-${id}`, svg, w: 480, h: 480, files: [[`${LOANDA}/nv-${id}`, 240, 240]] })),
  ...Object.entries(MEO).map(([id, svg]) => ({ key: `bomxit/${id}`, svg, w: 384, h: 384, files: [[`${BOMXIT}/${id}`, 192, 192]] })),
  ...Object.entries(UNO).map(([id, svg]) => ({ key: `sacbai/${id}`, svg, w: 480, h: 672, files: [[`${SACBAI}/${id}`, 240, 336]] })),
  { key: 'ban', svg: banBai, w: 1000, h: 1020, files: [[`${TRANGCHU}/ban`, 1000, 1020]] },
  // Mỗi nhân vật: màu riêng + từng màu người chơi; cả người chỉ cần 6 màu của Tỷ Phú, mặt thêm màu vàng của Cờ cá ngựa.
  ...Object.entries(NGUOI).flatMap(([id, { ve, dau, mau }]) => [mau, ...AVATAR_COLORS].flatMap((c, k) => { const name = (part) => `${NHANVAT}/${id}${part}${k ? `-${k - 1}` : ''}`, key = `nguoi/${id}`; return [
    { key, svg: () => wrap(ve(c), dau), w: 144, h: 144, files: [[name('-dau'), 144, 144]] },
    ...(k <= COLORS.length ? [{ key, svg: () => wrap(ve(c)), w: 240, h: 340, files: [[name(''), 240, 340]] }] : []),
  ]; })),
];
const want = process.argv.slice(2), queue = jobs.filter((j) => !want.length || want.some((a) => j.key === a || j.key.startsWith(a + '/')));
const count = queue.length;
let total = 0;
try {
  await Promise.all(Array.from({ length: Math.max(2, Math.floor(availableParallelism() * .75)) }, async (_, worker) => {
    for (let j; (j = queue.shift());) {
      const big = join(tmp, `${worker}.webp`);
      await shot(worker, j.svg(), j.w, j.h, big);
      for (const [name, w, h] of j.files) {
        const file = join(out, `${name}.webp`);
        if (w === j.w) copyFileSync(big, file); else await shot(worker, `<img src="${pathToFileURL(big).href}">`, w, h, file);
        total += statSync(file).size;
      }
    }
  }));
  console.log(`Đã xuất ${count} hình, ${Math.round(total / 1024)}KB`);
} finally { rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
