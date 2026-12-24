// Mặt lá bài tây dùng chung (Tiến Lên, Tiến Lên miền Bắc, Sâm Lốc, Phỏm, Tấn, Ba Cây). Tự vẽ (ANam yêu cầu vẽ lại).
// Lá trên điện thoại chỉ ~46px nên bỏ kiểu xếp nhiều chấm: số và chất thật to ở góc trái (đọc được cả khi bài xòe chồng sát),
// một chất lớn ở giữa; A có vòng nguyệt quế.
// Không dùng gradient có id: cả trang có hàng chục lá, id trùng nhau dễ mất màu khi lá đầu tiên bị gỡ.
import { avatarSvg } from './avatars.js';
const RED = '#e02f3a', BLACK = '#25283d', GOLD = '#ffc933';

// Chất vẽ quanh gốc (0,0), cao ~80; thứ tự ♠♣♦♥ của c & 3.
const SUIT = [
  '<path d="M0-42C48-6 46 28 20 28 10 28 5 22 2 15 3 28 8 35 15 40H-15C-8 35-3 28-2 15-5 22-10 28-20 28-46 28-48-6 0-42Z"/>',
  '<path d="M-3 8Q-3 30-15 40H15Q3 30 3 8Z"/><circle cx="0" cy="-20" r="19"/><circle cx="-20" cy="9" r="19"/><circle cx="20" cy="9" r="19"/><circle cx="0" cy="0" r="10"/>',
  '<path d="M0-44Q14-18 34 0 14 18 0 44-14 18-34 0-14-18 0-44Z"/>',
  '<path d="M0 40C-52 2-46-38-21-38-9-38-1-29 0-20 1-29 9-38 21-38 46-38 52 2 0 40Z"/>',
];
const SHINE = ['<ellipse cx="-17" cy="4" rx="8" ry="5"/>', '<ellipse cx="-6" cy="-27" rx="7" ry="4.5"/>', '<ellipse cx="-9" cy="-10" rx="6" ry="4"/>', '<ellipse cx="-23" cy="-23" rx="8" ry="5.5"/>'];
const suitAt = (s, x, y, k, shine = true) => `<g transform="translate(${x} ${y}) scale(${k})" fill="${s >= 2 ? RED : BLACK}">${SUIT[s]}${shine ? `<g fill="#fff" fill-opacity=".38" transform="rotate(-32 -14 -10)">${SHINE[s]}</g>` : ''}</g>`;

// J, Q, K là ba nhân vật nét Việt, cùng người với tranh bìa ở trang chủ: ảnh trong nhanvat/, khung cắt lấy nửa người trên; áo đỏ cho ♥♦, xanh cho ♠♣.
const FACE = { J: ['khan-dong', '14 34 172 204'], Q: ['ao-dai', '26 2 172 204'], K: ['ong-dia', '28 50 172 204'] };
const face = ([id, crop], s) => `<path d="M22 143V74Q22 46 50 46H100V143Z" fill="${s >= 2 ? '#fde3d0' : '#dce7f5'}"/>`
  + avatarSvg(id, { c: s >= 2 ? 0 : 1 }).replace(/viewBox="[^"]*"/, `x="19" y="47" width="81" height="96" viewBox="${crop}"`);
const leaf = (a) => `<ellipse cx="0" cy="-43" rx="4.6" ry="10" fill="${GOLD}" transform="rotate(${a}) rotate(28 0 -43)"/>`;
const ace = (s) => `<g transform="translate(60 93) scale(.76)">${[40, 64, 88, 112, 136, 160, -40, -64, -88, -112, -136, -160].map((a) => (a > 0 ? leaf(a) : `<g transform="scale(-1 1)">${leaf(-a)}</g>`)).join('')}</g>${suitAt(s, 60, 93, 0.58)}`;

// rank: nhãn trong RANKS của game ('A', '2'…'10', 'J', 'Q', 'K'); suit: 0..3. Trả về mảng node để đặt vào nút lá bài.
export function cardArt(rank, suit) {
  const color = suit >= 2 ? RED : BLACK;
  const art = FACE[rank] ? face(FACE[rank], suit) : /* dồn về góc phải dưới, chừa chỗ cho số và chất */ rank === 'A' ? ace(suit) : suitAt(suit, 61, 97, 0.8);
  const box = document.createElement('span');
  box.innerHTML = `<svg viewBox="0 0 100 143" width="100%" height="100%" aria-hidden="true">${art}`
    + `<text x="${rank === '10' ? 4 : 7}" y="37" font-size="42" font-weight="800" font-family="system-ui, sans-serif" fill="${color}"${rank === '10' ? ' textLength="42" lengthAdjust="spacingAndGlyphs"' : ''}>${rank}</text>`
    + `${suitAt(suit, 20, 56, 0.33, false)}</svg>`;
  return [box.firstChild];
}
