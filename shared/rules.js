// Nút 📖 và bảng Luật, dùng cho game có phòng (table.js) lẫn game chơi một mình. rules: [[tên mục, nội dung], …]
import { el } from './lobby.js';

// Bảng Luật nổi giữa màn hình: mở được cả ở phòng chờ lẫn giữa ván, bàn vẽ lại phía sau không làm đóng.
export function rulesButton(rules) {
  const box = el('dialog', { class: 'rules', 'aria-label': 'Luật chơi', onclick: (e) => e.target === box && box.close() },
    el('div', { class: 'stack' },
      el('div', { class: 'row', style: 'justify-content:space-between' }, el('h3', { style: 'margin:0' }, '📖 Luật chơi'),
        el('button', { class: 'btn btn-small', 'aria-label': 'Đóng', onclick: () => box.close() }, '✕')),
      rules.map(([name, text]) => el('div', { class: 'rule' }, el('b', {}, name), el('div', {}, text)))));
  document.body.append(box);
  return el('button', { class: 'icon-btn', type: 'button', title: 'Luật chơi', 'aria-label': 'Luật chơi', onclick: () => box.showModal() }, '📖');
}
