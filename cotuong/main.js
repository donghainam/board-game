import { el } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { start, apply, viewFor } from './engine.js';
import { botAction } from './bot.js';
import { workerBot } from '../shared/botworker.js';
import { boardSound } from '../shared/motion.js';
import { boardSvg, ui } from './board.js';
import { askActions } from '../shared/asks.js';

function renderTable(v, { me, nameOf, send, pending, rerender, endPanel }) {
  const myTurn = v.turn === me && !v.winner;
  const canMove = myTurn && !v.undoAsk && !v.drawAsk && !pending;
  if (!canMove) ui.selected = null;
  const side = (id, label) => el('span', { class: v.turn === id && !v.winner ? 'on' : '' }, `${label}: ${id === me ? 'Bạn' : nameOf(id)}`);
  const sides = el('div', { class: 'sides' }, side(v.red, '🔴 Đỏ'), side(v.black, '⚫ Đen'));

  let statusText;
  if (!v.myColor) statusText = `Bạn đang xem · Lượt của ${nameOf(v.turn)}`;
  else statusText = myTurn ? 'Tới lượt bạn!' : `Đang chờ ${nameOf(v.turn)}…`;
  const status = el('div', { class: 'status' + (myTurn ? ' me' : ''), role: 'status' }, statusText);

  return [sides, v.check && !v.winner ? el('div', { class: 'check', role: 'alert' }, 'Chiếu!') : null,
    boardSvg(v, v.myColor === 'b', canMove, send, rerender), ...(endPanel ? [endPanel] : [status, askActions(v, { me, nameOf, send, pending })])];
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
  ['Xin hoà, đầu hàng', 'Xin hoà lúc nào cũng được, đối thủ đồng ý thì ván hoà, không ai được điểm. Đầu hàng thì đối thủ thắng ngay.'],
  ['Tự hoà', 'Hai bên đều hết xe, mã, pháo, tốt thì ván hoà. 60 nước liền mỗi bên mà không ai ăn quân nào thì cũng hoà.'],
];

const DRAW = { 'thoa-thuan': 'Hai bên đồng ý hoà.', 'thieu-quan': 'Hai bên hết xe, mã, pháo, tốt, không ai chiếu bí được nữa.', '60-nuoc': '60 nước liền mỗi bên không ai ăn quân.' };

runTable({
  rules: RULES,
  gameCode: 'X', minPlayers: 2, maxPlayers: 2, maxSeats: 10, queue: true,
  engine: { start, apply, viewFor },
  renderTable, soundOf: boardSound,
  bot: workerBot(new URL('./ai-worker.js', import.meta.url), botAction), botLevels: ['Dễ', 'Vừa', 'Khó'],
  lobbyExtra: { href: 'hoc.html', title: '📚 Học thế cờ', text: 'Chơi một mình với máy: giải thế cờ theo cấp, học khai cuộc rồi đánh tiếp với bot Vừa.' },
  resultOf: (v) => (DRAW[v.endReason]
    ? { title: '🤝 Hoà!', reason: DRAW[v.endReason] }
    : { reason: { 'chieu-bi': 'chiếu bí', 'dau-hang': 'đối thủ đầu hàng' }[v.endReason] || 'đối thủ hết nước đi' }),
});
