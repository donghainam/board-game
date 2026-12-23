import { el, store } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { play } from '../shared/sound.js';
import { calm } from '../shared/motion.js';
import { W, H, PIECES, NONE, start, apply, viewFor, forceSkip, level, pieceAt, save, restore, step, move, turn, soft } from './engine.js';

const KEY = 'bg.xepgach'; // phần lưu của ván gần nhất trên máy này, xem save trong engine.js
const num = (n) => n.toLocaleString('vi-VN');

let g = null; // ván của máy này, xem spawn trong engine.js
let startAt = 0;
let live = false; // đang được bấm
let table = null; // api của runTable ở lần vẽ gần nhất
const clock = () => table.hostNow() - startAt; // ms từ lúc ván bắt đầu, theo đồng hồ chung của phòng

// ---------------- Khung màn chơi ----------------
// Giữ nguyên các phần tử giữa những lần runTable vẽ lại, nên có tin mới cũng không khựng khối đang rơi.
const board = el('canvas', { class: 'board', role: 'img', 'aria-label': `Bàn xếp gạch ${W} cột, ${H} hàng` }), ctx = board.getContext('2d');
const next = el('canvas', { class: 'next', role: 'img', 'aria-label': 'Khối kế tiếp' });
const score = el('b', { class: 'now' }), lines = el('b'), speed = el('b');
const quit = el('button', { class: 'btn btn-small', onclick: () => { letAllGo(); if (confirm('Bỏ cuộc ván này? Bạn sẽ không được tính điểm.') && live) table.send({ type: 'quit' }); } }, 'Bỏ cuộc');
const pad = el('div', { class: 'pad', role: 'group', 'aria-label': 'Điều khiển', oncontextmenu: (e) => e.preventDefault() },
  [['left', '←', 'Sang trái'], ['right', '→', 'Sang phải'], ['down', '↓', 'Rơi nhanh'], ['turn', '↻', 'Xoay']].map(([name, icon, label]) => el('button', {
    type: 'button', class: name, title: label, 'aria-label': label,
    onpointerdown: (e) => { if (!e.button) { fingers.set(e.pointerId, name); press(name); } },
    onclick: (e) => { if (!e.detail) { press(name); letGo(name); } }, // bấm bằng Enter hoặc phím cách
  }, icon)));
const screen = el('div', { class: 'play' }, el('div', { class: 'frame' }, board),
  el('div', { class: 'side' }, el('div', {}, el('small', {}, 'Kế tiếp'), next), el('div', {}, el('small', {}, 'Điểm'), score), el('div', {}, el('small', {}, 'Số hàng'), lines), el('div', {}, el('small', {}, 'Tốc độ'), speed), quit), pad);

// ---------------- Vẽ ----------------
const FLOWER = new Path2D('M13 13Q7 11 5 5Q11 7 13 13Q15 7 21 5Q19 11 13 13Q19 15 21 21Q15 19 13 13Q11 19 5 21Q7 15 13 13Z'); // hoa bốn cánh, vẽ trong ô 26×26
const tile = document.createElement('canvas'); // viên gạch vẽ sẵn, đổi cỡ hoặc đổi sáng tối mới vẽ lại
let colors = {}, flash = null; // flash: các hàng vừa xoá đang loé { t0, rows }
const FLASH = 200; // ms

function size() {
  const css = getComputedStyle(document.documentElement), dpr = window.devicePixelRatio || 1, { width } = board.getBoundingClientRect();
  for (const name of ['ban', 'luoi', 'gach', 'hoa', 'vien']) colors[name] = css.getPropertyValue(`--${name}`).trim();
  board.width = Math.round(width * dpr); board.height = Math.round((width * dpr * H) / W);
  next.width = 72 * dpr; next.height = 48 * dpr;
  const z = tile.width = tile.height = Math.max(1, Math.ceil(board.width / W)), c = tile.getContext('2d');
  c.scale(z / 26, z / 26);
  c.fillStyle = colors.gach; c.beginPath(); c.roundRect(0.75, 0.75, 24.5, 24.5, 2); c.fill();
  c.fillStyle = colors.hoa; c.fill(FLOWER);
  paint();
}
new ResizeObserver(size).observe(board);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', size);

function draw() {
  if (!g || !board.width) return;
  const u = board.width / W, at = (n) => Math.round(n * u), put = (x, y) => ctx.drawImage(tile, at(x), at(y), at(x + 1) - at(x), at(y + 1) - at(y));
  ctx.fillStyle = colors.ban; ctx.fillRect(0, 0, board.width, board.height);
  ctx.fillStyle = colors.luoi;
  for (let x = 1; x < W; x++) ctx.fillRect(at(x), 0, 1, board.height);
  for (let y = 1; y < H; y++) ctx.fillRect(0, at(y), board.width, 1);
  g.cells.forEach((c, i) => c && put(i % W, Math.floor(i / W)));
  if (!g.over) { // khối đang rơi cùng màu với gạch đã xếp nên có viền
    const spots = PIECES[g.id][g.r].map(([a, b]) => [g.x + a, g.y + b]), has = (x, y) => spots.some(([a, b]) => a === x && b === y), e = u * 0.05;
    ctx.strokeStyle = colors.vien; ctx.lineWidth = Math.max(2, u * 0.1); ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [x, y] of spots) {
      put(x, y);
      const l = at(x) + e, r = at(x + 1) - e, t = at(y) + e, b = at(y + 1) - e;
      if (!has(x, y - 1)) { ctx.moveTo(l, t); ctx.lineTo(r, t); }
      if (!has(x, y + 1)) { ctx.moveTo(l, b); ctx.lineTo(r, b); }
      if (!has(x - 1, y)) { ctx.moveTo(l, t); ctx.lineTo(l, b); }
      if (!has(x + 1, y)) { ctx.moveTo(r, t); ctx.lineTo(r, b); }
    }
    ctx.stroke();
  }
  if (!flash) return;
  const p = (performance.now() - flash.t0) / FLASH;
  if (p >= 1) { flash = null; return; }
  ctx.globalAlpha = 0.9 * (1 - p); ctx.fillStyle = colors.vien;
  for (const y of flash.rows) ctx.fillRect(0, at(y), board.width, at(y + 1) - at(y));
  ctx.globalAlpha = 1;
}

// Vẽ cả cột thông tin, chỉ cần khi có khối nằm xuống.
function paint() {
  if (!g) return;
  score.textContent = num(g.score); lines.textContent = g.lines; speed.textContent = level(g.born);
  const c = next.getContext('2d'), z = Math.floor(next.width / 4.4), cells = PIECES[pieceAt(g.seed, g.n + 1)][0], xs = cells.map((p) => p[0]), ys = cells.map((p) => p[1]);
  const mid = (list, full) => (full - (Math.min(...list) + Math.max(...list) + 1) * z) / 2;
  c.clearRect(0, 0, next.width, next.height);
  for (const [x, y] of cells) c.drawImage(tile, mid(xs, next.width) + x * z, mid(ys, next.height) + y * z, z, z);
  draw();
}

// ---------------- Chạy ván ----------------
// f(ván, ms) trả ván mới; không truyền thì chỉ cho khối rơi tới giờ này.
function act(f = step) {
  if (!live) return;
  const was = g, ms = clock(), name = String(level(ms));
  g = f(g, ms);
  if (speed.textContent !== name) speed.textContent = name;
  if (g.n !== was.n) return landed();
  if (g !== was || flash) draw();
}

function landed() {
  store.set(KEY, JSON.stringify(save(g)));
  if (g.gone.length && !calm()) flash = { t0: performance.now(), rows: g.gone };
  play('move', -0.18); // tiếng gõ của quân cờ chờ sẵn 0,18 giây cho quân trượt tới, ở đây kêu ngay
  if (g.gone.length) play('coin');
  paint();
  if (g.over) { play('boom'); table.rerender(); } // renderTable báo cho chủ bàn
}

let raf = 0, beat = null, held = null; // held: đang giữ nút trái hoặc phải { name, next: lúc đi tiếp một ô }
const HOLD = 250, REPEAT = 80; // giữ 0,25 giây thì đi tiếp, 0,08 giây một ô
const DX = { left: -1, right: 1 };
const slide = (name) => act((s, ms) => move(s, ms, DX[name]));
function tick() {
  const t = performance.now();
  while (live && held && t >= held.next) { held.next += REPEAT; slide(held.name); }
  act();
}
function frame() { raf = 0; tick(); if (live) raf ||= requestAnimationFrame(frame); }

// ---------------- Điều khiển ----------------
const fingers = new Map(); // ngón tay (pointerId) → nút đang giữ
function press(name) {
  if (!live) return;
  if (name === 'turn') { play('tap'); act(turn); } else if (name === 'down') act((s, ms) => soft(s, ms, true));
  else { held = { name, next: performance.now() + HOLD }; slide(name); }
}
function letGo(name) {
  if (name === 'down') act((s, ms) => soft(s, ms, false));
  else if (held?.name === name) held = null;
}
function letAllGo() { fingers.clear(); held = null; letGo('down'); }
// Nghe ở window: ngón tay trượt khỏi nút, hay bàn được vẽ lại giữa chừng, thì lúc nhấc tay vẫn biết.
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (e) => { const name = fingers.get(e.pointerId); if (fingers.delete(e.pointerId)) letGo(name); });
const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'down', ArrowUp: 'turn' };
addEventListener('keydown', (e) => {
  if (!live || !KEYS[e.key] || e.ctrlKey || e.altKey || e.metaKey || document.querySelector('dialog[open]')) return;
  e.preventDefault(); // không cuộn trang
  if (!e.repeat) press(KEYS[e.key]);
});
addEventListener('keyup', (e) => KEYS[e.key] && letGo(KEYS[e.key]));
addEventListener('blur', letAllGo);

// ---------------- Màn chơi ----------------
function load(v) {
  let old = null;
  try { old = JSON.parse(store.get(KEY)); } catch {}
  startAt = v.startAt; flash = null;
  g = restore(v.seed, old);
  paint();
}

const ranked = (v) => Object.entries(v.out).sort(([, a], [, b]) => b.score - a.score);

function renderTable(v, api) {
  table = api;
  const { me, nameOf } = api, name = (id) => (id === me ? 'Bạn' : nameOf(id));
  if (g?.seed !== v.seed) load(v);
  const playing = v.waitingOn.includes(me);
  live = playing && !g.over;
  pad.hidden = quit.hidden = !live;
  clearInterval(beat);
  if (live) {
    raf ||= requestAnimationFrame(frame);
    beat = setInterval(tick, 1000); // tab bị ẩn thì requestAnimationFrame dừng, ván vẫn phải chạy tới hết
  } else { held = null; fingers.clear(); }
  // Đã hết chỗ mà chủ bàn chưa ghi nhận thì báo; nối lại mạng màn vẽ lại nên tự báo lại.
  if (playing && g.over && !api.pending) setTimeout(() => api.send({ type: 'out', score: g.score, lines: g.lines }));

  if (live) return [screen];
  const stopped = ranked(v).map(([id, o]) => `${name(id)} ${num(o.score)}`).join(' · ');
  return [
    api.endPanel || el('div', { class: 'status', role: 'status' }, `${g.over ? `Hết chỗ! Bạn được ${num(g.score)} điểm.` : 'Bạn đã bỏ cuộc.'} Chờ ${v.waitingOn.filter((id) => id !== me).map(nameOf).join(', ') || 'chủ bàn ghi nhận'}…`,
      stopped ? el('div', { class: 'muted' }, '🏁 ' + stopped) : null),
    screen,
  ];
}

const RULES = [
  ['Mục tiêu', 'Cả phòng nhận cùng một chuỗi khối, mỗi người xếp trên máy mình. Ai nhiều điểm nhất thì thắng.'],
  ['Điều khiển', 'Bốn nút dưới bàn: sang trái, sang phải, rơi nhanh, xoay. Giữ nút trái hoặc phải thì khối đi liên tục. Máy tính dùng phím ← → ↓, phím ↑ để xoay.'],
  ['Xoá hàng', 'Đầy một hàng ngang thì hàng đó biến mất, gạch phía trên tụt xuống.'],
  ['Điểm', 'Xoá 1, 2, 3, 4 hàng cùng lúc được 100, 300, 500, 800 điểm.'],
  ['Chạm đáy', 'Khối còn dịch và xoay được nửa giây rồi mới nằm hẳn. Đang giữ nút rơi nhanh thì nằm luôn.'],
  ['Tốc độ', 'Cứ 30 giây lại nhanh thêm một nấc, mọi người như nhau.'],
  ['Hết chỗ', 'Gạch chạm nóc, khối mới không còn chỗ thì dừng và giữ điểm. Mọi người dừng hết thì so điểm.'],
  ['Không có tạm dừng', 'Tắt màn hình, sang app khác hay tải lại trang thì khối vẫn rơi. Bấm Bỏ cuộc thì không được tính điểm.'],
];

runTable({
  rules: RULES,
  gameCode: 'R', minPlayers: 1, maxPlayers: 8,
  engine: { start, apply: (s, id, a) => apply(s, id, a), viewFor, forceSkip },
  renderTable,
  soundOf: (p, v) => (v.quit.length > p.quit.length ? 'card' : null),
  resultOf: (v, nameOf) => {
    const outs = ranked(v), alone = v.ids.length < 2;
    return {
      title: v.winner !== NONE ? `🏆 ${[].concat(v.winner).map(nameOf).join(', ')} nhiều điểm nhất` : alone && outs.length ? `Hết chỗ rồi! ${num(outs[0][1].score)} điểm` : 'Không ai có điểm',
      lines: [...outs.map(([id, o]) => `${alone ? '' : `Hạng ${1 + outs.filter(([, x]) => x.score > o.score).length}: `}${nameOf(id)} (${num(o.score)} điểm, ${o.lines} hàng)`),
        ...v.quit.filter((id) => !v.out[id]).map((id) => `Bỏ cuộc: ${nameOf(id)}`)],
    };
  },
});
