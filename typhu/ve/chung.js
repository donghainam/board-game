// Đồ nghề vẽ dùng chung (chỉ dùng khi xuất ảnh, game không tải): bộ lọc vật liệu, mặt nước, núi, cây.
// Ánh sáng thống nhất: mặt trời ở trên-trái.

export const f = (n) => +n.toFixed(2);
export function rng(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const range = (n) => Array.from({ length: n }, (_, k) => k);
export const lin = (id, stops, dir = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${dir}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`;
export const H = 'x1="0" y1="0" x2="1" y2="0"';

// ---------- Bộ lọc vật liệu dùng chung ----------
export const FILTERS = `
<filter id="rock" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency=".05 .016" numOctaves="5" seed="4" result="n"/>
  <feDiffuseLighting in="n" surfaceScale="13" diffuseConstant="1.25" lighting-color="#fff6e4" result="l"><feDistantLight azimuth="215" elevation="50"/></feDiffuseLighting>
  <feBlend in="SourceGraphic" in2="l" mode="multiply" result="stone"/>
  <feTurbulence type="fractalNoise" baseFrequency=".028 .024" numOctaves="4" seed="11" result="g"/>
  <feColorMatrix in="g" values="0 0 0 0 .30  0 0 0 0 .46  0 0 0 0 .20  0 11 0 0 -5" result="vegA"/>
  <feTurbulence type="fractalNoise" baseFrequency=".16" numOctaves="3" seed="2" result="leaf"/>
  <feDiffuseLighting in="leaf" surfaceScale="6" diffuseConstant="1.3" lighting-color="#fbffdf" result="leafL"><feDistantLight azimuth="220" elevation="48"/></feDiffuseLighting>
  <feBlend in="vegA" in2="leafL" mode="multiply" result="veg0"/><feComposite in="veg0" in2="vegA" operator="in" result="veg"/>
  <feMerge result="m"><feMergeNode in="stone"/><feMergeNode in="veg"/></feMerge>
  <feComposite in="m" in2="SourceAlpha" operator="in"/>
</filter>
<filter id="foliage" x="-.05" y="-.05" width="1.1" height="1.1" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="4" seed="7" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feDiffuseLighting in="n" surfaceScale="11" diffuseConstant="1.35" lighting-color="#fffbe0" result="l"><feDistantLight azimuth="225" elevation="46"/></feDiffuseLighting>
  <feBlend in="d" in2="l" mode="multiply" result="b"/><feComposite in="b" in2="d" operator="in"/>
</filter>
<filter id="grain" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="4" seed="3" result="n"/>
  <feDiffuseLighting in="n" surfaceScale="2.6" diffuseConstant="1.3" lighting-color="#fff" result="l"><feDistantLight azimuth="225" elevation="52"/></feDiffuseLighting>
  <feBlend in="SourceGraphic" in2="l" mode="multiply" result="b"/><feComposite in="b" in2="SourceAlpha" operator="in"/>
</filter>
<filter id="wobble" x="-.1" y="-.1" width="1.2" height="1.2"><feTurbulence type="fractalNoise" baseFrequency=".012 .11" numOctaves="2" seed="5" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="16" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="1.1 .5"/></filter>
<filter id="cloud" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".008 .021" numOctaves="5" seed="8"/>
  <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2.6 1.4 0 0 -1.85"/></filter>
${[['a', '.03 .30', 1.3], ['b', '.016 .13', 2.8], ['c', '.010 .062', 5.5]].map(([k, bf, s]) => `<filter id="rip-${k}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="${bf}" numOctaves="3" seed="5" result="n"/>
  <feDiffuseLighting in="n" surfaceScale="${s}" diffuseConstant="1.2" lighting-color="#f4ffff" result="l"><feDistantLight azimuth="250" elevation="60"/></feDiffuseLighting>
  <feBlend in="SourceGraphic" in2="l" mode="multiply" result="w"/>
  <feSpecularLighting in="n" surfaceScale="${s}" specularConstant=".5" specularExponent="26" lighting-color="#fff6da" result="s"><feDistantLight azimuth="262" elevation="38"/></feSpecularLighting>
  <feBlend in="s" in2="w" mode="screen" result="b"/><feComposite in="b" in2="SourceAlpha" operator="in"/></filter>`).join('')}
${Object.entries({
  forest: ['.10 .085', 4, 7, 50, 1.3], grass: ['.42 .16', 3, 1.7, 56, 1.22], sandr: ['.012 .10', 3, 3.4, 52, 1.28], sandf: ['.5', 2, 1.1, 58, 1.18], thatch: ['.34 .018', 3, 2.3, 54, 1.25],
  fall: ['.13 .007', 3, 4.5, 58, 1.2], brickt: ['.12 .16', 4, 3.2, 52, 1.28], plaster: ['.05 .03', 4, 1.5, 58, 1.18], asphalt: ['.7', 3, 1.8, 56, 1.22], silk: ['.006 .02', 3, 9, 58, 1.2], woodt: ['.012 .16', 4, 3, 54, 1.24],
}).map(([id, [bf, oct, sc, el, k]]) => `<filter id="${id}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${bf}" numOctaves="${oct}" seed="6" result="n"/>
  <feDiffuseLighting in="n" surfaceScale="${sc}" diffuseConstant="${k}" lighting-color="#fffaf0" result="l"><feDistantLight azimuth="225" elevation="${el}"/></feDiffuseLighting>
  <feBlend in="SourceGraphic" in2="l" mode="multiply" result="b"/><feComposite in="b" in2="SourceAlpha" operator="in"/></filter>`).join('')}
<filter id="b1"><feGaussianBlur stdDeviation="1"/></filter><filter id="b2" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="2.4"/></filter><filter id="b6" x="-.5" y="-.5" width="2" height="2"><feGaussianBlur stdDeviation="7"/></filter>`;

// Mặt nước phối cảnh: gợn dày ở xa, thưa ở gần (3 dải hoà vào nhau).
export const water = (y, top, bot, id) => lin(`w-${id}`, [[0, top], [1, bot]], `gradientUnits="userSpaceOnUse" x1="0" y1="${y}" x2="0" y2="400"`)
  + lin(`wm1-${id}`, [[0, '#fff', 0], [.5, '#fff', 1]]) + `<mask id="mb-${id}"><rect y="${y + 30}" width="400" height="400" fill="url(#wm1-${id})"/></mask>`
  + `<mask id="mc-${id}"><rect y="${y + 90}" width="400" height="140" fill="url(#wm1-${id})"/></mask>`
  + `<rect y="${y}" width="400" height="${400 - y}" fill="url(#w-${id})" filter="url(#rip-a)"/>`
  + `<g mask="url(#mb-${id})"><rect y="${y + 30}" width="400" height="${370 - y}" fill="url(#w-${id})" filter="url(#rip-b)"/></g>`
  + `<g mask="url(#mc-${id})"><rect y="${y + 90}" width="400" height="${310 - y}" fill="url(#w-${id})" filter="url(#rip-c)"/></g>`;

// Tranh ô khung 400×300 (phần nhìn thấy trên dải tên ô), y0 = mép trên; ô góc khung vuông 400×400.
export const scene = (defs, body, y0 = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${y0} 400 300"><defs>${FILTERS}${defs}</defs>${body}</svg>`;
export const square = (defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs>${FILTERS}${defs}</defs>${body}</svg>`;

// Dáng núi đá vôi: vách dựng, đỉnh gồ ghề.
export function karstPath(cx, base, w, h, seed, lean = 0) {
  const r = rng(seed), a = range(4).map(() => r() * 6.28), pts = [];
  for (let k = 0; k <= 56; k++) {
    const t = k / 56, d = Math.abs(2 * t - 1), env = Math.pow(1 - Math.pow(d, 3.1), .62);
    const bump = .10 * Math.sin(t * 9 + a[0]) + .06 * Math.sin(t * 19 + a[1]) + .03 * Math.sin(t * 41 + a[2]);
    pts.push(`${f(cx - w / 2 + w * t + lean * env + (r() - .5) * 2)} ${f(base - h * Math.max(0, env * (.9 + bump)) + (r() - .5) * 2.4)}`);
  }
  return `M${pts.join('L')}Z`;
}

// Tán cây: nhiều cụm lá 3 sắc độ, sáng phía trên-trái.
export function bush(x, y, rad, seed, tones = ['#24502a', '#3b7a38', '#6fae4b', '#a8d46c'], n = 26, leaf = .2) {
  const r = rng(seed);
  return tones.map((t, k) => range(Math.round(n * (1 - k * .2))).map(() => { const a = r() * 6.283, d = Math.sqrt(r()) * rad * (1 - k * .1); return `<ellipse cx="${f(x - k * rad * .13 + Math.cos(a) * d)}" cy="${f(y - k * rad * .15 + Math.sin(a) * d * .85)}" rx="${f(rad * leaf)}" ry="${f(rad * leaf * .7)}" transform="rotate(${Math.round(r() * 90 - 45)} ${f(x)} ${f(y)})" fill="${t}"/>`; }).join('')).join('');
}

// ---------- Trời, núi xa, nền đất ----------
const SKY = { day: [[0, '#4a8fd0'], [.55, '#a3d0ec'], [1, '#e4f1f3']], dusk: [[0, '#5a6db0'], [.4, '#e39a7c'], [.75, '#ffcb8a'], [1, '#ffe8c0']], mist: [[0, '#86adc6'], [1, '#eef1ea']], gold: [[0, '#5e9bd0'], [.5, '#c9dfe6'], [1, '#ffe7bd']] };
export const sky = (kind = 'day', h = 200, clouds = .9) => `<defs>${lin('sky', SKY[kind])}${lin('skm', [[0, '#fff'], [1, '#fff', 0]])}<mask id="skmk"><rect width="400" height="${h}" fill="url(#skm)"/></mask></defs>`
  + `<rect width="400" height="320" fill="url(#sky)"/><g mask="url(#skmk)" opacity="${clouds}"><rect width="400" height="${h}" filter="url(#cloud)"/></g>`;
export const sun = (x, y, r = 14, glow = 100) => `<defs><radialGradient id="glow"><stop offset="0" stop-color="#fff9e6"/><stop offset=".25" stop-color="#ffeeb8" stop-opacity=".75"/><stop offset="1" stop-color="#ffe3a4" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${glow}" fill="url(#glow)"/><circle cx="${x}" cy="${y}" r="${r}" fill="#fffbe8"/>`;
export function ridge(y, amp, seed, rough = 1, fr = 1) {
  const r = rng(seed), p = range(4).map(() => r() * 6.283);
  return `M-4 420L${range(101).map((k) => { const x = -4 + k * 4.08, t = k / 100 * 6.283 * fr; return `${f(x)} ${f(y - amp * (Math.sin(t + p[0]) * .5 + Math.sin(t * 2.3 + p[1]) * .3 + Math.sin(t * 5.1 + p[2]) * .13 * rough + Math.sin(t * 11 + p[3]) * .06 * rough) + (r() - .5) * rough * 1.4)}`; }).join('L')}L404 420Z`;
}
export const land = (d, fill, flt = '', extra = '') => `<path d="${d}" fill="${fill}" ${flt ? `filter="url(#${flt})"` : ''} ${extra}/>`;
export const mist = (y, h, o = .7, c = '#f4f1e8') => `<defs>${lin(`ms${y}`, [[0, c, 0], [.6, c, o], [1, c, 0]])}</defs><rect y="${y}" width="400" height="${h}" fill="url(#ms${y})"/>`;
// Vách núi có khối: đá + mặt khuất nắng.
export const peak = (x, base, w, h, seed, lean = 0, fill = '#bcb6a2', shade = .5) => { const d = karstPath(x, base, w, h, seed, lean); return `<defs>${lin(`pk${seed}`, [[0, '#fff3d6', .2], [.42, '#000', 0], [1, '#0b2230', shade]], H)}</defs><path d="${d}" fill="${fill}" filter="url(#rock)"/><path d="${d}" fill="url(#pk${seed})"/>`; };
export const box = (x, y, w, h, fill, extra = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}" ${extra}/>`;
export const shadow = (x, y, rx, ry, o = .4) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#0b0a06" fill-opacity="${o}" filter="url(#b2)"/>`;
// Trụ tròn: màu + lớp sáng tối.
export const pillar = (x, y, w, h, c) => `<defs>${lin('pil', [[0, '#fff', .35], [.3, '#fff', .08], [1, '#120804', .6]], H)}</defs>${box(x, y, w, h, c)}${box(x, y, w, h, 'url(#pil)')}`;
export const star5 = (x, y, r, c) => `<polygon points="${range(10).map((k) => { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * .39 : r; return `${f(x + Math.cos(a) * q)},${f(y + Math.sin(a) * q)}`; }).join(' ')}" fill="${c}"/>`;
export const flag = (x, y, w, h, pole = 0) => { const d = `M${x} ${y}C${x + w * .3} ${y - h * .22} ${x + w * .55} ${y + h * .2} ${x + w} ${y - h * .04}L${x + w} ${y + h * .96}C${x + w * .55} ${y + h * 1.2} ${x + w * .3} ${y + h * .78} ${x} ${y + h}Z`;
  return (pole ? box(x - 2.4, y - 5, 3, pole, '#d9d6cc') + box(x - .6, y - 5, 1.2, pole, '#6b675c') : '') + `<defs>${lin('fl', [[0, '#000', .05], [.22, '#fff', .2], [.5, '#000', .22], [.75, '#fff', .14], [1, '#000', .16]], H)}</defs><path d="${d}" fill="#d8201a"/>${star5(x + w * .47, y + h * .53, h * .3, '#ffdf1f')}<path d="${d}" fill="url(#fl)"/>`; };

// ---------- Mái ngói cong: cột viên ngói chạy từ nóc xuống diềm ----------
let roofN = 0;
export function roof({ x, y0, h0, y1, h1, cols = 30, rows = 9, tones = ['#8f4a2c', '#a4573a', '#7b3d25', '#b4674a', '#6d3a28'], lift = 14, ex = 1.35, cap = '#d3a385', seed = 1 }) {
  const r = rng(seed), id = `rf${roofN++}`;
  const at = (s, t) => { const c = 2 * s - 1; return [x + c * (h0 + (h1 - h0) * Math.pow(t, ex)), y0 + (y1 - y0) * Math.pow(t, .85) - lift * Math.pow(Math.abs(c), 3.4) * t * t]; };
  const p = (s, t, d = 0) => { const [a, b] = at(s, t); return `${f(a)} ${f(b + d)}`; };
  const edge = (d) => range(33).map((k) => p(k / 32, 1, d)).join('L');
  let s = '';
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) s += `<path d="M${p(i / cols, j / rows)}L${p((i + 1) / cols, j / rows)}L${p((i + 1) / cols, Math.min(1, (j + 1.2) / rows))}L${p(i / cols, Math.min(1, (j + 1.2) / rows))}Z" fill="${tones[Math.floor(r() * tones.length)]}"/>`;
  for (let i = 0; i <= cols; i++) s += `<path d="M${range(9).map((k) => p(i / cols, k / 8)).join('L')}" stroke="#1d0b05" stroke-opacity=".5" stroke-width="${f(h1 / cols * .5)}" fill="none"/>`;
  for (let j = 1; j < rows; j++) s += `<path d="M${range(25).map((k) => p(k / 24, j / rows)).join('L')}" stroke="#1d0b05" stroke-opacity=".3" stroke-width=".9" fill="none"/>`;
  const out = `M${p(0, 0)}L${p(1, 0)}L${range(13).map((k) => p(1, k / 12)).join('L')}L${range(33).map((k) => p(1 - k / 32, 1)).join('L')}L${range(13).map((k) => p(0, 1 - k / 12)).join('L')}Z`;
  const w = Math.max(2, h1 / 34);
  return `<defs>${lin(id, [[0, '#fff0d2', .32], [.45, '#fff0d2', 0], [1, '#1c0a05', .5]], 'x1=".1" y1="0" x2=".9" y2="1"')}</defs><path d="M${edge(w * 1.6)}" stroke="#1d0b05" stroke-width="${f(w * 1.8)}" fill="none"/>${s}<path d="${out}" fill="url(#${id})"/>`
    + `<path d="M${edge(0)}" stroke="${cap}" stroke-width="${f(w)}" fill="none"/>` + [0, 1].map((q) => `<path d="M${range(13).map((k) => p(q, k / 12)).join('L')}" stroke="#5b3a2a" stroke-width="${f(w * 1.7)}" fill="none" stroke-linecap="round"/><path d="M${range(13).map((k) => p(q, k / 12)).join('L')}" stroke="${cap}" stroke-width="${f(w * .7)}" fill="none" stroke-linecap="round"/>`).join('')
    + box(x - h0 - w, y0 - w * 1.6, h0 * 2 + w * 2, w * 2.2, '#5b3a2a', 'rx="2"') + box(x - h0 - w, y0 - w * 1.6, h0 * 2 + w * 2, w * .9, cap, 'rx="1"');
}

// Tường xếp khối: mỗi khối một sắc, cạnh trên sáng, cạnh dưới tối.
export function blocks(x, y, w, h, rows, avg, tones, seed, flt = 'brickt') {
  const r = rng(seed), rh = h / rows; let s = '';
  for (let j = 0; j < rows; j++) for (let q = x - r() * avg * .6; q < x + w;) { const bw = avg * (.65 + r() * .7), a = Math.max(x, q), b = Math.min(x + w, q + bw); if (b > a) s += box(a, y + j * rh, b - a, rh, tones[Math.floor(r() * tones.length)]) + box(a, y + j * rh, b - a, rh * .1, '#fff', 'fill-opacity=".3"') + box(a, y + (j + .9) * rh, b - a, rh * .1, '#000', 'fill-opacity=".45"') + box(b - Math.min(1.2, rh * .09), y + j * rh, Math.min(1.2, rh * .09), rh, '#000', 'fill-opacity=".45"'); q += bw; }
  return `<g filter="url(#${flt})">${s}</g>`;
}

// ---------- Cây ----------
export const trunk = (x0, y0, x1, y1, w, bend = 0, c = '#6b4a2c', hi = '#b08a5a') => `<path d="M${x0} ${y0}Q${(x0 + x1) / 2 + bend} ${(y0 + y1) / 2} ${x1} ${y1}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/><path d="M${x0 - w * .2} ${y0}Q${(x0 + x1) / 2 + bend - w * .2} ${(y0 + y1) / 2} ${x1 - w * .2} ${y1}" stroke="${hi}" stroke-width="${f(w * .3)}" fill="none" stroke-dasharray="${f(w * .7)} 1.4"/>`;
export const tree = (x, y, rad, seed, tones) => trunk(x, y + rad * 1.35, x, y, rad * .16) + bush(x, y, rad, seed, tones, 260, .09);
function frond(x, y, ang, len, droop, tone) {
  const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len * .7 + droop, mx = x + Math.cos(ang) * len * .55, my = y + Math.sin(ang) * len * .9 - len * .16;
  const at = (t) => [(1 - t) ** 2 * x + 2 * t * (1 - t) * mx + t * t * ex, (1 - t) ** 2 * y + 2 * t * (1 - t) * my + t * t * ey];
  let d = '';
  for (let k = 2; k <= 26; k++) { const t = k / 26, [a, b] = at(t), L = len * .34 * Math.sin(Math.PI * Math.min(1, t * .86 + .12)); d += `M${f(a)} ${f(b)}l${f(Math.cos(ang) * L * .45 + L * .1)} ${f(L * .8)}M${f(a)} ${f(b)}l${f(Math.cos(ang) * L * .55 - L * .16)} ${f(L * .52)}`; }
  return `<path d="${d}" stroke="${tone}" stroke-width="${f(len * .034)}" stroke-linecap="round"/><path d="M${x} ${y}Q${f(mx)} ${f(my)} ${f(ex)} ${f(ey)}" stroke="#d6dc8c" stroke-width="${f(len * .022)}" fill="none"/>`;
}
export function coco(x, y, tx, ty, s = 1, seed = 1) {
  const r = rng(seed), T = ['#1f5a2c', '#2f7a38', '#4f9c42', '#86bf4e'];
  const fr = range(13).map((k) => { const a = -Math.PI * 1.12 + k / 12 * Math.PI * 1.24; return [a, (46 + r() * 12) * s, (16 + Math.abs(Math.cos(a)) * 22) * s]; }).sort((a, b) => Math.sin(a[0]) - Math.sin(b[0]));
  return trunk(x, y, tx, ty, 7 * s, (tx - x) * -.28, '#6d5337', '#cdb58c') + fr.map(([a, l, d], k) => frond(tx, ty, a, l, d, T[Math.min(3, Math.floor(k / 3.3))])).join('') + [[-4, 4], [4, 5], [0, 7]].map(([a, b]) => `<circle cx="${tx + a * s}" cy="${ty + b * s}" r="${4 * s}" fill="#7a9a3c"/><circle cx="${tx + a * s - 1.2 * s}" cy="${ty + b * s - 1.4 * s}" r="${1.3 * s}" fill="#d5e08c"/>`).join('');
}
// Thốt nốt: thân thẳng, tán tròn lá quạt.
export function sugarPalm(x, y, h, s = 1, seed = 1, tones = ['#17301c', '#28502a', '#45773a', '#7da24e']) {
  const r = rng(seed), ty = y - h, fan = (a, d, L, t) => { const cx = x + Math.cos(a) * d, cy = ty + Math.sin(a) * d; return `<circle cx="${f(cx + s)}" cy="${f(cy + 1.6 * s)}" r="${f(L * .72)}" fill="#0c1a10" fill-opacity=".4"/>` + range(15).map((k) => { const b = a + (k - 7) * .2, q = L * (k % 2 ? 1 : .84); return `<path d="M${f(cx)} ${f(cy)}L${f(cx + Math.cos(b) * q)} ${f(cy + Math.sin(b) * q)}" stroke="${k % 2 ? t : tones[Math.max(0, tones.indexOf(t) - 1)]}" stroke-width="${f((k % 2 ? 1.7 : 2.6) * s)}"/>`; }).join('') + `<path d="M${x} ${ty}L${f(cx)} ${f(cy)}" stroke="#8a8a4a" stroke-width="${1.2 * s}"/>`; };
  return trunk(x, y, x, ty, 8 * s, 2, '#3a2d22', '#8e7a5e') + range(17).map((k) => { const t = k < 9 ? 1 + (k % 2) : 2 + (k % 2), a = k < 9 ? k / 9 * 6.283 + .3 : -2.6 + (k - 9) * .72; return fan(a, (k < 9 ? 17 : 9) * s, (13 + r() * 4) * s, tones[t]); }).join('') + range(5).map((k) => `<circle cx="${f(x + (k - 2) * 4 * s)}" cy="${f(ty + (9 + (k % 2) * 3) * s)}" r="${3 * s}" fill="#2c1a14"/>`).join('');
}
export function pine(x, y, h, seed, tones = ['#17382a', '#275a3a', '#3f7d49', '#79a95c']) {
  const r = rng(seed), n = 15; let s = trunk(x, y, x, y - h * .96, h * .035, 0, '#4a3222', '#9a7350');
  for (let j = 0; j < n; j++) { const t = (j + 1) / n, by = y - h + h * .84 * t, w = h * .27 * Math.pow(t, .85) * (.86 + r() * .28); for (let k = 0; k < 30; k++) { const c = (r() * 2 - 1), a = Math.abs(c), tone = tones[Math.min(3, Math.max(0, Math.floor(1.5 - c * 1.4 + (r() - .4) * 1.8)))]; s += `<path d="M${f(x + c * w)} ${f(by - (1 - a) * h * .035 + a * h * .03 + (r() - .5) * h * .02)}l${f(c * h * .026)} ${f(h * .034)}" stroke="${tone}" stroke-width="${f(h * .014)}" stroke-linecap="round"/>`; } }
  return s;
}
// Phi lao: thân mảnh, lá kim rủ.
export function casuarina(x, y, h, seed, s = 1) {
  const r = rng(seed); let g = trunk(x, y, x + 5 * s, y - h, 5 * s, 4, '#4d3a2a', '#9b8364');
  for (let k = 0; k < 420; k++) { const t = Math.pow(r(), .8), by = y - h * (1.05 - t * .72), w = h * .23 * Math.sin(Math.PI * (.16 + t * .7)), c = r() * 2 - 1, L = (6 + r() * 11) * s; g += `<path d="M${f(x + 4 * s + c * w)} ${f(by)}q${f(c * 5 * s)} ${f(L * .4)} ${f(c * 6 * s)} ${f(L)}" stroke="${['#2b4f36', '#3f6d45', '#6a9458', '#9dba74'][Math.min(3, Math.max(0, Math.floor(1.6 - c * 1.2 + (r() - .5) * 2)))]}" stroke-width="${f(1.1 * s)}" fill="none"/>`; }
  return g;
}
export const flower = (x, y, r, rot, [a, b, c]) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${Math.round(rot)})">${range(5).map((k) => `<path d="M0 0C${f(-r * .62)} ${f(-r * .3)} ${f(-r * .55)} ${f(-r)} 0 ${f(-r)}C${f(r * .55)} ${f(-r)} ${f(r * .62)} ${f(-r * .3)} 0 0Z" fill="${k % 2 ? a : b}" transform="rotate(${k * 72})"/>`).join('')}<circle r="${f(r * .2)}" fill="${c}"/>${range(6).map((k) => `<circle cx="${f(Math.cos(k * 1.05) * r * .38)}" cy="${f(Math.sin(k * 1.05) * r * .38)}" r="${f(r * .06)}" fill="${c}"/>`).join('')}</g>`;
// Cành nở hoa: phân nhánh ngẫu nhiên, hoa bám dọc nhánh.
export function blossomBranch(x, y, ang, len, w, seed, cols, size = 7, dens = 1) {
  const r = rng(seed), wood = [], bloom = [];
  (function go(x0, y0, a, L, wd, d) {
    const x1 = x0 + Math.cos(a) * L, y1 = y0 + Math.sin(a) * L, mx = (x0 + x1) / 2 + (r() - .5) * L * .25, my = (y0 + y1) / 2 + (r() - .5) * L * .25;
    wood.push(`<path d="M${f(x0)} ${f(y0)}Q${f(mx)} ${f(my)} ${f(x1)} ${f(y1)}" stroke="#3a2419" stroke-width="${f(wd)}" fill="none" stroke-linecap="round"/><path d="M${f(x0)} ${f(y0 - wd * .25)}Q${f(mx)} ${f(my - wd * .25)} ${f(x1)} ${f(y1 - wd * .25)}" stroke="#8c6a50" stroke-width="${f(wd * .28)}" fill="none"/>`);
    if (d < 4) { const n = d < 2 ? 3 : 2; for (let k = 0; k < n; k++) { const t = .45 + .55 * (k + 1) / n; go(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, a + (r() - .5) * 1.5, L * (.52 + r() * .2), wd * .6, d + 1); } }
    if (d > 0) for (let k = 0; k < (d + 1) * dens; k++) { const t = r(); bloom.push([x0 + (x1 - x0) * t + (r() - .5) * 8, y0 + (y1 - y0) * t + (r() - .5) * 8, size * (.65 + r() * .5), r() * 72]); }
  })(x, y, ang, len, w, 0);
  return wood.join('') + bloom.map(([a, b, q, t], k) => (k % 7 === 6 ? `<ellipse cx="${f(a)}" cy="${f(b)}" rx="${f(q * .3)}" ry="${f(q * .7)}" fill="#8cb75a" transform="rotate(${Math.round(t * 4)} ${f(a)} ${f(b)})"/>` : flower(a, b, q, t, cols))).join('');
}

// ---------- Người, thuyền, đèn ----------
export const person = (x, y, s, shirt = '#5b3a78', face = 1) => `<g transform="translate(${x} ${y}) scale(${s * face} ${s})"><path d="M-7 0C-9-12-7-20 0-21C7-20 9-12 7 0Z" fill="${shirt}"/><path d="M1-20C7-18 9-10 7 0H2Z" fill="#000" fill-opacity=".28"/><path d="M5-16Q13-10 14-3" stroke="${shirt}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="1" cy="-24" r="4.4" fill="#d9a077"/><path d="M-13-24.5Q0-29 0-37Q1-29 14-24.5Q0-20.5-13-24.5Z" fill="#ead9a4"/><path d="M0-37Q1-29 14-24.5Q6-22 1-22.4Z" fill="#a88b4e" fill-opacity=".7"/></g>`;
// Người đứng: thêm chân quần (hoặc tà áo dài) dưới thân.
export const stander = (x, y, s, shirt, face = 1, legs = '#26211f') => `<g transform="translate(${x} ${y}) scale(${s * face} ${s})"><ellipse cx="3" cy="0" rx="13" ry="2.6" fill="#0b0a06" fill-opacity=".4"/><path d="M-6-20L-5-1H-1L0-14L2-1H6L6-20Z" fill="${legs}"/></g>` + person(x, f(y - 15 * s), s, shirt, face);
export const sampan = (x, y, s, c = '#7a4a26', eye = false) => `<defs>${lin('smp', [[0, '#fff', .2], [.4, '#000', 0], [1, '#000', .55]])}</defs><g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="13" rx="52" ry="4" fill="#04191a" fill-opacity=".5"/><path d="M-60-6C-44 4 44 4 60-6C52 10 36 14 0 14S-52 10-60-6Z" fill="${c}"/><path d="M-60-6C-44 4 44 4 60-6C52 10 36 14 0 14S-52 10-60-6Z" fill="url(#smp)"/><path d="M-60-6C-44 4 44 4 60-6" stroke="#e2b27c" stroke-width="1.8" fill="none"/><path d="M-53 2C-38 9 38 9 53 2" stroke="#000" stroke-opacity=".35" stroke-width="1" fill="none"/>${eye ? [-46, 46].map((q) => `<ellipse cx="${q}" cy="2.4" rx="5" ry="3" fill="#fff"/><circle cx="${q}" cy="2.4" r="2" fill="#141414"/>`).join('') : ''}</g>`;
export const lantern = (x, y, w, h, [a, b], rope = 30) => { const id = `ln${a.slice(1)}`; return `<defs><radialGradient id="${id}" cx=".45" cy=".5" r=".62"><stop offset="0" stop-color="#fff3c4"/><stop offset=".35" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient><radialGradient id="${id}g"><stop offset="0" stop-color="${a}" stop-opacity=".55"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient></defs>`
  + `<ellipse cx="${x}" cy="${y}" rx="${w * 1.9}" ry="${h * 1.7}" fill="url(#${id}g)"/><path d="M${x} ${y - h - rope}V${y - h}" stroke="#2a1a10" stroke-width="1.4"/><ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="url(#${id})"/>`
  + [.92, .66, .34, 0].map((q) => `<ellipse cx="${x}" cy="${y}" rx="${f(w * q)}" ry="${h}" fill="none" stroke="${b}" stroke-opacity=".75" stroke-width="1.1"/>`).join('') + box(x - w * .42, y - h - 2, w * .84, 5, '#6b3d1c', 'rx="1.5"') + box(x - w * .42, y + h - 3, w * .84, 5, '#6b3d1c', 'rx="1.5"') + range(5).map((k) => `<path d="M${f(x + (k - 2) * w * .1)} ${y + h + 2}v${f(h * .75)}" stroke="${b}" stroke-width="1.6"/>`).join('') + `<circle cx="${x}" cy="${y + h + 4}" r="2.6" fill="#ffd34d"/>`; };
export const reflect = (id, base, k = .7, o = .45) => `<g opacity="${o}" filter="url(#wobble)"><use href="#${id}" transform="matrix(1 0 0 ${-k} 0 ${f(base * (1 + k))})"/></g>`;
