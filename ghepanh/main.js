import { el, store } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { play } from '../shared/sound.js';
import { start, apply, viewFor, forceSkip, deal, drop, turn, pieceAt, boardSize, homeOf, outline, LEVELS, IMAGES, NONE } from './engine.js';

const fmt = (ms) => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${h ? h + ':' + String(m).padStart(2, '0') : m}:${String(s % 60).padStart(2, '0')}`; };
const urlOf = (img, small = '') => new URL(`./anh/${IMAGES[img].file}${small}.webp`, import.meta.url).href;
const count = (level) => LEVELS[level].n ** 2;

// Ảnh tải 1 lần, bắt đầu từ phòng chờ để vào ván là có ngay.
const pics = new Map();
function loadPic(img) {
  if (!pics.has(img)) {
    const p = new Image();
    p.src = urlOf(img);
    pics.set(img, p.decode().then(() => p, (e) => { pics.delete(img); throw e; }));
  }
  return pics.get(img);
}

// ---------------- Bàn ghép của máy này ----------------
const KEY = 'bg.ghepanh'; // { seed, groups }: chỗ đang ghép dở của ván gần nhất trên máy này
const EDGE = 0.3; // phần chừa quanh mỗi mảnh cho ngàm, phải lớn hơn TAB trong engine.js
let cur = null; // { seed, level, img, n, cut, groups, atlas, failed }
let live = false; // đang được kéo mảnh
let table = null; // api của runTable ở lần vẽ gần nhất
let view = null; // { s: số px mỗi cạnh mảnh, x, y: góc bàn trên canvas }
let whole = true; // đang xem toàn bàn: đổi cỡ màn hình thì canh lại
let drag = null; // { g, x, y, gx, gy, sx, sy, moved }
const pts = new Map(); // ngón tay / chuột đang chạm bàn

const cv = el('canvas', { role: 'img', 'aria-label': 'Bàn ghép ảnh, kéo mảnh bằng chuột hoặc ngón tay' }), ctx = cv.getContext('2d');
const box = el('div', { class: 'jig' }, cv);

function restore(seed, n) {
  try {
    const old = JSON.parse(store.get(KEY));
    if (old.seed === seed && new Set(old.groups.flatMap((g) => g.ps)).size === n * n) return old.groups;
  } catch {}
  return null;
}

function open({ seed, level, img }) {
  const { n } = LEVELS[level], cut = deal(level, seed);
  cur = { seed, level, img, n, cut, groups: restore(seed, n) || cut.groups, atlas: null, failed: false };
  drag = null; view = null; whole = true; pts.clear();
  cutPic(cur);
}

async function cutPic(c) {
  c.failed = false;
  try {
    const pic = await loadPic(c.img);
    if (c === cur) c.atlas = cutAll(pic, c);
  } catch (e) { console.error(e); c.failed = true; }
  if (c === cur) { table?.rerender(); draw(); }
}

// Cắt sẵn mọi mảnh vào một canvas, khoảng 3277×3277 ở mọi mức: dưới giới hạn 4096×4096 của Safari iOS đời cũ.
function cutAll(pic, { n, cut }) {
  const u = Math.floor(pic.naturalWidth / n), cell = Math.round(u * (1 + 2 * EDGE)), src = pic.naturalWidth / n;
  const at = el('canvas', { width: cell * n, height: cell * n }), a = at.getContext('2d');
  for (let i = 0; i < n * n; i++) {
    const { c, r } = homeOf(i, n), path = new Path2D(outline(i, n, cut));
    a.save();
    a.setTransform(u, 0, 0, u, (c * cell) + u * EDGE, (r * cell) + u * EDGE);
    a.save();
    a.clip(path);
    a.drawImage(pic, (c - EDGE) * src, (r - EDGE) * src, (1 + 2 * EDGE) * src, (1 + 2 * EDGE) * src, -EDGE, -EDGE, 1 + 2 * EDGE, 1 + 2 * EDGE);
    a.lineWidth = 0.05; a.strokeStyle = 'rgb(255 255 255 / .35)'; a.stroke(path); // viền sáng nằm trong mảnh
    a.restore();
    a.lineWidth = 0.025; a.strokeStyle = 'rgb(20 10 5 / .75)'; a.stroke(path);
    a.restore();
  }
  return { at, cell, size: cell / u };
}

const fitScale = () => { const b = boardSize(cur.n); return Math.min(box.clientWidth / b.w, box.clientHeight / b.h); };
function fit() {
  const b = boardSize(cur.n), s = fitScale();
  whole = true;
  view = { s, x: (box.clientWidth - b.w * s) / 2, y: (box.clientHeight - b.h * s) / 2 };
  draw();
}
function moveTo(s, x, y) { // giữ cho giữa màn hình luôn còn mặt bàn, không kéo lạc mất
  const b = boardSize(cur.n), cx = box.clientWidth / 2, cy = box.clientHeight / 2;
  whole = false;
  view = { s, x: Math.min(cx, Math.max(cx - b.w * s, x)), y: Math.min(cy, Math.max(cy - b.h * s, y)) };
  draw();
}
function zoom(k, px = box.clientWidth / 2, py = box.clientHeight / 2) {
  const min = fitScale(), s = Math.min(Math.max(160, min), Math.max(min, view.s * k)), q = s / view.s;
  moveTo(s, px - (px - view.x) * q, py - (py - view.y) * q);
}

// Nền: mọi mảnh trừ cụm đang kéo, vẽ sẵn ở cỡ màn hình. Kéo mảnh thì chỉ dán nền rồi vẽ cụm đó.
// Dời / phóng bàn khi còn nhiều mảnh (1089 mảnh trên máy chậm mất gần 0,1 giây mỗi lần vẽ) thì dán tạm nền cũ theo góc nhìn mới,
// cách 4 lần thời gian vẽ mới vẽ lại một lần; ít mảnh thì vẽ nhanh nên khung nào cũng là hình mới.
const base = { cv: el('canvas'), view: null, groups: null, g: null, atlas: null, at: 0, cost: 0 };
let frame = 0, later = null;
const draw = () => { frame ||= requestAnimationFrame(paint); };

function drawGroups(c, dpr, list) { // list: [[cụm, x, y], …]
  const { s, x, y } = view, a = cur.atlas, x0 = -x / s - 1.5, y0 = -y / s - 1.5, x1 = x0 + box.clientWidth / s + 2, y1 = y0 + box.clientHeight / s + 2;
  c.setTransform(dpr * s, 0, 0, dpr * s, dpr * x, dpr * y);
  for (const [g, gx, gy] of list) for (const p of g.ps) {
    const { c: col, r: row } = homeOf(p, cur.n), px = col + gx, py = row + gy;
    if (px < x0 || py < y0 || px > x1 || py > y1) continue;
    if (g.rot) { c.save(); c.translate(px + 0.5, py + 0.5); c.rotate(g.rot * Math.PI / 2); c.translate(-px - 0.5, -py - 0.5); }
    c.drawImage(a.at, col * a.cell, row * a.cell, a.cell, a.cell, px - EDGE, py - EDGE, a.size, a.size);
    if (g.rot) c.restore();
  }
}

function paint() {
  frame = 0;
  if (!cur || !box.clientWidth) return;
  const dpr = Math.min(3, devicePixelRatio || 1), W = Math.round(box.clientWidth * dpr), H = Math.round(box.clientHeight * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = base.cv.width = W; cv.height = base.cv.height = H; base.view = null; }
  if (!view) fit();
  if (drag?.moved) edgePan();
  const b = boardSize(cur.n), now = performance.now(), g = drag?.g ?? null;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#6b4a31';
  ctx.fillRect(view.x * dpr, view.y * dpr, b.w * view.s * dpr, b.h * view.s * dpr);
  if (!cur.atlas) return;
  const same = base.view && base.groups === cur.groups && base.g === g && base.atlas === cur.atlas;
  if (!same || (base.view !== view && now - base.at > 4 * base.cost)) {
    const c = base.cv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, W, H);
    drawGroups(c, dpr, cur.groups.filter((h) => h !== g).map((h) => [h, h.x, h.y]));
    Object.assign(base, { view, groups: cur.groups, g, atlas: cur.atlas, at: performance.now(), cost: performance.now() - now });
  }
  clearTimeout(later);
  if (base.view !== view) later = setTimeout(draw, 4 * base.cost); // dừng tay thì vẽ lại cho nét
  const q = view.s / base.view.s;
  ctx.drawImage(base.cv, dpr * (view.x - base.view.x * q), dpr * (view.y - base.view.y * q), W * q, H * q);
  if (drag) drawGroups(ctx, dpr, [[drag.g, drag.x, drag.y]]);
}

// Kéo mảnh ra sát mép màn hình thì bàn tự trượt theo: lúc phóng to vẫn đưa được mảnh đi xa.
function edgePan() {
  const [p] = pts.values(), m = 36, side = (v, size) => (v < m ? 8 : v > size - m ? -8 : 0);
  const dx = side(p.x, box.clientWidth), dy = side(p.y, box.clientHeight), old = view;
  if (!dx && !dy) return;
  const stay = whole;
  moveTo(view.s, view.x + dx, view.y + dy); // moveTo gọi draw() nên khung sau trượt tiếp
  if (old.x === view.x && old.y === view.y) { whole = stay; cancelAnimationFrame(frame); frame = 0; return; } // tới giới hạn rồi thì thôi
  follow(p);
}

const world = (p) => ({ x: (p.x - view.x) / view.s, y: (p.y - view.y) / view.s });
const follow = (p) => { const w = world(p); drag.x = w.x - drag.gx; drag.y = w.y - drag.gy; };
const local = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

function release(tapped) {
  const d = drag, before = cur.groups, k = before.indexOf(d.g);
  drag = null;
  if (d.moved) cur.groups = drop(before, k, d.x, d.y, cur.n);
  else if (tapped && LEVELS[cur.level].spin) cur.groups = turn(before, k, cur.n);
  if (cur.groups !== before) store.set(KEY, JSON.stringify({ seed: cur.seed, groups: cur.groups }));
  if (cur.groups.length < before.length) { play('tap'); navigator.vibrate?.(20); }
  if (cur.groups.length === 1) table.rerender(); // xong: renderTable báo cho chủ bàn
  draw();
}

cv.addEventListener('pointerdown', (e) => {
  if (e.button > 0 || !cur || !view) return;
  const p = local(e);
  pts.set(e.pointerId, p);
  if (pts.size > 1) { if (drag) release(false); return; } // thêm ngón thứ hai: thả mảnh, chuyển sang phóng
  const w = world(p), k = live ? pieceAt(cur.groups, w.x, w.y, cur.n) : -1;
  if (k < 0) return;
  const g = cur.groups[k];
  drag = { g, x: g.x, y: g.y, gx: w.x - g.x, gy: w.y - g.y, sx: p.x, sy: p.y, moved: false };
  draw();
});
// Nghe ở window: bàn được gắn lại vào trang khi có tin mới, canvas khi đó mất quyền giữ con trỏ.
addEventListener('pointermove', (e) => {
  const old = pts.get(e.pointerId);
  if (!old) return;
  const p = local(e);
  pts.set(e.pointerId, p);
  if (pts.size > 1) {
    const [, o] = [...pts].find(([id]) => id !== e.pointerId), far = (q) => Math.max(20, Math.hypot(q.x - o.x, q.y - o.y));
    moveTo(view.s, view.x + (p.x - old.x) / 2, view.y + (p.y - old.y) / 2);
    zoom(far(p) / far(old), (p.x + o.x) / 2, (p.y + o.y) / 2);
  } else if (drag) {
    drag.moved ||= Math.hypot(p.x - drag.sx, p.y - drag.sy) > 6;
    if (drag.moved) { follow(p); draw(); }
  } else moveTo(view.s, view.x + p.x - old.x, view.y + p.y - old.y);
});
const lift = (e) => { if (pts.delete(e.pointerId) && drag) release(e.type === 'pointerup'); };
addEventListener('pointerup', lift);
addEventListener('pointercancel', lift);
cv.addEventListener('wheel', (e) => { e.preventDefault(); if (view) { const p = local(e); zoom(Math.exp(-e.deltaY * 0.0015), p.x, p.y); } }, { passive: false });
new ResizeObserver(() => { if (cur && box.clientWidth) { if (whole) fit(); else moveTo(view.s, view.x, view.y); } }).observe(box);

// ---------------- Màn chơi ----------------
let tick = null;

function renderTable(v, api) {
  table = api;
  if (cur?.seed !== v.seed) open(v);
  const { me, nameOf, hostNow, send } = api;
  const mine = v.done.findIndex((d) => d.id === me), playing = v.waitingOn.includes(me), peek = hostNow() < v.startAt && playing;
  live = playing && !peek && !!cur.atlas;
  if (!live && drag) release(false);
  // Đã ghép xong mà chủ bàn chưa ghi nhận (vừa xong, hoặc rớt mạng đúng lúc đó) thì báo; nối lại mạng màn vẽ lại nên tự báo lại.
  if (live && cur.groups.length === 1 && !api.pending) setTimeout(() => send({ type: 'done' }));

  const left = () => `Nhớ kỹ ảnh nhé, còn ${Math.max(0, Math.ceil((v.startAt - hostNow()) / 1000))} giây`;
  const time = () => '⏱ ' + fmt(mine >= 0 ? v.done[mine].ms : Math.max(0, hostNow() - v.startAt));
  const clock = el('b', {}, time()), wait = el('div', { role: 'timer' }, left());
  clearInterval(tick);
  if (playing) tick = setInterval(() => {
    if (peek && hostNow() >= v.startAt) return api.rerender();
    clock.textContent = time(); wait.textContent = left();
  }, 250);

  const cover = cur.failed ? el('div', { class: 'cover' }, 'Chưa tải được ảnh.', el('button', { class: 'btn', onclick: () => { cutPic(cur); api.rerender(); } }, 'Thử lại'))
    : peek ? el('div', { class: 'cover' }, el('img', { src: urlOf(v.img), alt: IMAGES[v.img].name }), wait)
      : cur.atlas ? null : el('div', { class: 'cover' }, 'Đang tải ảnh…');
  box.replaceChildren(...[cv, cover].filter(Boolean));
  draw();

  const ranks = v.done.map((d, i) => `${i + 1}. ${d.id === me ? 'Bạn' : nameOf(d.id)} ${fmt(d.ms)}`).join(' · ');
  const say = mine >= 0 ? `Bạn về thứ ${mine + 1}! Chờ mọi người ghép nốt…` : v.quit.includes(me) ? 'Bạn đã bỏ cuộc. Chờ mọi người ghép nốt…'
    : peek ? 'Hết giờ là không xem lại ảnh được nữa.' : LEVELS[v.level].spin ? 'Kéo mảnh để ghép, chạm vào mảnh để xoay.' : 'Kéo mảnh để ghép, đúng chỗ thì tự dính.';
  return [
    el('div', { class: 'sides' }, el('span', {}, `${LEVELS[v.level].name} · ${count(v.level)} mảnh`), clock),
    api.endPanel || el('div', { class: 'status' + (playing ? ' me' : ''), role: 'status' }, say, ranks && !v.winner ? el('div', { class: 'muted' }, '🏁 ' + ranks) : null),
    box,
    el('div', { class: 'tools' },
      el('button', { class: 'btn btn-small', 'aria-label': 'Phóng to', onclick: () => zoom(1.5) }, '➕'),
      el('button', { class: 'btn btn-small', 'aria-label': 'Thu nhỏ', onclick: () => zoom(1 / 1.5) }, '➖'),
      el('button', { class: 'btn btn-small', onclick: fit }, '⌖ Toàn bàn'),
      playing ? el('button', { class: 'btn btn-small', onclick: () => confirm('Bỏ cuộc ván này? Bạn sẽ không được xếp hạng.') && send({ type: 'quit' }) }, '🏳️ Bỏ cuộc') : null),
  ];
}

// Chủ bàn chọn ảnh và mức; người khác chỉ xem lựa chọn (set = null).
function setupPanel(config, set) {
  const level = LEVELS[config?.level] ? config.level : 0, img = IMAGES[config?.img] ? config.img : 0;
  loadPic(img).catch(() => {}); // tải trước; hỏng thì vào ván có nút Thử lại
  const opt = (on, cls, pick, ...kids) => el('button', { type: 'button', role: 'radio', 'aria-checked': String(on), class: cls, disabled: !set, onclick: () => set({ level, img, ...pick }) }, ...kids);
  return el('div', { class: 'card-tile stack' },
    el('h3', { style: 'margin:0' }, 'Ảnh'),
    el('div', { class: 'pics', role: 'radiogroup', 'aria-label': 'Chọn ảnh' }, IMAGES.map(({ name }, i) => ((set || i === img) && opt(i === img, 'pic' + (i === img ? ' on' : ''), { img: i }, el('img', { src: urlOf(i, '-nho'), alt: '' }), name)))),
    el('h3', { style: 'margin:0' }, 'Mức khó'),
    el('div', { class: 'row', role: 'radiogroup', 'aria-label': 'Chọn mức khó' }, LEVELS.map((l, i) => ((set || i === level) && opt(i === level, 'btn btn-small' + (i === level ? ' btn-primary' : ''), { level: i }, `${l.name} · ${count(i)} mảnh${l.spin ? ' + xoay' : ''}`)))),
    count(level) > 1000 ? el('small', { class: 'muted' }, 'Mức này thường mất nhiều giờ, nên chơi trên máy tính. Chỗ đang ghép được lưu trên từng máy; đừng bấm Đóng phòng khi còn muốn ghép tiếp.') : null);
}

const RULES = [
  ['Mục tiêu', 'Cả phòng ghép cùng một ảnh, cắt và xáo giống nhau, mỗi người một bàn riêng. Ai ghép xong trước thì thắng.'],
  ['Xem ảnh', 'Ảnh gốc chỉ hiện lúc đầu ván (10 giây, Siêu khó 15 giây, Siêu siêu khó 60 giây), sau đó không xem lại được.'],
  ['Ghép', 'Kéo mảnh đi đâu trên bàn cũng được. Đặt sát đúng mảnh hàng xóm thì tự dính, từ đó kéo cả cụm. Ghép ở góc nào của bàn cũng được.'],
  ['Xoay', 'Chỉ ở mức Siêu khó: chạm vào mảnh để xoay. Mảnh đúng chiều mới dính.'],
  ['Xem bàn', 'Hai ngón (máy tính: lăn chuột) để phóng to, thu nhỏ. Kéo chỗ trống để dời bàn.'],
  ['Xếp hạng', 'Có người xong thì những người còn lại ghép tiếp để xếp hạng. Không muốn ghép nữa thì bấm Bỏ cuộc.'],
];

runTable({
  rules: RULES,
  gameCode: 'G', minPlayers: 1, maxPlayers: 8,
  setup: { initial: { level: 0, img: 0 }, render: setupPanel, public: true },
  engine: { start: (ids, opts) => start(ids, opts), apply: (s, id, a) => apply(s, id, a), viewFor, forceSkip },
  renderTable,
  soundOf: (p, v) => (v.done.length > p.done.length ? 'card' : null),
  resultOf: (v, nameOf) => ({
    title: v.winner === NONE ? 'Không ai ghép xong' : `🏆 ${nameOf(v.winner)} ghép xong đầu tiên`,
    reason: `${IMAGES[v.img].name} · ${LEVELS[v.level].name} · ${count(v.level)} mảnh`,
    lines: [...v.done.map((d, i) => `Hạng ${i + 1}: ${nameOf(d.id)} (${fmt(d.ms)})`), ...v.quit.map((id) => `Bỏ cuộc: ${nameOf(id)}`)],
  }),
});
