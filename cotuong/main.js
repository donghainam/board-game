import { el } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { start, apply, viewFor } from './engine.js';
import { botAction } from './bot.js';
import { workerBot } from '../shared/botworker.js';
import { boardSound } from '../shared/motion.js';
import { boardSvg, ui } from './board.js';

function renderTable(v, { me, nameOf, send, pending, rerender }) {
  const myTurn = v.turn === me;
  const canMove = myTurn && !v.undoAsk && !pending;
  if (!canMove) ui.selected = null;
  const side = (id, label) => el('span', { class: v.turn === id ? 'on' : '' }, `${label}: ${id === me ? 'Bạn' : nameOf(id)}`);
  const sides = el('div', { class: 'sides' }, side(v.red, '🔴 Đỏ'), side(v.black, '⚫ Đen'));

  let statusText;
  if (!v.myColor) statusText = `Bạn đang xem · Lượt của ${nameOf(v.turn)}`;
  else statusText = myTurn ? 'Tới lượt bạn!' : `Đang chờ ${nameOf(v.turn)}…`;
  const status = el('div', { class: 'status' + (myTurn ? ' me' : ''), role: 'status' }, statusText);

  const actions = el('div', { class: 'actions' });
  if (v.undoAsk) {
    if (v.undoAsk === me) actions.append(el('span', { class: 'muted' }, 'Đang chờ đối thủ đồng ý cho đi lại…'));
    else if (v.myColor) actions.append(el('span', {}, `${nameOf(v.undoAsk)} xin đi lại.`),
      el('button', { class: 'btn btn-primary', disabled: pending, onclick: () => send({ type: 'undo-yes' }) }, 'Đồng ý'),
      el('button', { class: 'btn', disabled: pending, onclick: () => send({ type: 'undo-no' }) }, 'Từ chối'));
    else actions.append(el('span', { class: 'muted' }, `${nameOf(v.undoAsk)} đang xin đi lại.`));
  } else if (v.myColor && !myTurn && v.canUndo) {
    actions.append(el('button', { class: 'btn', disabled: pending, onclick: () => send({ type: 'undo-ask' }) }, 'Xin đi lại'));
  }

  return [sides, v.check ? el('div', { class: 'check', role: 'alert' }, 'Chiếu!') : null,
    boardSvg(v, v.myColor === 'b', canMove, send, rerender), status, actions];
}

const RULES = [
  ['Mục tiêu', 'Chiếu bí tướng đối phương. Bên tới lượt mà hết nước đi hợp lệ cũng thua, dù không bị chiếu.'],
  ['Tướng 帥 將', 'Đi 1 ô ngang hoặc dọc, chỉ trong cung. Hai tướng không được đối mặt trên cùng cột khi ở giữa không có quân.'],
  ['Sĩ 仕 士', 'Đi chéo 1 ô, chỉ trong cung.'],
  ['Tượng 相 象', 'Đi chéo 2 ô, không qua sông, bị cản nếu có quân ở giữa.'],
  ['Mã 傌 馬', 'Đi 1 ô thẳng rồi 1 ô chéo, bị cản nếu có quân đứng sát ở hướng đi thẳng.'],
  ['Xe 俥 車', 'Đi ngang, dọc bao nhiêu ô cũng được, không nhảy qua quân.'],
  ['Pháo 炮 砲', 'Đi như Xe, nhưng muốn ăn phải nhảy qua đúng 1 quân.'],
  ['Tốt 兵 卒', 'Đi thẳng 1 ô; qua sông thì được đi ngang. Không đi lùi.'],
  ['Xin đi lại', 'Vừa đi xong có thể xin đi lại, đối thủ đồng ý thì bàn cờ lùi 1 nước.'],
];

runTable({
  rules: RULES,
  gameCode: 'X', minPlayers: 2, maxPlayers: 2, maxSeats: 10,
  pickPlayers: (ids) => ids.slice(0, 2),
  engine: { start, apply, viewFor },
  renderTable, soundOf: boardSound,
  bot: workerBot(new URL('./ai-worker.js', import.meta.url), botAction), botLevels: ['Dễ', 'Vừa', 'Khó'],
  lobbyExtra: { href: 'hoc.html', title: '📚 Học thế cờ', text: 'Chơi một mình với máy: giải thế cờ theo cấp, học khai cuộc rồi đánh tiếp với bot Vừa.' },
  resultOf: (v) => ({ reason: v.endReason === 'chieu-bi' ? 'chiếu bí' : 'đối thủ hết nước đi' }),
});
