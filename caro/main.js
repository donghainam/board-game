import { el } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { start, apply, viewFor, key } from './engine.js';
import { botAction } from './bot.js';
import { workerBot } from '../shared/botworker.js';
import { startRun, playRun } from '../shared/motion.js'; // quân mới đặt nảy lên

// Bàn tự mở rộng (ANam chốt): chỉ vẽ một khung nhìn quanh tâm (cx, cy), rộng n ô. Kéo để xem chỗ khác, ➕ ➖ (hoặc lăn chuột)
// để phóng to / thu nhỏ. Chạm 1 ô để đặt quân thử (mờ), chạm lại đúng ô đó mới đi — tránh bấm nhầm trên điện thoại (em tự quyết).
const cam = { cx: 0, cy: 0, n: 15 };
let ghost = null, seen = -1;

function boardNode(v, canMove, send, rerender) {
  const half = cam.n / 2;
  // Vẽ lưới rộng gấp 3 khung nhìn để khi kéo vẫn thấy lưới; thả tay thì vẽ lại quanh tâm mới.
  const x0 = Math.floor(cam.cx - 1.5 * cam.n), x1 = Math.ceil(cam.cx + 1.5 * cam.n);
  const y0 = Math.floor(cam.cy - 1.5 * cam.n), y1 = Math.ceil(cam.cy + 1.5 * cam.n);
  const out = [];
  for (let x = x0; x <= x1; x++) out.push(`<line class="grid" x1="${x - 0.5}" y1="${y0 - 0.5}" x2="${x - 0.5}" y2="${y1 + 0.5}"/>`);
  for (let y = y0; y <= y1; y++) out.push(`<line class="grid" x1="${x0 - 0.5}" y1="${y - 0.5}" x2="${x1 + 0.5}" y2="${y - 0.5}"/>`);
  out.push('<circle class="origin" cx="0" cy="0" r=".06"/>');
  if (v.line) for (const [x, y] of v.line) out.push(`<rect class="win" x="${x - 0.5}" y="${y - 0.5}" width="1" height="1"/>`);
  else if (v.last) out.push(`<rect class="last" x="${v.last.x - 0.5}" y="${v.last.y - 0.5}" width="1" height="1"/>`);
  const mark = (m, x, y, cls = '') => (m === 'x'
    ? `<path class="xx ${cls}" d="M${x - 0.28} ${y - 0.28}L${x + 0.28} ${y + 0.28}M${x + 0.28} ${y - 0.28}L${x - 0.28} ${y + 0.28}"/>`
    : `<circle class="oo ${cls}" cx="${x}" cy="${y}" r=".3"/>`);
  for (const [k, m] of Object.entries(v.stones)) {
    const [x, y] = k.split(',').map(Number);
    if ((m === 'x' || m === 'o') && Number.isFinite(x) && Number.isFinite(y)) out.push(`<g data-m="${x},${y}">${mark(m, x, y)}</g>`); // chỉ vẽ dữ liệu hợp lệ từ host
  }
  if (ghost && canMove) out.push(mark(v.myMark, ghost.x, ghost.y, 'ghost'));
  const wrap = el('div');
  const box = () => `${cam.cx - half} ${cam.cy - half} ${cam.n} ${cam.n}`;
  wrap.innerHTML = `<svg class="caro" viewBox="${box()}" role="img" aria-label="Bàn cờ ca rô">${out.join('')}</svg>`;
  const svg = wrap.firstElementChild;
  playRun(svg);

  let drag = null;
  svg.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, cx: cam.cx, cy: cam.cy, moved: false }; svg.setPointerCapture(e.pointerId); });
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const r = svg.getBoundingClientRect(), dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 8) return;
    drag.moved = true;
    cam.cx = drag.cx - dx * cam.n / r.width; cam.cy = drag.cy - dy * cam.n / r.height;
    svg.setAttribute('viewBox', box());
  });
  svg.addEventListener('pointerup', (e) => {
    const d = drag;
    drag = null;
    if (!d) return;
    if (d.moved) { rerender(); return; }
    if (!canMove) return;
    const r = svg.getBoundingClientRect();
    const x = Math.round(cam.cx - half + (e.clientX - r.left) * cam.n / r.width);
    const y = Math.round(cam.cy - half + (e.clientY - r.top) * cam.n / r.height);
    if (v.stones[key(x, y)]) return;
    if (ghost && ghost.x === x && ghost.y === y) { ghost = null; send({ type: 'move', x, y }); return; }
    ghost = { x, y };
    rerender();
  });
  svg.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY > 0 ? 2 : -2); rerender(); }, { passive: false });
  return svg;
}

const zoom = (d) => { cam.n = Math.min(31, Math.max(9, cam.n + d)); };

function renderTable(v, { me, nameOf, send, pending, rerender, endPanel }) {
  // Có nước mới: nếu nước đó nằm ngoài / sát mép khung nhìn thì đưa khung về đó. Ván mới: về giữa bàn.
  if (v.count !== seen) {
    if (v.count < seen || seen < 0) { cam.cx = v.last?.x ?? 0; cam.cy = v.last?.y ?? 0; }
    else if (v.last && (Math.abs(v.last.x - cam.cx) > cam.n / 2 - 1.5 || Math.abs(v.last.y - cam.cy) > cam.n / 2 - 1.5)) { cam.cx = v.last.x; cam.cy = v.last.y; }
    if (v.count === seen + 1 && v.last) {
      const at = (k) => ({ transform: `translate(${v.last.x}px, ${v.last.y}px) scale(${k}) translate(${-v.last.x}px, ${-v.last.y}px)` });
      startRun([{ id: `${v.last.x},${v.last.y}`, ms: 240, frames: [at(0.2), { ...at(1.25), offset: 0.7 }, at(1)] }]);
    }
    seen = v.count; ghost = null;
  }
  const myTurn = v.turn === me && !v.winner;
  const canMove = myTurn && !pending;
  if (!canMove) ghost = null;
  const side = (id, label) => el('span', { class: v.turn === id && !v.winner ? 'on' : '' }, `${label}: ${id === me ? 'Bạn' : nameOf(id)}`);
  const sides = el('div', { class: 'sides' }, side(v.x, '❌ X'), side(v.o, '⭕ O'));
  let statusText;
  if (!v.myMark) statusText = `Bạn đang xem · Lượt của ${nameOf(v.turn)}`;
  else if (myTurn) statusText = ghost ? 'Chạm lại ô đó để đi, hoặc chạm ô khác.' : 'Tới lượt bạn! Chạm 1 ô để đặt thử.';
  else statusText = `Đang chờ ${nameOf(v.turn)}…`;
  const tools = el('div', { class: 'tools' },
    el('button', { class: 'btn btn-small', 'aria-label': 'Phóng to', onclick: () => { zoom(-2); rerender(); } }, '➕'),
    el('button', { class: 'btn btn-small', 'aria-label': 'Thu nhỏ', onclick: () => { zoom(2); rerender(); } }, '➖'),
    el('button', { class: 'btn btn-small', disabled: !v.last, onclick: () => { cam.cx = v.last.x; cam.cy = v.last.y; rerender(); } }, '⌖ Nước vừa đi'));
  return [sides, boardNode(v, canMove, send, rerender), tools,
    endPanel || el('div', { class: 'status' + (myTurn ? ' me' : ''), role: 'status' }, statusText)];
}

const RULES = [
  ['Mục tiêu', 'Có 5 quân liền nhau theo hàng ngang, dọc hoặc chéo là thắng. X đi trước.'],
  ['Chặn 2 đầu', 'Hàng 5 quân bị đối phương chặn cả 2 đầu thì không tính. Từ 6 quân trở lên vẫn thắng.'],
  ['Cách đi', 'Chạm 1 ô để đặt thử (quân mờ), chạm lại đúng ô đó để đi.'],
  ['Bàn cờ', 'Bàn tự mở rộng: kéo để xem chỗ khác, ➕ ➖ để phóng to, thu nhỏ.'],
];

runTable({
  rules: RULES,
  gameCode: 'O', minPlayers: 2, maxPlayers: 2, maxSeats: 10, queue: true,
  engine: { start, apply, viewFor },
  renderTable, soundOf: (p, v) => (v.count === p.count ? null : 'move'),
  reveal: () => null, // hết ván ở lại bàn để xem hàng 5 quân thắng (tô xanh)
  bot: workerBot(new URL('./ai-worker.js', import.meta.url), botAction),
  resultOf: () => ({ reason: '5 quân liền nhau, không bị chặn 2 đầu' }),
});
