// Hộp hỏi Đồng ý / Huỷ ngay trong trang, thay confirm() của trình duyệt: confirm() dừng cả trang, máy chủ bàn để nó mở
// quá 9 giây thì mọi máy khác mất kết nối. Trả Promise: true là đồng ý; trong lúc chờ ván vẫn chạy, nên bên gọi tự xem lại ván còn đó không.
import { el } from './lobby.js';

let box = null;
export const closeConfirm = () => box?.close();

export function confirmBox(text) {
  closeConfirm();
  return new Promise((resolve) => {
    const d = el('dialog', { class: 'rules', role: 'alertdialog', 'aria-label': text, onclick: (e) => e.target === d && d.close(),
      onclose: () => { if (box === d) box = null; d.remove(); resolve(d.returnValue === 'ok'); } },
    el('form', { method: 'dialog', class: 'stack', style: 'padding:16px;gap:14px' }, el('div', {}, text),
      el('div', { class: 'actions' }, el('button', { class: 'btn', value: '' }, 'Huỷ'), el('button', { class: 'btn btn-primary', value: 'ok' }, 'Đồng ý'))));
    document.body.append(box = d);
    d.showModal();
  });
}
