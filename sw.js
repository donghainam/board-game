// Trang chủ, Gom thú, Xếp khối mở được khi mất mạng. Có mạng thì luôn lấy bản mới; mất mạng mới dùng bản đã lưu.
// Game khác cần mạng để ghép phòng: mất mạng thì hiện lời nhắn kèm lối về trang chủ (app cài ra màn hình không có thanh địa chỉ).
// Đăng ký ở gomthu/main.js, xepkhoi/main.js và index.html (chỉ khi đã cài), để người khác khỏi tải thêm.
const webp = (dir, names) => names.split(' ').map((n) => `${dir}/${n}.webp`);
// Ghi thiếu file là mất mạng sẽ không mở được: tests/offline.test.js dò theo import và hình của 3 trang này.
const FILES = [
  './', 'gomthu/', 'xepkhoi/', 'gomthu/main.js', 'gomthu/engine.js', 'xepkhoi/main.js', 'xepkhoi/engine.js', 'noithu/engine.js',
  'shared/ui.css', 'shared/lib/qrcode-2.0.4.js',
  ...['avatars', 'confirm', 'covers', 'lobby', 'motion', 'net', 'race', 'rules', 'sound', 'util'].map((n) => `shared/${n}.js`),
  ...webp('noithu/hinh', 'bachtuoc borua buom canhcut cao cavoi cu cua ech ga gautruc heo honghac huou meo ocsen ong ran rua saobien sutu tho vit voi'),
  ...webp('xepkhoi/hinh', 'k1 k2 k3 k4 k5 k6 o'),
  ...webp('shared/bia', 'B C D E F G H K L M N O P R S T V W X gomthu xepkhoi'),
  ...webp('shared/nhanvat', 'toc-ngan-dau non-la-dau khan-dong-dau bui-toc-dau ong-dia-dau'),
].map((f) => new URL(f, location).href);
const HOME = FILES[0];

// addAll: thiếu một file là không ghi gì, nên bản đã lưu luôn trọn bộ, không lẫn file cũ với file mới.
let saving = null;
const save = () => (saving ??= caches.open('offline').then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' })))).catch((e) => { saving = null; throw e; }));

const LOST = `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mất mạng</title>
<link rel="stylesheet" href="${HOME}shared/ui.css"><style>a { text-decoration:none; }</style><main class="wrap stack" style="text-align:center"><h2>📡 Mất mạng rồi</h2>
<p>Game này cần mạng để ghép phòng. Gom thú và Xếp khối thì vẫn chơi được.</p>
<a class="btn btn-primary" href="">Thử lại</a><a class="btn" href="${HOME}">← Trang chủ</a></main></html>`;

addEventListener('install', (e) => { skipWaiting(); e.waitUntil(save()); });
addEventListener('fetch', (e) => {
  const { request } = e, file = request.url.split(/[?#]/)[0]; // bản lưu không kèm ?v=
  const page = request.mode === 'navigate', kept = FILES.includes(file);
  if (request.method !== 'GET' || !(page || kept)) return;
  e.respondWith(fetch(request).catch(() => (kept ? caches.match(file) : new Response(LOST, { headers: { 'content-type': 'text/html; charset=utf-8' } }))));
  if (page && kept) e.waitUntil(save().catch(() => {})); // mỗi lần mở có mạng thì cập nhật bản lưu
});
