// Màn chơi Xếp khối: chơi một mình ngay trên máy, không cần phòng (ANam chốt). Luật ở engine.js.
import { el, store, toast } from '../shared/lobby.js';
import { play, soundButton } from '../shared/sound.js';
import { calm } from '../shared/motion.js';
import { SHAPES, SIZE, EASY, start, fits, hasRoom, land, put, restore } from './engine.js';

// ---------------- Lưu trên máy ----------------
const KEY = 'bg.xepkhoi'; // { best: kỷ lục, was: kỷ lục trước ván này, game: ván đang dở }
let old = {};
try { old = JSON.parse(store.get(KEY)) || {}; } catch {}
const count = (n) => (Number.isInteger(n) && n > 0 ? n : 0);
let s = restore(old.game), best = Math.max(count(old.best), s?.score ?? 0), was = s ? count(old.was) : best;
s ??= start();
const save = () => store.set(KEY, JSON.stringify({ best, was, game: s.over ? null : s }));

// ---------------- Khung màn chơi ----------------
const num = (n) => n.toLocaleString('vi-VN');
const bestBox = el('b'), scoreBox = el('b');
const board = el('canvas', { class: 'board', role: 'img' }), g = board.getContext('2d');
const slots = [0, 1, 2].map((k) => el('button', { type: 'button', class: 'slot', onpointerdown: (e) => grab(e, k), onclick: () => pick(k) }, el('canvas')));
const tray = el('div', { class: 'tray', role: 'group', 'aria-label': 'Khay 3 khối', oncontextmenu: (e) => e.preventDefault() }, slots);
const stage = el('div', { class: 'stage' }, el('div', { class: 'frame' }, board), tray), held = el('canvas', { class: 'held', 'aria-hidden': 'true' });
const live = el('div', { class: 'muted', role: 'status', style: 'text-align:center;min-height:1.45em' });
document.getElementById('app').append(el('div', { class: 'play stack' },
  el('div', { class: 'head' }, el('div', {}, el('small', {}, 'Kỷ lục'), bestBox), el('button', { class: 'btn btn-small', onclick: () => (s.over || !s.score || confirm('Bỏ ván đang chơi dở?')) && again() }, '↻ Chơi lại'), el('div', { class: 'now' }, el('small', {}, 'Điểm'), scoreBox)),
  stage, live));

function again() {
  s = start(); was = best; fx = []; hold = null;
  stage.querySelector('.over')?.remove();
  live.textContent = '';
  paint(); save();
}

// ---------------- Vẽ gỗ ----------------
const WOOD = [null, '#b5613a', '#e3b673', '#d99a4e', '#c98242', '#efd09a', '#bd7a55']; // đều tương phản với ô trống từ 3:1 trở lên
const VOID = '#3d2614', VANISH = 250, RISE = 900; // ms

function tile(c, x, y, z, color, alpha = 1) {
  const r = z * 0.14, p = z * 0.02;
  c.globalAlpha = alpha;
  c.fillStyle = WOOD[color];
  c.beginPath(); c.roundRect(x + p, y + p, z - 2 * p, z - 2 * p, r); c.fill();
  c.strokeStyle = 'rgb(90 47 16 / .35)'; c.lineWidth = Math.max(1, z * 0.045); // vân gỗ
  c.beginPath();
  c.moveTo(x + z * 0.14, y + z * 0.42); c.quadraticCurveTo(x + z * 0.45, y + z * 0.28, x + z * 0.86, y + z * 0.42);
  c.moveTo(x + z * 0.14, y + z * 0.64); c.quadraticCurveTo(x + z * 0.52, y + z * 0.76, x + z * 0.86, y + z * 0.64);
  c.stroke();
  c.fillStyle = 'rgb(255 255 255 / .4)'; c.fillRect(x + r, y + z * 0.06, z - 2 * r, z * 0.08);
  c.fillStyle = 'rgb(0 0 0 / .28)'; c.fillRect(x + r, y + z * 0.86, z - 2 * r, z * 0.09);
  c.globalAlpha = 1;
}
// Vẽ riêng một khối vào canvas của nó, mỗi ô cạnh z px.
function pieceOn(canvas, id, z) {
  const { w, h, cells, color } = SHAPES[id], dpr = window.devicePixelRatio || 1, u = Math.round(z * dpr);
  canvas.width = w * u; canvas.height = h * u;
  canvas.style.width = `${w * z}px`; canvas.style.height = `${h * z}px`;
  const c = canvas.getContext('2d');
  for (const [i, j] of cells) tile(c, i * u, j * u, u, color);
}

let fx = [], raf = 0; // fx: hiệu ứng đang chạy: ô đang biến mất { t0, ms, tiles } hoặc chữ điểm { t0, ms, text, x, y }
const redraw = () => { raf ||= requestAnimationFrame(draw); };
function draw(now) {
  raf = 0;
  const u = board.width / SIZE, at = (n) => Math.round(n * u);
  g.fillStyle = '#2b1a0d'; g.fillRect(0, 0, board.width, board.height);
  s.cells.forEach((color, i) => {
    const x = at(i % SIZE), y = at(i >> 3), z = at(1);
    g.fillStyle = VOID; g.beginPath(); g.roundRect(x + 1, y + 1, z - 2, z - 2, z * 0.12); g.fill();
    if (color) tile(g, x, y, z, color);
  });
  if (hold?.x != null) shade(u, at);
  fx = fx.filter((f) => now < f.t0 + f.ms);
  for (const f of fx) {
    const p = Math.max(0, (now - f.t0) / f.ms);
    for (const [i, color] of f.tiles || []) if (!s.cells[i]) { const z = u * (1 - p); tile(g, (i % SIZE) * u + (u - z) / 2, (i >> 3) * u + (u - z) / 2, z, color, 1 - p * p); }
    if (!f.text) continue;
    g.globalAlpha = Math.min(1, 2 - 2 * p);
    g.font = `800 ${u * 0.72}px system-ui, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round';
    const half = g.measureText(f.text).width / 2 + u * 0.15, x = Math.min(board.width - half, Math.max(half, f.x * u)), y = Math.max(u, f.y * u - p * u * 0.8);
    g.lineWidth = u * 0.16; g.strokeStyle = '#2b1a0d'; g.strokeText(f.text, x, y);
    g.fillStyle = '#ffd98a'; g.fillText(f.text, x, y);
    g.globalAlpha = 1;
  }
  if (fx.length) redraw();
}
// Bóng của khối đang cầm và viền cam quanh các hàng, cột sắp xoá.
function shade(u, at) {
  const { id, x, y } = hold, ok = fits(s.cells, id, x, y);
  for (const [i, j] of SHAPES[id].cells) {
    if (ok) tile(g, at(x + i), at(y + j), at(1), SHAPES[id].color, 0.5);
    else { g.strokeStyle = '#ff8787'; g.lineWidth = u * 0.07; g.setLineDash([u * 0.16, u * 0.12]); g.strokeRect((x + i + 0.12) * u, (y + j + 0.12) * u, u * 0.76, u * 0.76); g.setLineDash([]); }
  }
  if (!ok) return;
  const { gone } = land(s.cells, id, x, y);
  g.strokeStyle = '#ff7a2e'; g.lineWidth = u * 0.1; g.lineCap = 'round';
  g.beginPath();
  for (const c of gone) {
    const a = c % SIZE, b = c >> 3, e = u * 0.05, l = a * u + e, r = (a + 1) * u - e, t = b * u + e, d = (b + 1) * u - e;
    if (!b || !gone.has(c - SIZE)) { g.moveTo(l, t); g.lineTo(r, t); }
    if (b === SIZE - 1 || !gone.has(c + SIZE)) { g.moveTo(l, d); g.lineTo(r, d); }
    if (!a || !gone.has(c - 1)) { g.moveTo(l, t); g.lineTo(l, d); }
    if (a === SIZE - 1 || !gone.has(c + 1)) { g.moveTo(r, t); g.lineTo(r, d); }
  }
  g.stroke();
}

function paint() {
  const c = board.getBoundingClientRect().width / SIZE;
  bestBox.textContent = num(best); scoreBox.textContent = num(s.score);
  slots.forEach((b, k) => {
    const id = s.tray[k], room = id !== null && hasRoom(s.cells, id), up = hold?.slot === k;
    b.disabled = id === null || s.over;
    b.classList.toggle('no', id !== null && !room);
    b.classList.toggle('up', up && pulling());
    b.classList.toggle('on', up && !pulling());
    b.setAttribute('aria-pressed', String(up));
    b.setAttribute('aria-label', id === null ? 'Chỗ trống' : `Khối ${SHAPES[id].cells.length} ô, ngang ${SHAPES[id].w} dọc ${SHAPES[id].h}${room ? '' : ', hiện không còn chỗ đặt'}`);
    b.firstChild.style.display = id === null ? 'none' : '';
    if (id !== null && c) pieceOn(b.firstChild, id, c / 2);
  });
  board.setAttribute('aria-label', `Bàn 8×8, ${s.cells.filter(Boolean).length} ô đang có khối`);
  redraw();
}

// ---------------- Cầm và đặt khối ----------------
// hold: khối đang cầm { slot, id, x, y: chỗ sắp đặt (x null là ngoài bàn), pointer: ngón tay hoặc chuột đang kéo, không có là đang cầm bằng phím hay chạm }
let hold = null, dragged = false;
const pulling = () => hold?.pointer != null; // chuột trên Firefox có pointerId bằng 0
const inside = (v, len) => Math.min(SIZE - len, Math.max(0, v));

function grab(e, slot) {
  if (e.button || pulling() || s.over || s.tray[slot] === null) return;
  dragged = false;
  hold = { slot, id: s.tray[slot], x: null, y: null, pointer: e.pointerId, sx: e.clientX, sy: e.clientY, twice: hold?.slot === slot };
  pieceOn(held, hold.id, board.getBoundingClientRect().width / SIZE);
  document.body.append(held);
  play('tap');
  paint();
  drag(e);
}
function drag(e) {
  if (e.pointerId !== hold?.pointer) return;
  const r = board.getBoundingClientRect(), c = r.width / SIZE, { w, h } = SHAPES[hold.id];
  // Ngón tay che khối nên khối nằm cao hơn ngón tay; chuột thì cầm ngay giữa khối.
  const left = e.clientX - (w * c) / 2, top = e.clientY - (e.pointerType === 'mouse' ? (h * c) / 2 : (h + 0.8) * c);
  dragged ||= Math.hypot(e.clientX - hold.sx, e.clientY - hold.sy) > 6;
  held.style.transform = `translate(${left}px, ${top}px)`;
  let x = Math.round((left - r.left) / c), y = Math.round((top - r.top) / c);
  if (!dragged || !fits(s.cells, hold.id, x, y)) x = y = null;
  if (x !== hold.x || y !== hold.y) { hold.x = x; hold.y = y; redraw(); }
}
function release(e) {
  if (e.pointerId !== hold?.pointer) return;
  held.remove();
  dragged ||= hold.twice; // chạm lần nữa vào khối đang cầm là bỏ xuống
  setTimeout(() => { dragged = false; }); // click nếu có thì tới ngay sau pointerup
  if (e.type === 'pointerup' && hold.x !== null) return place();
  hold = null;
  paint();
}
addEventListener('pointermove', drag);
addEventListener('pointerup', release);
addEventListener('pointercancel', release);

// Chạm hoặc bấm Enter vào khối mà không kéo: cầm khối, rồi chạm bàn hoặc dùng phím mũi tên và Enter để đặt.
function pick(slot) {
  if (dragged) return; // vừa kéo xong thả lại đúng chỗ cũ
  const id = s.tray[slot];
  if (id === null || s.over) return;
  if (hold?.slot === slot) hold = null;
  else if (!hasRoom(s.cells, id)) { hold = null; toast('Khối này hiện không còn chỗ đặt.'); } else {
    const { w, h } = SHAPES[id], far = (i) => Math.abs((i % SIZE) - (SIZE - w) / 2) + Math.abs((i >> 3) - (SIZE - h) / 2);
    const at = [...s.cells.keys()].filter((i) => fits(s.cells, id, i % SIZE, i >> 3)).sort((a, b) => far(a) - far(b))[0]; // chỗ đặt được gần giữa bàn nhất
    hold = { slot, id, x: at % SIZE, y: at >> 3 };
    tell();
  }
  paint();
}
function tell() {
  const { id, x, y } = hold, ok = fits(s.cells, id, x, y), n = ok ? land(s.cells, id, x, y).lines : 0;
  live.textContent = `Hàng ${y + 1}, cột ${x + 1}: ${ok ? 'đặt được' + (n ? `, xoá ${n} hàng/cột` : '') : 'không đặt được'}.`;
}
function enter() {
  if (!fits(s.cells, hold.id, hold.x, hold.y)) return play('wrong');
  place();
  slots.find((b) => !b.disabled)?.focus();
}
const STEP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
addEventListener('keydown', (e) => {
  if (!hold || pulling() || rules.open) return;
  const { w, h } = SHAPES[hold.id], step = STEP[e.key];
  if (step) { hold.x = inside(hold.x + step[0], w); hold.y = inside(hold.y + step[1], h); tell(); redraw(); }
  else if (e.key === 'Enter' && document.activeElement === slots[hold.slot]) { if (!e.repeat) enter(); } // giữ phím thì không đặt luôn
  else if (e.key === 'Escape') { hold = null; live.textContent = ''; paint(); }
  else return;
  e.preventDefault();
});
board.addEventListener('pointerdown', (e) => {
  if (!hold || pulling()) return;
  const r = board.getBoundingClientRect(), c = r.width / SIZE, { w, h } = SHAPES[hold.id];
  hold.x = inside(Math.round((e.clientX - r.left) / c - w / 2), w); hold.y = inside(Math.round((e.clientY - r.top) / c - h / 2), h);
  if (fits(s.cells, hold.id, hold.x, hold.y)) place(); else { play('wrong'); tell(); redraw(); }
});

function place() {
  const { slot, id, x, y } = hold, prev = s, { gone, lines } = land(prev.cells, id, x, y), shape = SHAPES[id];
  hold = null;
  s = put(prev, slot, x, y);
  best = Math.max(best, s.score);
  if (lines && !calm()) {
    const now = performance.now(), mine = new Set(shape.cells.map(([i, j]) => (y + j) * SIZE + x + i));
    fx.push({ t0: now, ms: VANISH, tiles: [...gone].map((i) => [i, mine.has(i) ? shape.color : prev.cells[i]]) });
    fx.push({ t0: now, ms: RISE, text: `+${num(s.score - prev.score)}`, x: x + shape.w / 2, y: y + shape.h / 2 });
  }
  live.textContent = `+${num(s.score - prev.score)} điểm${lines ? `, xoá ${lines} hàng/cột${s.run > 1 ? `, chuỗi ×${s.run}` : ''}` : ''}.`;
  paint();
  save();
  play('move', -0.18); // tiếng gõ của quân cờ chờ sẵn 0,18 giây cho quân trượt tới, ở đây kêu ngay
  if (lines) play('coin');
  if (s.over) setTimeout(finish, 700, s);
}

function finish(of) {
  if (s !== of) return; // đã sang ván khác
  const record = was > 0 && s.score > was, go = el('button', { class: 'btn btn-primary', onclick: again }, 'Chơi lại');
  play(record ? 'win' : 'end');
  stage.append(el('div', { class: 'over' }, el('div', { class: 'card-tile stack', role: 'alertdialog', 'aria-label': 'Hết ván' },
    el('h2', { style: 'margin:0' }, record ? '🏆 Kỷ lục mới!' : 'Hết chỗ rồi!'),
    el('div', { class: 'pts' }, `${num(s.score)} điểm`),
    el('div', { class: 'muted' }, record ? `Kỷ lục cũ là ${num(was)}, chơi tới lượt ${s.turn}.` : `Kỷ lục ${num(best)}, chơi tới lượt ${s.turn}.`),
    el('div', { class: 'actions' }, go))));
  go.focus();
}

const RULES = [
  ['Mục tiêu', 'Xếp khối vào bàn 8×8, ghi càng nhiều điểm càng tốt. Không giới hạn giờ.'],
  ['Đặt khối', 'Mỗi lượt có 3 khối, kéo từng khối lên bàn, đặt hết cả 3 thì có 3 khối mới. Khối không xoay được. Không kéo được thì chạm khối rồi chạm bàn; dùng bàn phím thì Enter, phím mũi tên, Enter.'],
  ['Xoá', 'Đầy một hàng ngang hoặc một cột dọc thì cả hàng, cột đó biến mất. Các ô khác đứng yên.'],
  ['Điểm', 'Mỗi ô đặt xuống 1 điểm. Xoá 1 hàng hoặc cột được 10 điểm, 2 cùng lúc 40, 3 cùng lúc 90.'],
  ['Chuỗi', 'Nhiều khối liền nhau, khối nào cũng xoá được, thì điểm xoá nhân 2, nhân 3… Khối nào không xoá được gì thì tính lại từ đầu.'],
  ['Thua', 'Không khối nào còn trong khay đặt vừa bàn thì hết ván. Khối mờ là khối hiện không còn chỗ.'],
  ['Phát khối', `${EASY} lượt đầu luôn có cách đặt hết cả 3 khối. Sau đó khối ra ngẫu nhiên, có thể gặp khối không đặt được.`],
];
const rules = el('dialog', { class: 'rules', 'aria-label': 'Luật chơi', onclick: (e) => e.target === rules && rules.close() }, el('div', { class: 'stack' },
  el('div', { class: 'row', style: 'justify-content:space-between' }, el('h3', { style: 'margin:0' }, '📖 Luật chơi'), el('button', { class: 'btn btn-small', 'aria-label': 'Đóng', onclick: () => rules.close() }, '✕')),
  RULES.map(([name, text]) => el('div', { class: 'rule' }, el('b', {}, name), el('div', {}, text)))));
document.body.append(rules);
document.getElementById('tools').append(el('button', { class: 'icon-btn', type: 'button', title: 'Luật chơi', 'aria-label': 'Luật chơi', onclick: () => rules.showModal() }, '📖'), soundButton());

if (!s.score) live.textContent = 'Kéo khối lên bàn, đầy hàng hoặc cột thì xoá.';
function size() {
  board.width = board.height = Math.round(board.getBoundingClientRect().width * (window.devicePixelRatio || 1));
  paint();
}
new ResizeObserver(size).observe(board);
size();
save();
