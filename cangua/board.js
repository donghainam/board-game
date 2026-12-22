// Vẽ bàn cờ cá ngựa bằng SVG kiểu chibi (ANam chốt đợt 1). Chỉ trả chuỗi SVG + tính đường chạy, không đụng DOM để test được bằng Node.
import { absSquare, DOOR } from './engine.js';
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
const YARD = [[0, 0], [0, 9], [9, 9], [9, 0]]; // góc trên-trái của khu chuồng 6×6
const yardSlot = (color, h) => { const [r, c] = YARD[color]; return [r + 1 + 3 * (h >> 1), c + 1 + 3 * (h & 1)]; };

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
// Ngựa chibi nhìn thẳng trong khung 100×100, thân và đầu tô theo màu người chơi.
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
const HZ = S * 1.3; // ngựa to hơn ô một chút, chân đứng ở đáy ô

const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
export const dieSvg = (n) => `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="5" y="5" width="90" height="90" rx="20" fill="#fff" ${INK}/>`
  + (PIPS[n] || []).map((k) => `<circle cx="${26 + 24 * (k % 3)}" cy="${26 + 24 * Math.floor(k / 3)}" r="${n === 1 ? 14 : 9}" fill="${n === 1 || n === 4 ? '#e03131' : '#2b2118'}"/>`).join('') + '</svg>';

const rect = (r, c, cls, extra = '') => `<rect class="${cls}" x="${c * S + 1.5}" y="${r * S + 1.5}" width="${S - 3}" height="${S - 3}" rx="7" ${extra}/>`;

// Phần không đổi trong ván: khu chuồng, đường chạy, bậc chuồng, đích.
function ground(players, avatarOf) {
  const out = [`<rect class="bg" width="${W}" height="${W}" rx="18"/>`];
  YARD.forEach(([r, c], color) => {
    const x = c * S, y = r * S, seat = players.findIndex((p) => p.color === color);
    out.push(`<rect class="yard y${color}" x="${x + 6}" y="${y + 6}" width="${6 * S - 12}" height="${6 * S - 12}" rx="26"/>`,
      `<rect class="lawn" x="${x + 20}" y="${y + 20}" width="${6 * S - 40}" height="${6 * S - 40}" rx="20"/>`);
    for (let h = 0; h < 4; h++) { const [px, py] = center(color, -1, h); out.push(`<circle class="pad p${color}" cx="${px}" cy="${py}" r="${S * 0.62}"/>`); }
    if (seat >= 0) out.push(`<svg x="${x + 2.05 * S}" y="${y + 2.05 * S}" width="${1.9 * S}" height="${1.9 * S}" style="--c:var(--c${color})">${avatarSvg(avatarFor(avatarOf(players[seat].id), seat), { head: true })}</svg>`);
  });
  TRACK.forEach(([r, c], i) => {
    const start = [0, 13, 26, 39].indexOf(i), door = [0, 1, 2, 3].findIndex((k) => absSquare(k, DOOR) === i);
    out.push(rect(r, c, `cell${start >= 0 ? ` y${start}` : door >= 0 ? ` k${door}` : ''}`));
    if (start >= 0) out.push(`<text class="mk" x="${(c + 0.5) * S}" y="${(r + 0.5) * S}">★</text>`);
  });
  LANE.forEach((f, color) => { for (let b = 1; b <= 6; b++) {
    const [r, c] = f(b);
    if (b < 6) out.push(rect(r, c, `cell k${color}`));
    else out.push(rect(r, c, `cell y${color}`));
    out.push(`<text class="ln${b === 6 ? ' top' : ''}" x="${(c + 0.5) * S}" y="${(r + 0.5) * S}">${b}</text>`);
  } });
  out.push(`<text class="goal" x="${W / 2}" y="${W / 2}">🏆</text>`);
  return out.join('');
}

// go: các con của người đang tới lượt được bấm; label(p, h): tên đọc cho trình đọc màn hình.
export function boardSvg(v, { go, avatarOf, label }) {
  const horses = v.players.flatMap((p, pi) => p.horses.map((pos, h) => {
    const [x, y] = center(p.color, pos, h), on = p.id === v.turn && go.includes(h);
    return { y, svg: `<g data-m="${pi}-${h}" class="horse h${p.color}${on ? ' go' : ''}"${on ? ` role="button" tabindex="0" data-h="${h}"` : ' role="img"'} aria-label="${label(p, h)}">`
      + (on ? `<circle class="halo" cx="${x}" cy="${y}" r="${S * 0.62}"/>` : '')
      + `<svg x="${x - HZ / 2}" y="${y + S * 0.46 - HZ}" width="${HZ}" height="${HZ}" viewBox="0 0 100 100">${HORSE}</svg></g>` };
  })).sort((a, b) => a.y - b.y); // con đứng thấp hơn vẽ sau để đè lên con phía trên
  return `<svg class="lboard" viewBox="0 0 ${W} ${W}" role="group" aria-label="Bàn cờ cá ngựa">${ground(v.players, avatarOf)}${horses.map((x) => x.svg).join('')}</svg>`;
}
