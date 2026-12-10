import { el } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { start, apply, viewFor, legalMoves } from './engine.js';
import { botAction } from './bot.js';

const S = 50, W = 8 * S; // cạnh ô, cạnh bàn
const NAME = { Q: 'Hậu', R: 'Xe', B: 'Tượng', N: 'Mã' };
const BASE = '<rect x="22" y="80" width="56" height="10" rx="3"/>';
// Hình quân tự vẽ trong khung 100×100, dùng chung cho bàn cờ và nút phong cấp.
const SHAPE = {
  P: '<path d="M36 80 Q40 58 44 47 A13 13 0 1 1 56 47 Q60 58 64 80 Z"/>',
  R: '<path d="M30 80 L33 42 H27 V22 H36 V30 H45 V22 H55 V30 H64 V22 H73 V42 H67 L70 80 Z"/>',
  N: '<path d="M30 80 Q30 60 44 50 Q36 52 30 56 Q21 52 26 43 Q38 28 46 22 L44 12 L53 20 Q73 26 72 52 Q72 66 70 80 Z"/><circle class="dt" cx="44" cy="33" r="3"/>',
  B: '<path d="M36 80 Q40 66 44 60 Q30 50 40 34 Q46 26 50 22 Q54 26 60 34 Q70 50 56 60 Q60 66 64 80 Z"/><circle cx="50" cy="15" r="5"/><path class="dt" d="M54 34 L45 47" fill="none"/>',
  Q: '<path d="M28 80 L21 34 L36 56 L37 27 L46 52 L50 21 L54 52 L63 27 L64 56 L79 34 L72 80 Z"/>'
    + [[21, 31], [37, 24], [50, 18], [63, 24], [79, 31]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5"/>`).join(''),
  K: '<path d="M30 80 Q23 56 30 45 Q40 36 50 47 Q60 36 70 45 Q77 56 70 80 Z"/><path d="M46 12 H54 V20 H62 V28 H54 V42 H46 V28 H38 V20 H46 Z"/>',
};
const pieceSvg = (p, x, y, size, cls = '') => `<svg class="pc ${p[0]} ${cls}" x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 100 100">${SHAPE[p[1]]}${BASE}</svg>`;

let selected = null;
let promoAt = null; // { from, to } đang chờ chọn quân phong cấp

function boardSvg(v, flip, canMove, send, rerender) {
  const pos = (i) => {
    let r = Math.floor(i / 8), c = i % 8;
    if (flip) { r = 7 - r; c = 7 - c; }
    return [c * S, r * S];
  };
  const moves = selected === null ? [] : legalMoves(v.board, v.myColor, v.castling, v.ep).filter((m) => m.from === selected);
  const targets = [...new Set(moves.map((m) => m.to))];
  const out = [];
  for (let i = 0; i < 64; i++) {
    const [x, y] = pos(i);
    const dark = (Math.floor(i / 8) + i) % 2 === 1;
    out.push(`<rect class="${dark ? 'dk' : 'lt'}" x="${x}" y="${y}" width="${S}" height="${S}"/>`);
  }
  if (v.last) for (const i of [v.last.from, v.last.to]) { const [x, y] = pos(i); out.push(`<rect class="last" x="${x}" y="${y}" width="${S}" height="${S}"/>`); }
  if (v.check) { const [x, y] = pos(v.board.indexOf((v.turn === v.white ? 'w' : 'b') + 'K')); out.push(`<rect class="chk" x="${x}" y="${y}" width="${S}" height="${S}"/>`); }
  if (selected !== null) { const [x, y] = pos(selected); out.push(`<rect class="sel" x="${x}" y="${y}" width="${S}" height="${S}"/>`); }
  // Toạ độ a–h ở hàng dưới cùng, 1–8 ở cột trái, theo góc nhìn đang lật hay không.
  for (let k = 0; k < 8; k++) {
    const file = String.fromCharCode(97 + (flip ? 7 - k : k)), rank = flip ? k + 1 : 8 - k;
    out.push(`<text class="co" x="${k * S + S - 3}" y="${W - 3}" text-anchor="end">${file}</text>`,
      `<text class="co" x="3" y="${k * S + 11}">${rank}</text>`);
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
  wrap.innerHTML = `<svg class="board" viewBox="0 0 ${W} ${W}" role="img" aria-label="Bàn cờ vua">${out.join('')}</svg>`;
  const node = wrap.firstElementChild;
  if (canMove) node.addEventListener('click', (e) => {
    const box = node.getBoundingClientRect();
    let c = Math.floor((e.clientX - box.left) * 8 / box.width);
    let r = Math.floor((e.clientY - box.top) * 8 / box.height);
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
  gameCode: 'V', minPlayers: 2, maxPlayers: 2, maxSeats: 10,
  pickPlayers: (ids) => ids.slice(0, 2),
  engine: { start, apply, viewFor },
  renderTable,
  bot: botAction,
  resultOf: (v) => (DRAW[v.endReason]
    ? { title: '🤝 Hoà!', reason: DRAW[v.endReason] }
    : { reason: v.endReason === 'chieu-het' ? 'chiếu hết' : 'đối thủ đầu hàng' }),
});
