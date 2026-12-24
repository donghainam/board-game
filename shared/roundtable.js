// Bố cục bàn tròn dùng chung cho các game bài: người chơi ngồi quanh bàn (mình ở dưới cùng),
// giữa bàn là chồng bài / lá vừa đánh; 2 bảng thông tin hai bên (điện thoại: thu gọn thành nút).
import { el } from './lobby.js';
import { avatarSvg, avatarFor } from './avatars.js';

// index.html bản cũ trong cache (GitHub Pages giữ ~10 phút) có thể chưa có link fit.css: tự gắn nếu thiếu, kẻo bố cục mới vỡ.
if (![...document.styleSheets].some((x) => x.href?.includes('/shared/fit.css')) && !document.querySelector('link[href*="fit.css"]')) {
  document.head.append(el('link', { rel: 'stylesheet', href: new URL('./fit.css', import.meta.url).href }));
}

let openSide = null; // bảng bên nào đang mở trên điện thoại (giữ qua các lần vẽ lại)
const wide = matchMedia('(min-width: 1024px)'); // màn rộng: hai bảng luôn hiện (cards.css)
let fillSides = () => {};
wide.addEventListener('change', () => fillSides());
const sideTop = {}; // vị trí cuộn của từng bảng (giữ qua các lần vẽ lại, đang đọc dở không bị nhảy về đầu)

// Vị trí ghế theo % khung bàn: người thứ i tính từ mình theo chiều ngồi.
export function seatPos(i, n) {
  const a = Math.PI / 2 + (i * 2 * Math.PI) / n;
  return [50 + 41 * Math.cos(a), 50 + 41 * Math.sin(a)];
}

// order: id theo thứ tự ghế; seat(id) → nội dung ghế; seatAttrs(id) → {cls, onclick, disabled, label}
// arrow: {from, to} vẽ mũi tên giữa 2 ghế (vd ai bắn ai).
export function roundTable({ order, me, seat, seatAttrs = () => ({}), center = [], arrow = null }) {
  const k = Math.max(0, order.indexOf(me));
  const ring = [...order.slice(k), ...order.slice(0, k)];
  const pos = Object.fromEntries(ring.map((id, i) => [id, seatPos(i, ring.length)]));
  const stage = el('div', { class: 'rt-stage' }, el('div', { class: 'rt-felt' }));
  if (arrow && pos[arrow.from] && pos[arrow.to] && arrow.from !== arrow.to) {
    const [a, b] = [pos[arrow.from], pos[arrow.to]];
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('class', 'rt-arrow');
    // Dừng mũi tên trước tâm ghế đích một đoạn để không đè lên avatar
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const ex = b[0] - (dx / len) * 9, ey = b[1] - (dy / len) * 9;
    const sx = a[0] + (dx / len) * 8, sy = a[1] + (dy / len) * 8;
    const ang = Math.atan2(ey - sy, ex - sx);
    const head = [[ex, ey], [ex - 4 * Math.cos(ang - 0.45), ey - 4 * Math.sin(ang - 0.45)], [ex - 4 * Math.cos(ang + 0.45), ey - 4 * Math.sin(ang + 0.45)]];
    const line = document.createElementNS(ns, 'line');
    Object.entries({ x1: sx, y1: sy, x2: ex, y2: ey, class: 'rt-arrow-line' }).forEach(([key, val]) => line.setAttribute(key, val));
    const tip = document.createElementNS(ns, 'polygon');
    tip.setAttribute('points', head.map((p) => p.join(',')).join(' '));
    tip.setAttribute('class', 'rt-arrow-tip');
    svg.append(line, tip);
    stage.append(svg);
  }
  stage.append(el('div', { class: 'rt-center' }, center));
  ring.forEach((id) => {
    const [x, y] = pos[id];
    const at = seatAttrs(id);
    stage.append(el(at.onclick ? 'button' : 'div', {
      class: 'rt-seat' + (at.cls ? ' ' + at.cls : ''), style: `left:${x}%;top:${y}%`,
      onclick: at.onclick, disabled: at.disabled, 'aria-label': at.label,
    }, seat(id)));
  });
  return stage;
}

// Khung trang: [bảng trái] [nội dung] [bảng phải]. left/right: {icon, title, body} hoặc null.
// body: Node[], hoặc hàm trả Node[] cho bảng dài: chỉ gọi khi bảng đang hiện, khỏi dựng lại cả bảng khuất ở mỗi lần vẽ bàn.
export function sideLayout({ left = null, right = null, main }) {
  const close = () => { openSide = null; wrap.querySelectorAll('.rt-side').forEach((x) => x.classList.remove('open')); scrim.classList.remove('on'); };
  const fill = (which, p) => { const box = wrap.querySelector('.rt-side.' + which); if (typeof p?.body === 'function' && box.children.length < 2 && (wide.matches || openSide === which)) box.append(...p.body()); };
  const open = (which) => { openSide = which; fillSides(); wrap.querySelector('.rt-side.' + which)?.classList.add('open'); scrim.classList.add('on'); };
  const panel = (which, p) => p && el('aside', { class: `rt-side ${which}${openSide === which ? ' open' : ''}`, onscroll: (e) => { sideTop[which] = e.target.scrollTop; } },
    el('div', { class: 'rt-side-head' }, el('h3', {}, `${p.icon} ${p.title}`), el('button', { class: 'btn btn-small rt-close', onclick: close, 'aria-label': 'Đóng' }, '✕')),
    typeof p.body === 'function' ? null : p.body);
  const scrim = el('div', { class: 'rt-scrim' + (openSide ? ' on' : ''), onclick: close });
  const toggles = el('div', { class: 'rt-toggles' },
    left ? el('button', { class: 'btn btn-small', onclick: () => open('left') }, `${left.icon} ${left.title}`) : el('span'),
    right ? el('button', { class: 'btn btn-small', onclick: () => open('right') }, `${right.icon} ${right.title}`) : el('span'));
  const wrap = el('div', { class: 'rt-layout' + (left ? ' has-left' : '') + (right ? ' has-right' : '') },
    panel('left', left), el('div', { class: 'rt-main stack' }, toggles, ...main), panel('right', right), scrim);
  (fillSides = () => { fill('left', left); fill('right', right); })();
  queueMicrotask(() => wrap.querySelectorAll('.rt-side').forEach((x) => { x.scrollTop = sideTop[x.classList.contains('left') ? 'left' : 'right'] || 0; })); // đợi gắn vào trang rồi mới cuộn được
  return wrap;
}

// ---------- Giao diện kiểu BANG! dùng chung cho các game bài (CSS ở shared/fit.css) ----------
// Bàn khít màn hình: bàn tròn + ô nổi trên bàn (over), khu bài trên tay và nút (ctrl), khung hành động nổi (pops).
export function fitTable({ table, over = [], ctrl = [], pops = [] }) {
  ctrl = ctrl.filter(Boolean);
  const k = ctrl.findLastIndex((e) => !e.matches('small, .actions')) + 1; // dòng giải thích lá đang chọn + hàng nút: ghim ở đáy, luôn thấy
  return el('div', { class: 'lz lz-cards' }, el('div', { class: 'lz-in' },
    el('div', { class: 'lz-table' }, table, ...over), el('div', { class: 'lz-ctrl stack' }, ctrl.slice(0, k), k < ctrl.length ? el('div', { class: 'lz-foot stack' }, ctrl.slice(k)) : null),
    pops.length ? el('div', { class: 'ov-pop' }, pops) : null));
}

// Bài trên tay cầm thành vòng cung như bài thật (ANam chốt): các lá nằm trên một cung tròn, lá giữa cao nhất và thẳng,
// ra hai bên xoay dần và hạ theo cung; lá đang chọn (class "sel") rút hẳn lên theo chiều của chính lá đó.
// cw: bề rộng 1 lá (px) để CSS xếp chồng sát hơn khi nhiều lá.
const FAN_R = 260; // bán kính cung (px): nhỏ thì cong nhiều
export function fanHand(cards, cw = 66) {
  const n = cards.length, mid = (n - 1) / 2;
  const spread = Math.min(50, 7 * (n - 1)), step = n > 1 ? spread / (n - 1) : 0; // tổng góc xòe, tối đa 50°
  const drop = (a) => FAN_R * (1 - Math.cos((a * Math.PI) / 180));
  cards.forEach((c, i) => {
    const a = (i - mid) * step;
    // important: thắng luật .ac.sel { transform … !important } ở cards.css, để lá chọn vẫn nằm đúng trên cung
    c.style.setProperty('transform', `translateY(${drop(a).toFixed(1)}px) rotate(${a.toFixed(2)}deg) translateY(${c.classList.contains('sel') ? -22 : 0}px)`, 'important');
    c.style.zIndex = i + 1; // lá bên phải đè lá bên trái như cầm bài
  });
  return el('div', { class: 'fan', style: `--n:${n};--cw:${cw}px;--fan-pad:${Math.round(40 + cw * 0.9)}px;padding-top:26px;padding-bottom:${(drop(spread / 2) + 10).toFixed(0)}px` }, cards);
}

// Nhật ký nổi ở góc trái bàn, bấm để xổ / thu (giữ trạng thái qua các lần vẽ lại). logs: câu engine ghi bằng id người chơi → thay bằng tên.
let logOpen = false;
export function logOverlay(logs = [], ids, who, rerender) {
  const lines = logs.map((t) => ids.reduce((x, id) => x.split(id).join(who(id)), t));
  return el('div', { class: 'ov ov-l' + (logOpen ? ' open' : '') },
    el('button', { class: 'ov-btn', 'aria-expanded': String(logOpen), onclick: () => { logOpen = !logOpen; rerender(); } }, `📜 Nhật ký ${logOpen ? '▴' : '▾'}`),
    logOpen ? el('ul', {}, lines.length ? lines.slice().reverse().map((t) => el('li', {}, t)) : el('li', { class: 'muted' }, 'Chưa có gì.')) : null);
}

// Mặt nhân vật người chơi đã chọn (shared/avatars.js) đặt trong vòng tròn ghế; badge (vd số lá) nằm ngoài vòng.
export function seatFace(avatar, seat, ...badges) {
  const face = el('span', { class: 'rt-face', 'aria-hidden': 'true' });
  face.innerHTML = avatarSvg(avatarFor(avatar, seat), { head: true });
  return el('div', { class: 'rt-av' }, face, ...badges);
}
