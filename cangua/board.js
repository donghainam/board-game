// Vẽ bàn cờ cá ngựa bằng SVG kiểu bộ cờ gỗ sơn màu. Chỉ trả chuỗi SVG + tính đường chạy, không đụng DOM để test được bằng Node.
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
const YARD = [[0, 0], [0, 9], [9, 9], [9, 0]]; // góc trên-trái của khu chuồng 6×6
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
const F = 14; // viền gỗ quanh bàn

// Quân ngựa gỗ sơn, nhìn nghiêng: ưu tiên dáng rõ vì trên điện thoại ô chỉ ~24px. Sơn theo --h, bóng là lớp phủ trắng → đen.
const NECK = 'M30 80C31 66 47 62 48 49C42 53 37 53 33 57C27 63 16 60 14 52C13 45 20 41 24 34C27 26 32 20 39 17L41 3L52 13C73 17 84 38 80 62C78 70 76 75 76 80Z';
const DEFS = `<defs>
  <linearGradient id="cgw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0d6a2"/><stop offset="1" stop-color="#d9ae6c"/></linearGradient>
  <linearGradient id="cgf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a5830"/><stop offset=".5" stop-color="#6b4122"/><stop offset="1" stop-color="#4a2b15"/></linearGradient>
  <linearGradient id="cgs" x1="0" y1="0" x2="1" y2=".5"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>
  <radialGradient id="cgg" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#fff3bf"/><stop offset=".5" stop-color="#f2bf3c"/><stop offset="1" stop-color="#a86f10"/></radialGradient>
  <radialGradient id="cgp" cx=".4" cy=".32" r=".75"><stop offset="0" stop-color="#fff6e0"/><stop offset="1" stop-color="#dcb981"/></radialGradient>
  <symbol id="cgh" viewBox="0 0 100 100"><g stroke="#2b1a0e" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="54" cy="93" rx="36" ry="6" fill="#000" fill-opacity=".3" stroke="none"/>
    <path d="M50 11C78 8 97 36 88 70L76 72C82 46 70 26 50 19Z" fill="#4a2c17"/>
    <path d="${NECK}" fill="var(--h)"/><path d="${NECK}" fill="url(#cgs)"/>
    <path d="M22 82Q22 77 28 77H78Q84 77 84 82V87Q84 94 53 94Q22 94 22 87Z" fill="var(--h)"/><path d="M22 82Q22 77 28 77H78Q84 77 84 82V87Q84 94 53 94Q22 94 22 87Z" fill="url(#cgs)"/>
    <path d="M39 17Q34 25 40 32Q48 26 52 13Z" fill="#4a2c17"/>
    <path d="M27 31Q35 40 33 56M33 45Q46 45 56 33" fill="none" stroke="#ffe08a" stroke-width="4"/>
    <circle cx="41" cy="37" r="4.6" fill="#fff" stroke-width="2.4"/><circle cx="40" cy="37.4" r="2" fill="#2b1a0e" stroke="none"/>
    <circle cx="20" cy="49" r="2.2" fill="#2b1a0e" stroke="none"/>
  </g></symbol>
</defs>`;

const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
export const dieSvg = (n) => `<svg viewBox="0 0 100 100" aria-hidden="true"><defs>
  <radialGradient id="cgd" cx=".32" cy=".25" r=".95"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#f8efdd"/><stop offset="1" stop-color="#d8c29a"/></radialGradient></defs>
  <rect x="5" y="9" width="90" height="88" rx="22" fill="#a98a58"/><rect x="5" y="4" width="90" height="88" rx="22" fill="url(#cgd)" stroke="#8a6a3a" stroke-width="2"/>`
  + (PIPS[n] || []).map((k) => { const x = 26 + 24 * (k % 3), y = 24 + 24 * Math.floor(k / 3), r = n === 1 ? 15 : 9.5, red = n === 1 || n === 4;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${red ? '#d6281f' : '#2b2118'}"/><path d="M${x - r * 0.6} ${y + r * 0.55}A${r * 0.8} ${r * 0.8} 0 0 0 ${x + r * 0.6} ${y + r * 0.55}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>`; }).join('') + '</svg>';

// Ô gỗ: miếng tối lệch xuống dưới làm cạnh dày, miếng sáng ở trên.
const rect = (r, c, cls) => `<rect class="edge" x="${c * S + 1.5}" y="${r * S + 3.5}" width="${S - 3}" height="${S - 4}" rx="7"/>`
  + `<rect class="${cls}" x="${c * S + 1.5}" y="${r * S + 1}" width="${S - 3}" height="${S - 4}" rx="7"/>`;

// Khu chuồng nhìn từ góc trên-trái của nó: nền rơm, hàng rào gỗ, mái hiên sọc theo màu người chơi.
function stable(color) {
  const L = 6 * S, w = (L - 12) / 8, out = [];
  out.push(`<rect class="yard y${color}" x="6" y="6" width="${L - 12}" height="${L - 12}" rx="16"/><rect class="hay k${color}" x="18" y="18" width="${L - 36}" height="${L - 36}" rx="8"/>`,
    `<path class="straw" d="M62 118l12-5M60 124l14 1M168 116l12 6M166 124l13-4M106 200l12-5M112 206l14 2M40 150l10-4M192 152l10 4"/>`);
  const rail = `M20 40V${L - 20}H${L - 20}V40`;
  out.push(`<path class="rail" d="${rail}"/><path class="rail in" d="${rail}"/>`);
  const post = (x, y) => out.push(`<rect class="post" x="${x - 5}" y="${y - 8}" width="10" height="16" rx="3"/>`);
  for (let k = 0; k < 5; k++) { post(20, 58 + 38 * k); post(L - 20, 58 + 38 * k); if (k && k < 5) post(20 + 40 * k, L - 20); }
  for (let k = 0; k < 8; k++) out.push(`<path class="roof ${k % 2 ? 'white' : 'y' + color}" d="M${6 + w * k} 6h${w}v18a${w / 2} ${w / 2} 0 0 1 ${-w} 0z"/>`);
  out.push(`<rect class="beam" x="2" y="2" width="${L - 4}" height="9" rx="4"/>`);
  return out.join('');
}

const AVA_C = [0, 2, 6, 1]; // --c0..--c3 (đỏ, lá, vàng, dương) ứng với AVATAR_COLORS
// Phần không đổi trong ván: khung gỗ, khu chuồng, đường chạy, bậc chuồng, đích.
function ground(players, avatarOf) {
  const out = [DEFS, `<rect x="${-F}" y="${-F}" width="${W + 2 * F}" height="${W + 2 * F}" rx="22" fill="url(#cgf)"/><rect x="-3" y="-3" width="${W + 6}" height="${W + 6}" rx="12" fill="url(#cgw)" stroke="#e2b04a" stroke-width="3"/>`];
  YARD.forEach(([r, c], color) => {
    const seat = players.findIndex((p) => p.color === color);
    out.push(`<g transform="translate(${c * S} ${r * S})">${stable(color)}</g>`);
    for (let h = 0; h < 4; h++) { const [px, py] = center(color, -1, h); out.push(`<ellipse class="pad" cx="${px}" cy="${py + 10}" rx="${S * 0.68}" ry="${S * 0.46}"/>`); }
    if (seat >= 0) out.push(`<svg x="${(c + 2.05) * S}" y="${(r + 2.2) * S}" width="${1.9 * S}" height="${1.9 * S}">${avatarSvg(avatarFor(avatarOf(players[seat].id), seat), { head: true, c: AVA_C[color] })}</svg>`);
  });
  out.push(`<rect x="${6 * S + 1}" y="${6 * S + 1}" width="${3 * S - 2}" height="${3 * S - 2}" rx="12" fill="url(#cgf)" stroke="#e2b04a" stroke-width="3"/>`);
  for (const x of [6.5, 8.5]) for (const y of [6.5, 8.5]) out.push(`<text class="gold" x="${x * S}" y="${y * S}">✦</text>`);
  TRACK.forEach(([r, c], i) => {
    const start = [0, 13, 26, 39].indexOf(i), door = [0, 1, 2, 3].findIndex((k) => absSquare(k, DOOR) === i);
    out.push(rect(r, c, `cell${start >= 0 ? ` y${start}` : door >= 0 ? ` k${door}` : ''}`));
    if (start >= 0) out.push(`<text class="mk" x="${(c + 0.5) * S}" y="${(r + 0.5) * S}">★</text>`);
  });
  LANE.forEach((f, color) => { for (let b = 1; b <= 6; b++) {
    const [r, c] = f(b);
    out.push(rect(r, c, `cell ${b < 6 ? 'k' : 'y'}${color}`), `<text class="ln${b === 6 ? ' top' : ''}" x="${(c + 0.5) * S}" y="${(r + 0.5) * S}">${b}</text>`);
  } });
  const m = W / 2;
  out.push(`<circle cx="${m}" cy="${m}" r="${S * 0.62}" fill="url(#cgg)" stroke="#5c3a10" stroke-width="2.5"/>`, // đích: huy hiệu vàng có cúp
    `<path d="M${m - 9} ${m - 13}h18v8a9 9 0 0 1-18 0zM${m - 9} ${m - 10}h-5q0 9 7 9M${m + 9} ${m - 10}h5q0 9-7 9M${m} ${m + 4}v6M${m - 7} ${m + 12}h14" fill="#fff8dc" stroke="#5c3a10" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`);
  return out.join('');
}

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
    return { y, svg: `<g data-m="${pi}-${h}" class="horse h${p.color}${on ? ' go' : ''}"${on ? ` role="button" tabindex="0" data-h="${h}"` : ' role="img"'} aria-label="${label(p, h)}">`
      + (on ? `<ellipse class="halo" cx="${x}" cy="${y + S * 0.2}" rx="${S * 0.74}" ry="${S * 0.48}"/>` : '')
      + `<use href="#cgh" x="${x - HZ / 2}" y="${y + S * 0.5 - HZ}" width="${HZ}" height="${HZ}"/></g>` };
  })).sort((a, b) => a.y - b.y); // con đứng thấp hơn vẽ sau để đè lên con phía trên
  return `<svg class="lboard" viewBox="${-F} ${-F} ${W + 2 * F} ${W + 2 * F}" role="group" aria-label="Bàn cờ cá ngựa">${ground(v.players, avatarOf)}${go.length ? hints(v, moves(v, go)) : ''}${horses.map((x) => x.svg).join('')}</svg>`;
}
