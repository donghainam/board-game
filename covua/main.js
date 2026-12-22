import { el } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { start, apply, viewFor } from './engine.js';
import { botAction } from './bot.js';
import { workerBot } from '../shared/botworker.js';
import { boardSound } from '../shared/motion.js';
import { boardSvg, ui, pieceSvg, NAME } from './board.js';
import { askActions } from '../shared/asks.js';

function renderTable(v, { me, nameOf, send, pending, rerender, endPanel }) {
  const myTurn = v.turn === me && !v.winner;
  const asking = v.undoAsk || v.drawAsk;
  const canMove = myTurn && !asking && !pending;
  if (!canMove) { ui.selected = null; ui.promoAt = null; }
  const side = (id, label) => el('span', { class: v.turn === id && !v.winner ? 'on' : '' }, `${label}: ${id === me ? 'Bạn' : nameOf(id)}`);
  const sides = el('div', { class: 'sides' }, side(v.white, '⚪ Trắng'), side(v.black, '⚫ Đen'));

  let statusText;
  if (!v.myColor) statusText = `Bạn đang xem · Lượt của ${nameOf(v.turn)}`;
  else statusText = myTurn ? 'Tới lượt bạn!' : `Đang chờ ${nameOf(v.turn)}…`;
  const status = el('div', { class: 'status' + (myTurn ? ' me' : ''), role: 'status' }, statusText);

  const promo = ui.promoAt && el('div', { class: 'actions promo' }, el('span', {}, 'Phong cấp thành:'),
    ...'QRBN'.split('').map((t) => {
      const b = el('button', { class: 'btn', 'aria-label': NAME[t], title: NAME[t], onclick: () => { const m = ui.promoAt; ui.promoAt = null; send({ type: 'move', ...m, promo: t }); } });
      b.innerHTML = pieceSvg(v.myColor + t, 0, 0, 34);
      return b;
    }),
    el('button', { class: 'btn', onclick: () => { ui.promoAt = null; rerender(); } }, 'Huỷ'));

  return [sides, v.check ? el('div', { class: 'check', role: 'alert' }, 'Chiếu!') : null,
    boardSvg(v, v.myColor === 'b', canMove, send, rerender), promo, ...(endPanel ? [endPanel] : [status, askActions(v, { me, nameOf, send, pending })])];
}

const DRAW = {
  'het-nuoc': 'Bên tới lượt hết nước đi mà không bị chiếu.',
  'thieu-quan': 'Không bên nào còn đủ quân để chiếu hết.',
  'lap-3': 'Thế cờ lặp lại 3 lần.',
  '50-nuoc': '50 nước liền không ăn quân, không đi tốt.',
  'thoa-thuan': 'Hai bên đồng ý hoà.',
};

const RULES = [
  ['Mục tiêu', 'Chiếu hết vua đối phương. Trắng đi trước.'],
  ['Vua, Hậu', 'Vua đi 1 ô mọi hướng. Hậu đi thẳng hoặc chéo bao nhiêu ô cũng được.'],
  ['Xe, Tượng, Mã', 'Xe đi thẳng, Tượng đi chéo. Mã đi hình chữ L và nhảy qua được quân khác.'],
  ['Tốt', 'Đi thẳng 1 ô, lần đầu được đi 2 ô, ăn chéo. Tới hàng cuối thì phong thành Hậu, Xe, Tượng hoặc Mã.'],
  ['Nhập thành', 'Vua đi 2 ô về phía Xe, Xe nhảy qua. Cả hai chưa từng đi, ở giữa trống, vua không bị chiếu và không đi qua ô bị khống chế.'],
  ['Bắt tốt qua đường', 'Tốt đối phương vừa đi 2 ô đứng cạnh tốt mình thì được ăn chéo ra sau nó, chỉ ngay nước đó.'],
  ['Hoà', 'Hết nước đi mà không bị chiếu, thiếu quân để chiếu hết, thế cờ lặp 3 lần, 50 nước không ăn quân và không đi tốt, hoặc hai bên đồng ý.'],
];

runTable({
  rules: RULES,
  gameCode: 'V', minPlayers: 2, maxPlayers: 2, maxSeats: 10, queue: true,
  engine: { start, apply, viewFor },
  renderTable, soundOf: boardSound,
  bot: workerBot(new URL('./ai-worker.js', import.meta.url), botAction), botLevels: ['Dễ', 'Vừa', 'Khó'],
  lobbyExtra: { href: 'hoc.html', title: '📚 Học thế cờ', text: 'Chơi một mình với máy: giải thế cờ theo cấp, học khai cuộc rồi đánh tiếp với bot Vừa.' },
  resultOf: (v) => (DRAW[v.endReason]
    ? { title: '🤝 Hoà!', reason: DRAW[v.endReason] }
    : { reason: v.endReason === 'chieu-het' ? 'chiếu hết' : 'đối thủ đầu hàng' }),
});
