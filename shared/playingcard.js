// Mặt lá bài tây dùng chung (Tiến Lên, Tiến Lên miền Bắc, Sâm Lốc, Phỏm, Tấn, Ba Cây).
// Hình lấy từ bộ SVG-cards 4.0.2 (LGPL-2.1, xem shared/svg-cards.NOTICE.md): một file, mỗi lá là một <g id="heart_1">…
const SUIT_ID = ['spade', 'club', 'diamond', 'heart']; // theo thứ tự ♠♣♦♥ của c & 3
const RANK_ID = { A: '1', J: 'jack', Q: 'queen', K: 'king' };
const SRC = new URL('svg-cards.svg', import.meta.url).href;
const NS = 'http://www.w3.org/2000/svg';
const SUIT_TXT = ['♠', '♣', '♦', '♥'];

// rank: nhãn trong RANKS của game ('A', '2'…'10', 'J', 'Q', 'K'); suit: 0..3.
// Trả về [hình, góc]: góc số/chất to đè lên góc in sẵn (quá nhỏ ở cỡ 46px), đọc được cả khi bài xòe chồng sát.
export function cardArt(rank, suit) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 169.075 244.64');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(NS, 'use');
  use.setAttribute('href', `${SRC}#${SUIT_ID[suit]}_${RANK_ID[rank] || rank}`);
  svg.append(use);
  const ix = document.createElement('span');
  ix.className = 'ix' + (suit >= 2 ? ' red' : '');
  ix.setAttribute('aria-hidden', 'true');
  ix.append(rank, document.createElement('br'), SUIT_TXT[suit]);
  return [svg, ix];
}
