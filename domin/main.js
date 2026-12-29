import { el, store } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { start, apply, viewFor, LEVELS, LOST } from './engine.js';

// Tiến độ (màn đang tới + kỷ lục từng màn) lưu trên máy chủ bàn, theo id người chơi. Vài chục byte mỗi người.
const progKey = (id) => 'bg.domin.' + id;
const load = (id) => { try { return JSON.parse(store.get(progKey(id))) || { level: 0, best: {} }; } catch { return { level: 0, best: {} }; } };

const engine = {
  start: (ids) => { const p = load(ids[0]); return start(ids, { level: p.level, best: p.best[p.level] ?? null }); },
  apply: (s, id, action) => {
    const r = apply(s, id, action);
    if (r.ok && r.state.winner && r.state.winner !== LOST) { // qua màn: mở khoá màn sau, lưu kỷ lục
      const p = load(id), t = r.state.endAt - r.state.startAt;
      p.level = Math.max(p.level, Math.min(s.level + 1, LEVELS.length - 1));
      p.best[s.level] = Math.min(p.best[s.level] ?? Infinity, t);
      store.set(progKey(id), JSON.stringify(p));
    }
    return r;
  },
  viewFor,
};

const fmt = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// Chế độ chạm: ⛏️ mở ô hoặc 🚩 cắm cờ. Chạm giữ (hoặc chuột phải) luôn là cắm / bỏ cờ.
let mode = 'open';
let clock = null, tick = null, lastType = 'mouse';

const pic = (name) => el('img', { class: 'pic', src: `hinh/${name}.webp?v=1`, alt: '' }); // ảnh dựng 3D, nguồn: shared/ve/do3d.py

function boardNode(v, canPlay, send) {
  const mines = new Set(v.mines || []);
  const html = v.cells.map((c, i) => {
    let cls = 'c', txt = '', label = '';
    if (c >= 0) { cls += ' o n' + c; txt = c || ''; }
    else if (mines.has(i)) { if (c === -2) { cls += ' h f'; label = 'cờ'; } else { cls += i === v.hit ? ' o m boom' : ' o m'; label = 'mìn'; } }
    else if (c === -2) { cls += v.mines ? ' h f sai' : ' h f'; label = v.mines ? 'cờ cắm sai' : 'cờ'; } // hết ván: cờ cắm sai bị gạch chéo
    else cls += ' h';
    return `<div class="${cls}" data-i="${i}"${label && ` aria-label="${label}"`}>${txt}</div>`;
  }).join('');
  const grid = el('div', { class: 'mines', role: 'grid', 'aria-label': 'Bàn dò mìn', style: `grid-template-columns:repeat(${v.w},1fr)` });
  grid.innerHTML = html;
  // Android: chạm giữ còn bắn thêm 'contextmenu' sau khi bàn đã vẽ lại (vì vừa cắm cờ) → chỉ chuột phải mới cắm cờ ở đây,
  // nên loại con trỏ phải nhớ ngoài bàn (lastType), không theo từng lần vẽ.
  grid.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const i = Number(e.target.dataset?.i);
    if (canPlay && lastType === 'mouse' && Number.isInteger(i) && v.cells[i] < 0) send({ type: 'flag', i });
  });
  if (!canPlay) return grid;

  const tap = (i, flag) => {
    const c = v.cells[i];
    if (c === 0) return;
    if (c > 0) return send({ type: 'open', i }); // mở nhanh quanh ô số
    if (flag) return send({ type: 'flag', i });
    if (c === -1) send({ type: 'open', i });
  };
  let press = null;
  grid.addEventListener('pointerdown', (e) => {
    lastType = e.pointerType;
    const i = Number(e.target.dataset?.i);
    if (!Number.isInteger(i) || e.button > 0) return;
    press = { i, x: e.clientX, y: e.clientY, long: false };
    const p = press;
    p.timer = setTimeout(() => { p.long = true; if (v.cells[i] < 0) { navigator.vibrate?.(30); send({ type: 'flag', i }); } }, 400);
  });
  grid.addEventListener('pointermove', (e) => {
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) { clearTimeout(press.timer); press = null; } // đang cuộn bàn
  });
  const end = () => { if (press) clearTimeout(press.timer); press = null; };
  grid.addEventListener('pointerup', () => { const p = press; end(); if (p && !p.long) tap(p.i, mode === 'flag'); });
  grid.addEventListener('pointercancel', end);
  return grid;
}

// Đồng hồ dừng khi người chơi rời trang (ẩn tab, khoá máy, đóng link), quay lại thì chạy tiếp. Người chơi ở máy khác rớt mạng,
// hoặc chủ bàn đóng trang làm cả phòng đứng, thì máy chủ bàn báo dừng hộ.
let cur = null;
function watch(e) {
  const { v, send, isHost, online } = cur || {};
  if (!v || v.pausedAt === undefined || v.startAt == null || v.winner) return; // undefined: chủ bàn còn chạy bản cũ, chưa biết dừng
  const away = v.me ? document.hidden || e?.type === 'pagehide' : isHost && (e?.type === 'pagehide' || !online(v.player));
  if (away && v.pausedAt === null) send({ type: 'pause' });
  else if (!away && v.me && v.pausedAt !== null) send({ type: 'resume' });
}
document.addEventListener('visibilitychange', watch);
addEventListener('pagehide', watch);

function renderTable(v, { me, nameOf, send, pending, rerender, hostNow, endPanel, isHost, online }) {
  cur = { v, send, isHost, online };
  setTimeout(watch); // mở lại trang, hoặc lần báo trước bị bỏ qua vì đang chờ nước đi: báo lại sau khi vẽ xong
  const canPlay = v.me && !v.winner && !pending;
  const elapsed = () => (v.startAt == null ? 0 : (v.endAt ?? v.pausedAt ?? hostNow()) - v.startAt);
  clock = el('b', {}, '⏱ ' + fmt(elapsed()));
  clearInterval(tick);
  if (v.startAt != null && !v.winner) tick = setInterval(() => { clock.textContent = '⏱ ' + fmt(elapsed()); }, 500);
  const info = el('div', { class: 'sides' },
    el('span', {}, `Màn ${v.level + 1}/${LEVELS.length}`), el('span', {}, pic('min'), ` ${v.n - v.flags}`), clock,
    el('span', { class: 'muted' }, v.best != null ? `Kỷ lục ${fmt(v.best)}` : 'Chưa có kỷ lục'));
  const tools = v.me && !v.winner ? el('div', { class: 'tools' },
    [['open', ['⛏️ Mở ô']], ['flag', [pic('lacco'), ' Cắm cờ']]].map(([m, label]) => el('button', {
      class: 'btn btn-small' + (mode === m ? ' btn-primary' : ''), 'aria-pressed': String(mode === m), onclick: () => { mode = m; rerender(); },
    }, ...label))) : null;
  const who = v.player === me ? 'Bạn' : nameOf(v.player);
  const status = !v.me ? `Bạn đang xem ${who} chơi`
    : v.startAt == null ? 'Chạm 1 ô bất kỳ để bắt đầu (ô đầu luôn an toàn).' : mode === 'flag' ? 'Chạm để cắm / bỏ cờ.' : 'Chạm để mở · chạm giữ để cắm cờ · chạm ô số đủ cờ để mở nhanh.';
  return [info, tools, el('div', { class: 'mines-wrap', style: `--w:${v.w};--h:${v.h}` }, boardNode(v, canPlay, send)),
    endPanel || el('div', { class: 'status' + (v.me ? ' me' : ''), role: 'status' }, status)];
}

const RULES = [
  ['Mục tiêu', 'Mở hết các ô không có mìn. Trúng mìn thì chơi lại màn đó với bàn mới.'],
  ['Con số', 'Số trên ô là số mìn ở 8 ô quanh nó. Ô trống tự loang ra.'],
  ['Ô đầu tiên', 'Luôn an toàn, cả 8 ô quanh nó cũng vậy.'],
  ['Cắm cờ', 'Chạm giữ (máy tính: chuột phải), hoặc chuyển sang chế độ 🚩 Cắm cờ.'],
  ['Mở nhanh', 'Chạm ô số đã cắm đủ cờ thì mở hết các ô còn lại quanh nó. Cắm cờ sai có thể trúng mìn.'],
  ['Màn chơi', '10 màn khó dần, qua màn mới được chơi màn sau. Kỷ lục từng màn lưu trên máy chủ bàn.'],
];

runTable({
  rules: RULES,
  gameCode: 'E', minPlayers: 1, maxPlayers: 1, maxSeats: 10, queue: true,
  engine, renderTable,
  soundOf: (p, v) => (v.hit != null && p.hit == null ? 'boom' : p.cells.join() === v.cells.join() ? null : 'tap'),
  scoreTitle: 'Số màn đã qua',
  resultOf: (v, nameOf) => {
    const who = v.me ? 'Bạn' : nameOf(v.player), t = fmt(v.endAt - v.startAt);
    if (v.winner === LOST) return { title: `💥 ${who} trúng mìn ở màn ${v.level + 1}`, reason: 'Chơi tiếp: chơi lại màn này với bàn mới.' };
    const last = v.level === LEVELS.length - 1;
    return { title: last ? `🏆 ${who} phá đảo cả ${LEVELS.length} màn!` : `🏆 ${who} qua màn ${v.level + 1}`,
      reason: `Thời gian ${t}${v.best == null || v.endAt - v.startAt < v.best ? ' · kỷ lục mới!' : ''}${last ? '' : ` · Chơi tiếp: màn ${v.level + 2}`}` };
  },
});
