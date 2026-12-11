import { el } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { start, apply, viewFor, legalMoves } from './engine.js';
import { botAction } from './bot.js';
import { workerBot } from '../shared/botworker.js';

const S = 50, M = 18, W = 8 * S + 2 * M; // cạnh ô, bề rộng khung gỗ (chứa toạ độ), cạnh cả bàn
const NAME = { Q: 'Hậu', R: 'Xe', B: 'Tượng', N: 'Mã' };
// Hình quân tự vẽ trong khung 100×100 (ANam chốt: vẽ lại chi tiết hơn, có khối và bóng), dùng chung cho bàn cờ và nút phong cấp.
// Màu khối lấy từ gradient #gw / #gb trong <defs> của bàn cờ; .dt là nét chi tiết (mắt, bờm, khía), .sh là bóng dưới chân.
const BASE = '<ellipse class="sh" cx="50" cy="91" rx="29" ry="5"/><path d="M24 89 Q24 81 31 79 H69 Q76 81 76 89 Z"/><rect x="30" y="74" width="40" height="6" rx="2.5"/>';
const SHAPE = {
  P: '<path d="M38 75 Q40 60 44 47 H56 Q60 60 62 75 Z"/><ellipse cx="50" cy="45" rx="13" ry="4"/><circle cx="50" cy="29" r="11.5"/>',
  R: '<path d="M33 75 L36 45 H64 L67 75 Z"/><path d="M29 45 V23 H38 V30 H46 V23 H54 V30 H62 V23 H71 V45 Z"/><rect x="31" y="43" width="38" height="5" rx="2"/>'
    + '<path class="dt" d="M38 58 H62 M37 66 H63" fill="none"/>',
  N: '<path d="M31 75 Q29 61 41 51 Q33 53 27 59 Q17 56 21 45 Q31 29 43 21 L41 9 L49 16 L54 9 L57 19 Q77 27 74 53 Q73 66 70 75 Z"/>'
    + '<circle class="dt" cx="43" cy="31" r="3.2"/><circle class="dt" cx="25" cy="49" r="1.8"/><path class="dt" d="M57 21 Q70 33 68 58 M61 26 Q72 40 71 62" fill="none"/>',
  B: '<path d="M37 75 Q41 64 43 57 Q30 49 36 34 Q42 22 50 17 Q58 22 64 34 Q70 49 57 57 Q59 64 63 75 Z"/><ellipse cx="50" cy="57" rx="12" ry="3.5"/>'
    + '<circle cx="50" cy="12" r="5.5"/><path class="dt" d="M56 29 L45 42" fill="none"/>',
  Q: '<path d="M32 75 Q36 64 38 57 L23 30 L38 45 L40 21 L48 43 L50 16 L52 43 L60 21 L62 45 L77 30 L62 57 Q64 64 68 75 Z"/><ellipse cx="50" cy="57" rx="14" ry="3.5"/>'
    + [[23, 27], [40, 18], [50, 12], [60, 18], [77, 27]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5"/>`).join(''),
  K: '<path d="M32 75 Q34 65 38 59 Q23 51 27 39 Q33 28 50 39 Q67 28 73 39 Q77 51 62 59 Q66 65 68 75 Z"/><ellipse cx="50" cy="59" rx="14" ry="3.5"/>'
    + '<path d="M46 7 H54 V15 H62 V22 H54 V34 H46 V22 H38 V15 H46 Z"/><path class="dt" d="M36 45 Q50 51 64 45" fill="none"/>',
};
const pieceSvg = (p, x, y, size, cls = '') => `<svg class="pc ${p[0]} ${cls}" x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 100 100">${BASE}${SHAPE[p[1]]}</svg>`;
// Gradient cho quân và ô, vân gỗ (feTurbulence kéo dài theo chiều ngang) phủ mờ lên cả mặt bàn.
const DEFS = `<defs>
  <linearGradient id="gw" x1="0" x2="1"><stop offset="0" stop-color="#fffdf7"/><stop offset=".55" stop-color="#f4ead6"/><stop offset="1" stop-color="#d9c7a3"/></linearGradient>
  <linearGradient id="gb" x1="0" x2="1"><stop offset="0" stop-color="#6b5746"/><stop offset=".45" stop-color="#3a2c21"/><stop offset="1" stop-color="#160f0a"/></linearGradient>
  <linearGradient id="glt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e6c4"/><stop offset="1" stop-color="#e8cf9e"/></linearGradient>
  <linearGradient id="gdk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bb8857"/><stop offset="1" stop-color="#99683c"/></linearGradient>
  <linearGradient id="gfr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a4d2a"/><stop offset="1" stop-color="#4a2b15"/></linearGradient>
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.35" numOctaves="2" seed="7"/>
    <feColorMatrix values="0 0 0 0 .35  0 0 0 0 .2  0 0 0 0 .08  0 0 0 .9 -.25"/></filter>
</defs>`;

let selected = null;
let promoAt = null; // { from, to } đang chờ chọn quân phong cấp

function boardSvg(v, flip, canMove, send, rerender) {
  const pos = (i) => {
    let r = Math.floor(i / 8), c = i % 8;
    if (flip) { r = 7 - r; c = 7 - c; }
    return [M + c * S, M + r * S];
  };
  const moves = selected === null ? [] : legalMoves(v.board, v.myColor, v.castling, v.ep).filter((m) => m.from === selected);
  const targets = [...new Set(moves.map((m) => m.to))];
  const out = [];
  for (let i = 0; i < 64; i++) {
    const [x, y] = pos(i);
    const dark = (Math.floor(i / 8) + i) % 2 === 1;
    out.push(`<rect class="${dark ? 'dk' : 'lt'}" x="${x}" y="${y}" width="${S}" height="${S}"/>`);
  }
  out.push(`<rect x="${M}" y="${M}" width="${8 * S}" height="${8 * S}" filter="url(#grain)" pointer-events="none"/>`);
  if (v.last) for (const i of [v.last.from, v.last.to]) { const [x, y] = pos(i); out.push(`<rect class="last" x="${x}" y="${y}" width="${S}" height="${S}"/>`); }
  if (v.check) { const [x, y] = pos(v.board.indexOf((v.turn === v.white ? 'w' : 'b') + 'K')); out.push(`<rect class="chk" x="${x}" y="${y}" width="${S}" height="${S}"/>`); }
  if (selected !== null) { const [x, y] = pos(selected); out.push(`<rect class="sel" x="${x}" y="${y}" width="${S}" height="${S}"/>`); }
  // Toạ độ a–h dưới bàn, 1–8 bên trái, nằm trên khung gỗ; theo góc nhìn đang lật hay không.
  for (let k = 0; k < 8; k++) {
    const file = String.fromCharCode(97 + (flip ? 7 - k : k)), rank = flip ? k + 1 : 8 - k;
    out.push(`<text class="co" x="${M + k * S + S / 2}" y="${W - 5}" text-anchor="middle">${file}</text>`,
      `<text class="co" x="${M / 2}" y="${M + k * S + S / 2 + 4}" text-anchor="middle">${rank}</text>`);
  }
  v.board.forEach((p, i) => {
    if (!p || !/^[wb][KQRBNP]$/.test(p)) return; // chỉ vẽ mã quân hợp lệ (dữ liệu từ host)
    const [x, y] = pos(i);
    out.push(pieceSvg(p, x + 2, y + 2, S - 4));
  });
  targets.forEach((i) => {
    const [x, y] = pos(i);
    out.push(v.board[i] ? `<circle class="ring" cx="${x + S / 2}" cy="${y + S / 2}" r="${S / 2 - 3}"/>` : `<circle class="dot" cx="${x + S / 2}" cy="${y + S / 2}" r="7"/>`);
  });
  const wrap = el('div');
  const frame = `<rect class="frame" width="${W}" height="${W}" rx="10"/><rect class="bevel" x="${M - 2}" y="${M - 2}" width="${8 * S + 4}" height="${8 * S + 4}" rx="2"/>`;
  wrap.innerHTML = `<svg class="board" viewBox="0 0 ${W} ${W}" role="img" aria-label="Bàn cờ vua">${DEFS}${frame}${out.join('')}</svg>`;
  const node = wrap.firstElementChild;
  if (canMove) node.addEventListener('click', (e) => {
    const box = node.getBoundingClientRect();
    let c = Math.floor(((e.clientX - box.left) * W / box.width - M) / S);
    let r = Math.floor(((e.clientY - box.top) * W / box.height - M) / S);
    if (r < 0 || r > 7 || c < 0 || c > 7) return;
    if (flip) { r = 7 - r; c = 7 - c; }
    const i = r * 8 + c;
    if (selected !== null && targets.includes(i)) {
      const from = selected;
      selected = null;
      if (moves.some((m) => m.to === i && m.promo)) { promoAt = { from, to: i }; rerender(); } else send({ type: 'move', from, to: i });
      return;
    }
    selected = v.board[i]?.[0] === v.myColor ? (selected === i ? null : i) : null;
    promoAt = null;
    rerender();
  });
  return node;
}

function renderTable(v, { me, nameOf, send, pending, rerender }) {
  const myTurn = v.turn === me;
  const asking = v.undoAsk || v.drawAsk;
  const canMove = myTurn && !asking && !pending;
  if (!canMove) { selected = null; promoAt = null; }
  const side = (id, label) => el('span', { class: v.turn === id ? 'on' : '' }, `${label}: ${id === me ? 'Bạn' : nameOf(id)}`);
  const sides = el('div', { class: 'sides' }, side(v.white, '⚪ Trắng'), side(v.black, '⚫ Đen'));

  let statusText;
  if (!v.myColor) statusText = `Bạn đang xem · Lượt của ${nameOf(v.turn)}`;
  else statusText = myTurn ? 'Tới lượt bạn!' : `Đang chờ ${nameOf(v.turn)}…`;
  const status = el('div', { class: 'status' + (myTurn ? ' me' : ''), role: 'status' }, statusText);

  const promo = promoAt && el('div', { class: 'actions promo' }, el('span', {}, 'Phong cấp thành:'),
    ...'QRBN'.split('').map((t) => {
      const b = el('button', { class: 'btn', 'aria-label': NAME[t], title: NAME[t], onclick: () => { const m = promoAt; promoAt = null; send({ type: 'move', ...m, promo: t }); } });
      b.innerHTML = pieceSvg(v.myColor + t, 0, 0, 34);
      return b;
    }),
    el('button', { class: 'btn', onclick: () => { promoAt = null; rerender(); } }, 'Huỷ'));

  const actions = el('div', { class: 'actions' });
  const kind = v.undoAsk ? ['undo', 'xin đi lại'] : ['draw', 'xin hoà'];
  if (asking) {
    if (asking === me) actions.append(el('span', { class: 'muted' }, `Đang chờ đối thủ trả lời lời ${kind[1]}…`));
    else if (v.myColor) actions.append(el('span', {}, `${nameOf(asking)} ${kind[1]}.`),
      el('button', { class: 'btn btn-primary', disabled: pending, onclick: () => send({ type: kind[0] + '-yes' }) }, 'Đồng ý'),
      el('button', { class: 'btn', disabled: pending, onclick: () => send({ type: kind[0] + '-no' }) }, 'Từ chối'));
    else actions.append(el('span', { class: 'muted' }, `${nameOf(asking)} đang ${kind[1]}.`));
  } else if (v.myColor) {
    if (!myTurn && v.canUndo) actions.append(el('button', { class: 'btn', disabled: pending, onclick: () => send({ type: 'undo-ask' }) }, 'Xin đi lại'));
    actions.append(el('button', { class: 'btn', disabled: pending, onclick: () => send({ type: 'draw-ask' }) }, 'Xin hoà'),
      el('button', { class: 'btn', disabled: pending, onclick: () => confirm('Đầu hàng ván này?') && send({ type: 'resign' }) }, 'Đầu hàng'));
  }

  return [sides, v.check ? el('div', { class: 'check', role: 'alert' }, 'Chiếu!') : null,
    boardSvg(v, v.myColor === 'b', canMove, send, rerender), promo, status, actions];
}

const DRAW = {
  'het-nuoc': 'Bên tới lượt hết nước đi mà không bị chiếu.',
  'thieu-quan': 'Không bên nào còn đủ quân để chiếu hết.',
  'lap-3': 'Thế cờ lặp lại 3 lần.',
  '50-nuoc': '50 nước liền không ăn quân, không đi tốt.',
  'thoa-thuan': 'Hai bên đồng ý hoà.',
};

runTable({
  gameCode: 'V', minPlayers: 2, maxPlayers: 2, maxSeats: 10, queue: true,
  engine: { start, apply, viewFor },
  renderTable,
  bot: workerBot(new URL('./ai-worker.js', import.meta.url), botAction), botLevels: ['Dễ', 'Vừa', 'Khó'],
  resultOf: (v) => (DRAW[v.endReason]
    ? { title: '🤝 Hoà!', reason: DRAW[v.endReason] }
    : { reason: v.endReason === 'chieu-het' ? 'chiếu hết' : 'đối thủ đầu hàng' }),
});
