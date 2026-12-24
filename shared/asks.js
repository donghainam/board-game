// Hàng nút xin đi lại / xin hoà / đầu hàng dùng chung cho cờ vua và cờ tướng.
// v cần: undoAsk, drawAsk (id người xin hoặc null), myColor (null = người xem), turn, canUndo.
import { el } from './lobby.js';
import { confirmBox } from './confirm.js';

export function askActions(v, { me, nameOf, send, pending }) {
  const btn = (text, onclick, cls = 'btn') => el('button', { class: cls, disabled: pending, onclick }, text);
  const asker = v.undoAsk || v.drawAsk;
  if (asker) {
    const [kind, text] = v.undoAsk ? ['undo', 'xin đi lại'] : ['draw', 'xin hoà'];
    if (asker === me) return el('div', { class: 'actions' }, el('span', { class: 'muted' }, `Đang chờ đối thủ trả lời lời ${text}…`));
    if (!v.myColor) return el('div', { class: 'actions' }, el('span', { class: 'muted' }, `${nameOf(asker)} đang ${text}.`));
    return el('div', { class: 'actions' }, el('span', {}, `${nameOf(asker)} ${text}.`),
      btn('Đồng ý', () => send({ type: kind + '-yes' }), 'btn btn-primary'), btn('Từ chối', () => send({ type: kind + '-no' })));
  }
  if (!v.myColor) return el('div', { class: 'actions' });
  return el('div', { class: 'actions' },
    v.turn !== me && v.canUndo ? btn('Xin đi lại', () => send({ type: 'undo-ask' })) : null,
    btn('Xin hoà', () => send({ type: 'draw-ask' })),
    btn('Đầu hàng', async () => await confirmBox('Đầu hàng ván này?') && send({ type: 'resign' })));
}
