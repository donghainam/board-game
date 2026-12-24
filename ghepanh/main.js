import { el, store } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { confirmBox } from '../shared/confirm.js';
import { play } from '../shared/sound.js';
import { fmt, rankLines } from '../shared/race.js';
import { start, apply, viewFor, forceSkip, deal, drop, turn, pieceAt, boardSize, homeOf, outline, LEVELS, IMAGES, NONE } from './engine.js';

const urlOf = (img, small = '') => new URL(`./anh/${IMAGES[img].file}${small}.webp`, import.meta.url).href;
const count = (level) => { const { w, h } = boardSize(LEVELS[level].n); return w * h; };
const levelName = (level) => `${LEVELS[level].name} · ${count(level)} mảnh${LEVELS[level].spin ? ' + xoay' : ''}`;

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
const KEY = 'bg.ghepanh'; // { seed, groups, tray }: chỗ đang ghép dở của ván gần nhất trên máy này
const PAD = 8; // px chừa quanh khung ghép
const EDGE = 0.3; // phần chừa quanh mỗi mảnh cho ngàm, phải lớn hơn TAB trong engine.js
let cur = null; // { seed, level, img, n, cut, groups, tray, atlas, failed }
let live = false; // đang được kéo mảnh
let table = null; // api của runTable ở lần vẽ gần nhất
let view = null; // { s: số px mỗi cạnh mảnh, x, y: góc khung trên canvas }
let whole = true; // đang xem trọn khung: đổi cỡ màn hình thì canh lại
let drag = null; // { g, tray: lấy từ khay, x, y, gx, gy, sx, sy, moved, pan: được trượt khung }
let sx = 0, resetScroll = false; // khay đang cuộn tới đâu; gắn lại vào trang thì trình duyệt đưa về 0
const pts = new Map(); // ngón tay / chuột đang chạm bàn

const cv = el('canvas', { role: 'img', 'aria-label': 'Khung ghép ảnh và khay mảnh, kéo mảnh bằng chuột hoặc ngón tay' }), ctx = cv.getContext('2d');
// Khay là lớp trong suốt nằm trên canvas, chỉ để trình duyệt lo việc cuộn ngang; mảnh trong khay vẫn vẽ trên canvas.
const long = el('div'), trayEl = el('div', { class: 'tray', 'aria-label': 'Khay mảnh, vuốt ngang để xem thêm' }, long);
const box = el('div', { class: 'jig' }, cv, trayEl);

function restore(seed, level) {
  try {
    const old = JSON.parse(store.get(KEY));
    if (old.seed === seed && new Set([...old.groups, ...old.tray].flatMap((g) => g.ps)).size === count(level)) return { groups: old.groups, tray: old.tray };
  } catch {}
  return null;
}

function open({ seed, level, img }) {
  const { n } = LEVELS[level], cut = deal(level, seed);
  cur = { seed, level, img, n, cut, groups: [], tray: cut.tray, ...restore(seed, level), atlas: null, failed: false };
  drag = null; view = null; whole = true; sx = 0; pts.clear();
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

// Cắt sẵn mọi mảnh vào một canvas, khoảng 2458×3277 ở mọi mức: dưới giới hạn 4096×4096 của Safari iOS đời cũ.
function cutAll(pic, { n, cut }) {
  const u = Math.floor(pic.naturalWidth / n), cell = Math.round(u * (1 + 2 * EDGE)), src = pic.naturalWidth / n;
  const at = el('canvas', { width: cell * n, height: cell * boardSize(n).h }), a = at.getContext('2d');
  for (let i = 0; i < n * boardSize(n).h; i++) {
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

const done = () => cur.groups.length === 1 && !cur.tray.length;
const room = () => trayEl.offsetTop; // chiều cao phần khung, dưới đó là khay
const fitScale = () => { const b = boardSize(cur.n); return Math.min((box.clientWidth - 2 * PAD) / b.w, (room() - 2 * PAD) / b.h); };
function moveTo(s, x, y) { // khung nhỏ hơn chỗ trống thì đứng yên chính giữa; phóng to thì không trượt lố quá mép ảnh
  const b = boardSize(cur.n), stay = (v, size, space) => (size <= space ? (space - size) / 2 : Math.min(PAD, Math.max(space - PAD - size, v)));
  whole = s <= fitScale();
  view = { s, x: stay(x, b.w * s, box.clientWidth), y: stay(y, b.h * s, room()) };
  draw();
}
const fit = () => moveTo(fitScale(), 0, 0);
// Khay: xếp từ trên xuống rồi sang phải, mức nhiều mảnh thì 3 hàng cho đỡ dài. cell: px mỗi ô.
const trayGrid = () => { const rows = cur.n > 20 ? 3 : 2; return { rows, cell: trayEl.clientHeight / rows }; };
const trayAt = (p) => { const { rows, cell } = trayGrid(); return Math.floor((p.x + trayEl.scrollLeft) / cell) * rows + Math.min(rows - 1, Math.floor((p.y - room()) / cell)); };
function zoom(k, px = box.clientWidth / 2, py = room() / 2) {
  const min = fitScale(), s = Math.min(Math.max(160, min), Math.max(min, view.s * k)), q = s / view.s;
  moveTo(s, px - (px - view.x) * q, py - (py - view.y) * q);
}

// Nền: mọi mảnh trừ cụm đang kéo, vẽ sẵn ở cỡ màn hình. Kéo mảnh thì chỉ dán nền rồi vẽ cụm đó.
// Dời / phóng khi còn nhiều mảnh (1200 mảnh trên máy chậm mất gần 0,1 giây mỗi lần vẽ) thì dán tạm nền cũ theo góc nhìn mới,
// cách 4 lần thời gian vẽ mới vẽ lại một lần; ít mảnh thì vẽ nhanh nên khung nào cũng là hình mới.
const base = { cv: el('canvas'), view: null, groups: null, g: null, atlas: null, at: 0, cost: 0 };
let frame = 0, later = null;
const draw = () => { frame ||= requestAnimationFrame(paint); };

function drawPiece(c, p, rot, px, py) { // đơn vị của c là 1 cạnh mảnh
  const { c: col, r: row } = homeOf(p, cur.n), a = cur.atlas;
  if (rot) { c.save(); c.translate(px + 0.5, py + 0.5); c.rotate(rot * Math.PI / 2); c.translate(-px - 0.5, -py - 0.5); }
  c.drawImage(a.at, col * a.cell, row * a.cell, a.cell, a.cell, px - EDGE, py - EDGE, a.size, a.size);
  if (rot) c.restore();
}
function drawGroups(c, dpr, list) { // list: [[cụm, x, y], …]
  const { s, x, y } = view, x0 = -x / s - 1.5, y0 = -y / s - 1.5, x1 = x0 + box.clientWidth / s + 2, y1 = y0 + box.clientHeight / s + 2;
  c.setTransform(dpr * s, 0, 0, dpr * s, dpr * x, dpr * y);
  for (const [g, gx, gy] of list) for (const p of g.ps) {
    const { c: col, r: row } = homeOf(p, cur.n), px = col + gx, py = row + gy;
    if (px >= x0 && py >= y0 && px <= x1 && py <= y1) drawPiece(c, p, g.rot, px, py);
  }
}
function drawTray(dpr) {
  const { rows, cell } = trayGrid(), u = cell / (1 + 2 * EDGE), top = room();
  const list = drag?.moved ? cur.tray.filter((g) => g !== drag.g) : cur.tray;
  long.style.width = Math.ceil(list.length / rows) * cell + 'px';
  if (resetScroll) { trayEl.scrollLeft = sx; resetScroll = false; }
  const left = trayEl.scrollLeft, from = Math.floor(left / cell) * rows, to = Math.ceil((left + box.clientWidth) / cell) * rows;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#2b1c12';
  ctx.fillRect(0, top, box.clientWidth, box.clientHeight - top);
  if (!cur.atlas) return;
  for (let k = from; k < Math.min(to, list.length); k++) {
    ctx.setTransform(dpr * u, 0, 0, dpr * u, dpr * (Math.floor(k / rows) * cell - left), dpr * (top + (k % rows) * cell));
    drawPiece(ctx, list[k].ps[0], list[k].rot, EDGE, EDGE);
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
  ctx.fillStyle = '#7d5a3d';
  ctx.fillRect(view.x * dpr, view.y * dpr, b.w * view.s * dpr, b.h * view.s * dpr);
  if (cur.atlas) {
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
  }
  drawTray(dpr);
  if (drag && (drag.moved || !drag.tray)) drawGroups(ctx, dpr, [[drag.g, drag.x, drag.y]]);
}

// Đang phóng to mà kéo mảnh ra sát mép thì phần ảnh trong khung tự trượt theo. Mảnh lấy từ khay phải vào hẳn trong khung đã, kẻo mới đi ngang mép dưới đã trượt.
function edgePan() {
  const [p] = pts.values(), m = 36, side = (v, size) => (v < m ? 8 : v > size - m ? -8 : 0);
  if (p.y > room()) return; // đang ở trên khay
  const dx = side(p.x, box.clientWidth), dy = side(p.y, room()), old = view;
  if (!dx && !dy) { drag.pan = true; return; }
  if (!drag.pan) return;
  moveTo(view.s, view.x + dx, view.y + dy); // moveTo gọi draw() nên khung sau trượt tiếp
  if (old.x === view.x && old.y === view.y) { view = old; cancelAnimationFrame(frame); frame = 0; return; } // tới giới hạn rồi thì thôi
  follow(p);
}

const world = (p) => ({ x: (p.x - view.x) / view.s, y: (p.y - view.y) / view.s });
const follow = (p) => { const w = world(p); drag.x = w.x - drag.gx; drag.y = w.y - drag.gy; };
const local = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

function release(type) { // type: 'pointerup', 'pointercancel', hoặc trống khi bị ngắt giữa chừng
  const d = drag, { groups, tray } = cur, k = groups.indexOf(d.g);
  drag = null;
  if (d.moved && d.at.y > room() && d.g.ps.length === 1) { // mảnh lẻ thả xuống khay: chen vào đúng chỗ thả
    cur.groups = groups.filter((g) => g !== d.g);
    cur.tray = tray.filter((g) => g !== d.g);
    cur.tray = cur.tray.toSpliced(trayAt(d.at), 0, d.g);
  } else if (d.moved && !(d.tray && type === 'pointercancel')) { // khay: trình duyệt giành ngón tay để cuộn thì mảnh ở lại khay
    cur.tray = tray.filter((g) => g !== d.g);
    cur.groups = d.tray ? drop([...groups, d.g], groups.length, d.x, d.y, cur.n) : drop(groups, k, d.x, d.y, cur.n);
  } else if (type === 'pointerup' && !d.moved && LEVELS[cur.level].spin) {
    if (d.tray) cur.tray = tray.map((g) => (g === d.g ? { ...g, rot: (g.rot + 1) % 4 } : g));
    else cur.groups = turn(groups, k, cur.n);
  }
  if (cur.groups !== groups || cur.tray !== tray) store.set(KEY, JSON.stringify({ seed: cur.seed, groups: cur.groups, tray: cur.tray }));
  if (cur.groups.length + cur.tray.length < groups.length + tray.length) { play('tap'); navigator.vibrate?.(20); }
  if (done()) table.rerender(); // xong: renderTable báo cho chủ bàn
  draw();
}

cv.addEventListener('pointerdown', (e) => {
  if (e.button > 0 || !cur || !view) return;
  const p = local(e);
  pts.set(e.pointerId, p);
  if (pts.size > 1) { if (drag) release(); return; } // thêm ngón thứ hai: thả mảnh, chuyển sang phóng
  const w = world(p), k = live ? pieceAt(cur.groups, w.x, w.y, cur.n) : -1;
  if (k < 0) return;
  const g = cur.groups[k];
  drag = { g, x: g.x, y: g.y, gx: w.x - g.x, gy: w.y - g.y, sx: p.x, sy: p.y, at: p, moved: false, pan: true };
  draw();
});
trayEl.addEventListener('pointerdown', (e) => {
  const p = local(e);
  if (e.button > 0 || !live || pts.size || p.y - room() >= trayEl.clientHeight) return; // dưới nữa là thanh cuộn
  const g = cur.tray[trayAt(p)];
  if (!g) return;
  const { cell } = trayGrid(), { c, r } = homeOf(g.ps[0], cur.n), part = (v) => Math.min(1, Math.max(0, (v / cell % 1) * (1 + 2 * EDGE) - EDGE)); // cầm chỗ nào của mảnh thì giữ chỗ đó
  pts.set(e.pointerId, p);
  drag = { g, tray: true, x: 0, y: 0, gx: c + part(p.x + trayEl.scrollLeft), gy: r + part(p.y - room()), sx: p.x, sy: p.y, at: p, moved: false, pan: false };
});
trayEl.addEventListener('scroll', () => { if (!resetScroll) { sx = trayEl.scrollLeft; draw(); } });
trayEl.addEventListener('wheel', (e) => { e.preventDefault(); trayEl.scrollLeft += e.deltaX + e.deltaY; }, { passive: false });
trayEl.addEventListener('touchmove', (e) => { if (drag?.moved) e.preventDefault(); }, { passive: false }); // đã nhấc mảnh lên thì khay không cuộn nữa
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
    // Ngón tay vuốt ngang trong khay là cuộn, kéo lên xuống mới là nhấc mảnh.
    drag.moved ||= Math.hypot(drag.tray && e.pointerType !== 'mouse' ? 0 : p.x - drag.sx, p.y - drag.sy) > 6;
    drag.at = p;
    if (drag.moved) { follow(p); draw(); }
  } else moveTo(view.s, view.x + p.x - old.x, view.y + p.y - old.y);
});
const lift = (e) => { if (pts.delete(e.pointerId) && drag) release(e.type); };
addEventListener('pointerup', lift);
addEventListener('pointercancel', lift);
cv.addEventListener('wheel', (e) => { e.preventDefault(); if (view) { const p = local(e); zoom(Math.exp(-e.deltaY * 0.0015), p.x, p.y); } }, { passive: false });
new ResizeObserver(() => { if (cur && box.clientWidth) { if (whole || !view) fit(); else moveTo(view.s, view.x, view.y); } }).observe(box);

// ---------------- Màn chơi ----------------
let tick = null;

function renderTable(v, api) {
  table = api;
  if (cur?.seed !== v.seed) open(v);
  const { me, nameOf, hostNow, send } = api;
  const mine = v.done.findIndex((d) => d.id === me), playing = v.waitingOn.includes(me), peek = hostNow() < v.startAt && playing;
  live = playing && !peek && !!cur.atlas;
  if (!live && drag) release();
  // Đã ghép xong mà chủ bàn chưa ghi nhận (vừa xong, hoặc rớt mạng đúng lúc đó) thì báo; nối lại mạng màn vẽ lại nên tự báo lại.
  if (live && done() && !api.pending) setTimeout(() => send({ type: 'done' }));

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
  box.replaceChildren(...[cv, trayEl, cover].filter(Boolean));
  resetScroll = true;
  draw();

  const ranks = v.done.map((d, i) => `${i + 1}. ${d.id === me ? 'Bạn' : nameOf(d.id)} ${fmt(d.ms)}`).join(' · ');
  const say = mine >= 0 ? `Bạn về thứ ${mine + 1}! Chờ mọi người ghép nốt…` : v.quit.includes(me) ? 'Bạn đã bỏ cuộc. Chờ mọi người ghép nốt…'
    : peek ? 'Hết giờ là không xem lại ảnh được nữa.' : LEVELS[v.level].spin ? 'Kéo mảnh lên khung, chạm để xoay.' : 'Kéo mảnh từ khay lên khung để ghép.';
  return [
    el('div', { class: 'sides' }, levelPick(v, api), clock),
    api.endPanel || el('div', { class: 'status' + (playing ? ' me' : ''), role: 'status' }, say),
    box,
    el('div', { class: 'tools' },
      el('button', { class: 'btn btn-small', 'aria-label': 'Phóng to', onclick: () => zoom(1.5) }, '➕'),
      el('button', { class: 'btn btn-small', 'aria-label': 'Thu nhỏ', onclick: () => zoom(1 / 1.5) }, '➖'),
      el('button', { class: 'btn btn-small', onclick: fit }, '⌖ Trọn khung'),
      playing ? el('button', { class: 'btn btn-small', onclick: async () => await confirmBox('Bỏ cuộc ván này? Bạn sẽ không được xếp hạng.') && send({ type: 'quit' }) }, '🏳️ Bỏ cuộc') : null),
    ranks && !v.winner ? el('div', { class: 'muted', role: 'status', style: 'text-align:center' }, '🏁 ' + ranks) : null, // để dưới bàn: hiện ra không đẩy khung đi chỗ khác
  ];
}

// Chủ bàn đổi mức ngay trên bàn. Mức khác là cắt lại ảnh nên phải vào ván mới; hỏi lại trước vì cả phòng mất phần đang ghép.
function levelPick(v, { newRound }) {
  if (!newRound) return el('span', {}, levelName(v.level));
  return el('select', { class: 'input level', 'aria-label': 'Đổi mức khó', onchange: async (e) => {
    const level = Number(e.target.value);
    e.target.value = v.level; // chưa đồng ý thì vẫn hiện mức đang chơi
    if (await confirmBox(`Vào ván mới ở mức ${levelName(level)}?${v.winner ? '' : ' Cả phòng sẽ mất phần đang ghép, ván này không ai được tính thắng.'}`)) newRound({ level, img: v.img });
  } }, LEVELS.map((_, i) => el('option', { value: i, selected: i === v.level }, levelName(i))));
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
    el('div', { class: 'row', role: 'radiogroup', 'aria-label': 'Chọn mức khó' }, LEVELS.map((_, i) => ((set || i === level) && opt(i === level, 'btn btn-small' + (i === level ? ' btn-primary' : ''), { level: i }, levelName(i))))),
    count(level) > 1000 ? el('small', { class: 'muted' }, 'Mức này thường mất nhiều giờ, nên chơi trên máy tính. Chỗ đang ghép được lưu trên từng máy; đừng bấm Đóng phòng khi còn muốn ghép tiếp.') : null);
}

const RULES = [
  ['Mục tiêu', 'Cả phòng ghép cùng một ảnh, cắt và xáo giống nhau, mỗi người một khung riêng. Ai ghép xong trước thì thắng.'],
  ['Xem ảnh', 'Ảnh gốc chỉ hiện lúc đầu ván (10 giây, Siêu khó 15 giây, Siêu siêu khó 60 giây), sau đó không xem lại được.'],
  ['Ghép', 'Kéo mảnh từ khay lên khung, thả đâu nằm đó. Đặt sát đúng mảnh hàng xóm thì tự dính, từ đó kéo cả cụm. Mảnh lẻ kéo xuống khay thì cất lại được.'],
  ['Khay', 'Vuốt ngang (máy tính: lăn chuột) để xem thêm mảnh, kéo mảnh lên để lấy ra.'],
  ['Xoay', 'Chỉ ở mức Siêu khó: chạm vào mảnh để xoay. Mảnh đúng chiều mới dính.'],
  ['Phóng to', 'Hai ngón (máy tính: lăn chuột) trên khung để phóng to, thu nhỏ. Đang phóng to thì kéo chỗ trống để xem phần khác.'],
  ['Xếp hạng', 'Có người xong thì những người còn lại ghép tiếp để xếp hạng. Không muốn ghép nữa thì bấm Bỏ cuộc.'],
  ['Đổi mức khó', 'Chủ bàn bấm vào tên mức ở góc trên bàn. Ảnh giữ nguyên nhưng cắt lại, cả phòng vào ván mới.'],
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
    reason: `${IMAGES[v.img].name} · ${levelName(v.level)}`,
    lines: rankLines(v, nameOf),
  }),
});
