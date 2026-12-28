// Mảnh giao diện dùng chung cho các game bài.
import { el } from './lobby.js';
import { cardArt } from './playingcard.js';

// Hàm dựng một lá bài tây: c = rank * 4 + suit (♠ ♣ ♦ ♥), ranks: tên các số theo thứ tự của game. tagOf(attrs): thẻ HTML của lá, mặc định luôn là nút.
export const cardMaker = (ranks, tagOf = () => 'button') => (c, attrs = {}) => el(tagOf(attrs),
  { class: 'pc' + ((c & 3) >= 2 ? ' red' : ''), 'aria-label': `${ranks[c >> 2]} ${'♠♣♦♥'[c & 3]}`, ...attrs }, cardArt(ranks[c >> 2], c & 3));

// Bảng 📖 bên trái bàn (xem sideLayout trong roundtable.js). rules: [[tên mục, nội dung], …]
export const rulesPanel = (rules, title = 'Luật') => ({ icon: '📖', title, body: rules.map(([n, d]) => el('div', { class: 'chr' }, el('b', {}, n), el('small', {}, d))) });
