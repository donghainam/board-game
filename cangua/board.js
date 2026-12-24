// Vẽ bàn cờ cá ngựa: bàn, ngựa, xúc xắc là ảnh dựng 3D xuất sẵn trong hinh/ (nguồn: ve/hinh.py, lấy toạ độ ô từ file này).
// Chỉ trả chuỗi SVG + tính đường chạy, không đụng DOM để test được bằng Node.
import { absSquare, DOOR, target } from './engine.js';
import { avatarSvg, avatarFor } from '../shared/avatars.js';

export const S = 40, W = 15 * S; // cạnh ô, cạnh cả bàn

// Đường chạy 52 ô theo chiều kim đồng hồ, bắt đầu từ ô xuất phát của màu 0 (hàng, cột trên lưới 15×15).
const TRACK = (() => {
  const t = [];
  const seg = (r0, c0, dr, dc, n) => { for (let i = 0; i < n; i++) t.push([r0 + dr * i, c0 + dc * i]); };
  seg(6, 1, 0, 1, 5); seg(5, 6, -1, 0, 6); seg(0, 7, 0, 1, 2);
  seg(1, 8, 1, 0, 5); seg(6, 9, 0, 1, 6); seg(7, 14, 1, 0, 2);
  seg(8, 13, 0, -1, 5); seg(9, 8, 1, 0, 6); seg(14, 7, 0, -1, 2);
  seg(13, 6, -1, 0, 5); seg(8, 5, 0, -1, 6); seg(7, 0, -1, 0, 2);
  return t;
})();
console.assert(TRACK.length === 52 && new Set(TRACK.map(String)).size === 52, 'TRACK phải có 52 ô khác nhau');

// Bậc chuồng 1..6 của từng màu: từ cửa chuồng đi vào giữa bàn.
const LANE = [
  (b) => [7, b], (b) => [b, 7], (b) => [7, 14 - b], (b) => [14 - b, 7],
];
export const YARD = [[0, 0], [0, 9], [9, 9], [9, 0]]; // góc trên-trái của khu chuồng 6×6
const yardSlot = (color, h) => { const [r, c] = YARD[color]; return [r + 1.3 + 2.8 * (h >> 1), c + 1 + 3 * (h & 1)]; }; // hàng trên thấp hơn mái hiên

function cellOf(color, pos, h) {
  if (pos < 0) return yardSlot(color, h);
  if (pos <= DOOR) return TRACK[absSquare(color, pos)];
  return LANE[color](pos - DOOR);
}
// Tâm ô trong SVG.
export const center = (color, pos, h) => { const [r, c] = cellOf(color, pos, h); return [(c + 0.5) * S, (r + 0.5) * S]; };

// ---------- Hiệu ứng ----------
// So 2 lần vẽ: con vừa đi (walk) và con vừa bị đá về chuồng (kick), { pi, h, from, to }; ván mới hoặc nhảy nhiều nước thì null.
export function horseSteps(prev, next) {
  if (!prev || prev.length !== next.length || prev.some((p, i) => p.id !== next[i].id)) return null;
  const diff = next.flatMap((p, pi) => p.horses.flatMap((to, h) => (to === prev[pi].horses[h] ? [] : [{ pi, h, from: prev[pi].horses[h], to }])));
  const walk = diff.filter((d) => d.to >= 0), kick = diff.filter((d) => d.to < 0);
  return walk.length === 1 && kick.length <= 1 ? { walk: walk[0], kick: kick[0] || null } : null;
}

const HOP = 110; // ms mỗi ô
// Danh sách hiệu ứng cho startRun (shared/motion.js): ngựa nhảy từng ô, tới nơi thì con bị đá mới bay về chuồng.
export function horseRun(steps, players) {
  const { walk, kick } = steps;
  const at = ({ pi, h }, pos) => center(players[pi].color, pos, h);
  const end = at(walk, walk.to);
  const path = [at(walk, walk.from)];
  for (let p = walk.from + 1; p <= walk.to; p++) path.push(at(walk, p));
  const go = (x, y) => ({ transform: `translate(${x - end[0]}px, ${y - end[1]}px)` });
  const frames = path.flatMap(([x, y], i) => (i ? [go((x + path[i - 1][0]) / 2, (y + path[i - 1][1]) / 2 - S * 0.45), go(x, y)] : [go(x, y)]));
  const ms = Math.max(260, HOP * (path.length - 1));
  const list = [{ id: `${walk.pi}-${walk.h}`, ms, frames, easing: 'linear' }];
  if (kick) {
    const [x0, y0] = at(kick, kick.from), [x, y] = at(kick, -1);
    list.push({ id: `${kick.pi}-${kick.h}`, ms: 500, delay: ms, frames: [
      { transform: `translate(${x0 - x}px, ${y0 - y}px)` },
      { transform: `translate(${(x0 - x) / 2}px, ${(y0 - y) / 2 - 2 * S}px)` },
      { transform: 'translate(0px, 0px)' }] });
  }
  return list;
}

// ---------- Hình ----------
const INK = 'stroke="#3f2f1f" stroke-width="3" stroke-linejoin="round"';
// Ngựa chibi nhìn thẳng trong khung 100×100, tô theo --h: tranh bìa trang chủ và lá bài Loạn Đả dùng, bàn cờ thì dùng quân gỗ bên dưới.
export const HORSE = `<ellipse cx="50" cy="93" rx="29" ry="6" fill="#000" fill-opacity=".25"/>
  <path d="M24 92Q22 60 50 60Q78 60 76 92Z" fill="var(--h)" ${INK}/>
  <path d="M27 27L21 3Q36 5 43 17Z" fill="var(--h)" ${INK}/><path d="M73 27L79 3Q64 5 57 17Z" fill="var(--h)" ${INK}/>
  <ellipse cx="50" cy="42" rx="29" ry="30" fill="var(--h)" ${INK}/>
  <path d="M46 14Q50 34 50 50Q50 34 54 14Z" fill="#fff" fill-opacity=".55"/>
  <path d="M35 17Q38 -1 52 3Q66 1 65 18Q60 28 54 21Q50 31 45 21Q39 28 35 17Z" fill="#5c3317" ${INK}/>
  <ellipse cx="50" cy="60" rx="21" ry="14" fill="#ffe8cc" ${INK}/>
  <circle cx="42" cy="58" r="2.4" fill="#3f2f1f"/><circle cx="58" cy="58" r="2.4" fill="#3f2f1f"/>
  <path d="M43 65Q50 70 57 65" fill="none" stroke="#3f2f1f" stroke-width="2.4" stroke-linecap="round"/>
  <ellipse cx="36" cy="40" rx="4.4" ry="6" fill="#2b2118"/><ellipse cx="64" cy="40" rx="4.4" ry="6" fill="#2b2118"/>
  <circle cx="37.6" cy="37.6" r="1.8" fill="#fff"/><circle cx="65.6" cy="37.6" r="1.8" fill="#fff"/>`;
const HZ = S * 1.5; // quân cờ to hơn ô, đế đứng ở đáy ô
const F = 14; // viền gỗ quanh bàn, đã có trong ảnh bàn

export const PICS = ['ban', 'h0', 'h1', 'h2', 'h3', 'x1', 'x2', 'x3', 'x4', 'x5', 'x6']; // bàn, ngựa theo màu, mặt xúc xắc
export const pic = (name) => new URL(`./hinh/${name}.webp?v=1`, import.meta.url).href;
// Không nhận chạm: giữ lâu trên điện thoại khỏi bật menu lưu ảnh, chạm rơi xuống bàn bên dưới.
const image = (name, x, y, size) => `<image href="${pic(name)}" x="${x}" y="${y}" width="${size}" height="${size}" pointer-events="none"/>`;
export const dieImg = (n) => `<img src="${pic(`x${n}`)}" alt="">`;

const AVA_C = [0, 2, 6, 1]; // --c0..--c3 (đỏ, lá, vàng, dương) ứng với AVATAR_COLORS
// Phần không đổi trong ván: ảnh bàn và mặt nhân vật đứng giữa khu chuồng của mình.
const ground = (players, avatarOf) => image('ban', -F, -F, W + 2 * F) + YARD.map(([r, c], color) => {
  const seat = players.findIndex((p) => p.color === color);
  return seat < 0 ? '' : `<svg x="${(c + 2.05) * S}" y="${(r + 2.2) * S}" width="${1.9 * S}" height="${1.9 * S}">${avatarSvg(avatarFor(avatarOf(players[seat].id), seat), { head: true, c: AVA_C[color] })}</svg>`;
}).join('');

// Nước đi được của người đang tới lượt: { h, to, kick } (kick: con sẽ bị đá), hỏi thẳng luật để không lệch với chủ bàn.
export function moves(v, go) {
  const pi = v.players.findIndex((p) => p.id === v.turn);
  return go.map((h) => ({ h, ...target(v, pi, h, v.roll) }));
}

// Đường đi và ô sẽ tới. Ngựa không nhảy qua nhau nên các đường không đè lên nhau; con còn trong chuồng chỉ đánh dấu ô ★.
function hints(v, list) {
  const { color, horses } = v.players.find((p) => p.id === v.turn);
  return list.map(({ h, to, kick }) => {
    const path = [];
    for (let p = horses[h]; p >= 0 && p <= to; p++) path.push(center(color, p, h).join(' '));
    const [x, y] = center(color, to, h);
    return (path.length ? `<path class="way under" d="M${path.join('L')}"/><path class="way" d="M${path.join('L')}"/>` : '')
      + `<circle class="to${kick ? ' kick' : ''}" cx="${x}" cy="${y}" r="${S * (kick ? 0.76 : 0.42)}"/>`;
  }).join('');
}

// go: các con của người đang tới lượt được bấm; label(p, h): tên đọc cho trình đọc màn hình.
export function boardSvg(v, { go, avatarOf, label }) {
  const horses = v.players.flatMap((p, pi) => p.horses.map((pos, h) => {
    const [x, y] = center(p.color, pos, h), on = p.id === v.turn && go.includes(h);
    return { y, svg: `<g data-m="${pi}-${h}" class="horse${on ? ' go' : ''}"${on ? ` role="button" tabindex="0" data-h="${h}"` : ' role="img"'} aria-label="${label(p, h)}">`
      + (on ? `<ellipse class="halo" cx="${x}" cy="${y + S * 0.2}" rx="${S * 0.74}" ry="${S * 0.48}"/>` : '')
      + image(`h${p.color}`, x - HZ / 2, y + S * 0.5 - HZ, HZ) + '</g>' };
  })).sort((a, b) => a.y - b.y); // con đứng thấp hơn vẽ sau để đè lên con phía trên
  return `<svg class="lboard" viewBox="${-F} ${-F} ${W + 2 * F} ${W + 2 * F}" role="group" aria-label="Bàn cờ cá ngựa">${ground(v.players, avatarOf)}${go.length ? hints(v, moves(v, go)) : ''}${horses.map((x) => x.svg).join('')}</svg>`;
}
