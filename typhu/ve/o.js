// 30 tranh ô Cờ Tỷ Phú, vẽ bằng code. Khung 400×300; hình chính nằm giữa và to để thu nhỏ vẫn nhận ra.
import { f, rng, range, lin, H, water, scene, square, karstPath, bush, sky, sun, ridge, land, mist, peak, box, shadow, pillar, star5, flag, roof, blocks, trunk, tree, coco, sugarPalm, pine, casuarina, flower, blossomBranch, person, stander, sampan, lantern, reflect } from './chung.js';

// ---------- Sen (Hà Nội, Nghệ An) ----------
const LOTUS = lin('petal', [[0, '#e8558f'], [.5, '#f7a3c4'], [1, '#fff0f5']]) + lin('pad', [[0, '#fff', .3], [1, '#032', .3]], 'x1="0" y1="0" x2="1" y2="1"');
const pad = (x, y, w, t) => `<g transform="translate(${x} ${y})"><ellipse cx="2" cy="3" rx="${w}" ry="${w * .36}" fill="#04211c" fill-opacity=".5"/><ellipse rx="${w}" ry="${w * .36}" fill="${t}"/><ellipse rx="${w}" ry="${w * .36}" fill="url(#pad)"/>`
  + range(9).map((k) => { const a = k / 9 * 6.283; return `<path d="M0 0L${f(Math.cos(a) * w * .9)} ${f(Math.sin(a) * w * .32)}" stroke="#cfe8a0" stroke-opacity=".45" stroke-width=".8"/>`; }).join('') + `</g>`;
const lotus = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0V26" stroke="#4e7a35" stroke-width="2.4"/>`
  + [-62, 62, -40, 40, -20, 20, 0].map((a, k) => `<path d="M0 2C-9-6-7-22 0-28C7-22 9-6 0 2Z" fill="url(#petal)" stroke="#c2487e" stroke-opacity=".5" stroke-width=".6" transform="rotate(${a}) scale(${1 - k * .02})"/>`).join('') + `<path d="M0 2C-7-3-6-14 0-19C6-14 7-3 0 2Z" fill="#ffd9e8"/></g>`;

// Thuyền buồm nâu: 3 cánh buồm có nẹp, thân gỗ 2 tầng.
const sail = (x, y, w, h, sk) => { const p = `M${x} ${y}C${x + w * .5} ${y - 4} ${x + w * .9} ${y + h * .12} ${x + w} ${y + h * .3}C${x + w * 1.08} ${y + h * .6} ${x + w * .98} ${y + h * .86} ${x + w * .84} ${y + h}L${x - sk} ${y + h * .93}C${x - sk * .4} ${y + h * .6} ${x} ${y + h * .3} ${x} ${y}Z`;
  return `<path d="${p}" fill="url(#sail)"/>` + range(6).map((k) => { const t = (k + 1) / 7; return `<path d="M${f(x - sk * t)} ${f(y + h * t * .93)}Q${f(x + w * .55)} ${f(y + h * t * .93 + 4 - t * 3)} ${f(x + w * (t < .3 ? .62 + t : 1.02 - (t - .3) * .1))} ${f(y + h * (t * .9 + .1))}" stroke="#5b2110" stroke-width="1.5" fill="none"/><path d="M${f(x - sk * t)} ${f(y + h * t * .93 + 1.6)}Q${f(x + w * .55)} ${f(y + h * t * .93 + 5.6 - t * 3)} ${f(x + w * .98)} ${f(y + h * (t * .9 + .1) + 1.6)}" stroke="#ffc08a" stroke-opacity=".4" stroke-width="1" fill="none"/>`; }).join('')
    + `<path d="${p}" fill="url(#sailsh)"/>`; };
export const junk = () => `<g id="junk"><path d="M170 352V214M214 352V196M254 352V226" stroke="#3a2414" stroke-width="3.4"/>`
  + sail(172, 222, 34, 104, 12) + sail(216, 204, 48, 124, 14) + sail(256, 234, 30, 92, 6)
  + `<path d="M138 336C160 342 250 344 292 326L282 356C250 368 176 368 152 358Z" fill="url(#hull)"/>`
  + `<path d="M142 343C170 350 250 351 288 334M147 350C176 357 248 358 285 342" stroke="#2c1508" stroke-width="1" fill="none" stroke-opacity=".7"/>`
  + `<path d="M138 336C160 342 250 344 292 326" stroke="#e0a466" stroke-width="2.4" fill="none"/>`
  + `<path d="M176 340V326H250V338" fill="#7d4a24"/><path d="M172 326H254L250 320H177Z" fill="#c78b52"/>`
  + range(7).map((k) => `<rect x="${181 + k * 10}" y="329" width="6.4" height="7" fill="#ffe2a0"/><rect x="${181 + k * 10}" y="329" width="6.4" height="2" fill="#5a3216"/>`).join('')
  + `<path d="M214 196l13 4-13 5Z" fill="#da251d"/></g>`;
export const JUNK = lin('sail', [[0, '#8d3b1c'], [.5, '#cf6a33'], [1, '#a34a22']], H) + lin('sailsh', [[0, '#fff', .16], [.6, '#000', 0], [1, '#2a0d04', .4]]) + lin('hull', [[0, '#8a5227'], [1, '#2f170a']]);

// ---------- Quảng Ninh: vịnh Hạ Long ----------
function quangNinh() {
  const hz = 222;
  const near = [[62, 246, 128, 176, 21, 8], [352, 256, 150, 206, 5, -10]];
  const mid = [[178, 232, 84, 96, 9, 4], [258, 230, 62, 70, 14, 0]];
  const isle = ([x, b, w, h, s, l], id, fill) => `<g id="${id}"><path d="${karstPath(x, b, w, h, s, l)}" fill="${fill}" filter="url(#rock)"/>`
    + `<path d="${karstPath(x, b, w, h, s, l)}" fill="url(#side)"/></g>`
    + `<ellipse cx="${x}" cy="${b}" rx="${w * .5}" ry="4" fill="#0a2f33" fill-opacity=".55" filter="url(#b1)"/>`;
  const refl = (b, id, o) => `<g opacity="${o}" filter="url(#wobble)"><use href="#${id}" transform="matrix(1 0 0 -.62 0 ${b * 1.62})"/></g>`;
  return scene(
    lin('sky', [[0, '#4f8fc9'], [.45, '#a9d0ea'], [.8, '#f3e7d3'], [1, '#ffe3bd']])
    + `<radialGradient id="glow"><stop offset="0" stop-color="#fff7de"/><stop offset=".25" stop-color="#ffeebd" stop-opacity=".75"/><stop offset="1" stop-color="#ffe9b8" stop-opacity="0"/></radialGradient>`
    + lin('side', [[0, '#fff3d6', .22], [.42, '#000', 0], [1, '#0b2230', .55]], H) + lin('cm', [[0, '#fff'], [.75, '#fff', .55], [1, '#fff', 0]])
    + JUNK
    + lin('mist', [[0, '#f7ead6', 0], [.6, '#f3ecdf', .75], [1, '#f3ecdf', 0]]) + `<mask id="cmk"><rect width="400" height="190" fill="url(#cm)"/></mask>`,
    `<rect width="400" height="240" fill="url(#sky)"/><circle cx="122" cy="128" r="110" fill="url(#glow)"/><circle cx="122" cy="128" r="13" fill="#fffbea"/>`
    + `<g mask="url(#cmk)"><rect width="400" height="190" filter="url(#cloud)"/></g>`
    + [[30, 90, 60, 31], [96, 70, 46, 32], [150, 110, 82, 33], [214, 80, 58, 34], [280, 120, 92, 35], [366, 100, 66, 36]].map(([x, w, h, s]) => `<path d="${karstPath(x, hz + 3, w, h, s)}" fill="#a3b9c6"/>`).join('')
    + [[118, 74, 66, 41], [232, 66, 50, 42], [306, 80, 84, 43]].map(([x, w, h, s]) => `<path d="${karstPath(x, hz + 4, w, h, s)}" fill="#7d9aa3"/>`).join('')
    + `<rect y="${hz - 46}" width="400" height="60" fill="url(#mist)"/>`
    + water(hz, '#8fc4bd', '#0c5660', 'qn')
    + `<path d="M104 ${hz}H142L190 400H60Z" fill="#fff2c4" fill-opacity=".16" filter="url(#b6)"/>`
    + refl(232, 'i2', .4) + refl(230, 'i3', .4) + refl(246, 'i0', .5) + refl(256, 'i1', .55)
    + isle(mid[0], 'i2', '#a9b0a4') + isle(mid[1], 'i3', '#a9b3aa') + isle(near[0], 'i0', '#c4bda9') + isle(near[1], 'i1', '#bdb7a4')
    + `<g opacity=".5" filter="url(#wobble)"><use href="#junk" transform="matrix(1 0 0 -.42 0 510)"/></g>` + junk()
    + `<path d="M134 362Q215 376 298 356" stroke="#e8fbf6" stroke-opacity=".75" stroke-width="2.4" fill="none" filter="url(#b1)"/>`
    + `<path d="M176 122q6-6 11 0q5-6 11 0M206 106q4-4 8 0q4-4 8 0M222 128q4-4 7 0q3-4 7 0" stroke="#33454f" stroke-width="1.8" fill="none"/>`, 82);
}

// ---------- Hà Nội: Chùa Một Cột ----------
function haNoi() {
  const r = rng(77), wl = 292; // mực nước
  // Mái cong lợp ngói mũi hài: điểm (s: 0 trái → 1 phải, t: 0 nóc → 1 diềm)
  const roof = (s, t) => { const c = 2 * s - 1, half = 44 + 88 * Math.pow(t, 1.45); return [200 + c * half, 72 + 82 * Math.pow(t, .8) - 24 * Math.pow(Math.abs(c), 3.2) * t * t]; };
  const pt = (s, t) => roof(s, t).map(f).join(' ');
  const outline = `M${range(21).map((k) => pt(k / 20, 0)).join('L')}L${range(21).map((k) => pt(1, k / 20)).join('L')}L${range(41).map((k) => pt(1 - k / 40, 1)).join('L')}L${range(21).map((k) => pt(0, 1 - k / 20)).join('L')}Z`;
  const cols = 34, rows = 15;
  let tiles = '';
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const s0 = i / cols, s1 = (i + 1) / cols, t0 = j / rows, t1 = Math.min(1, (j + 1.25) / rows), sm = (s0 + s1) / 2, k = r();
    const tone = ['#8f4a2c', '#a4573a', '#7b3d25', '#b4674a', '#6d3a28', '#96543c'][Math.floor(k * 6)];
    tiles += `<path d="M${pt(s0, t0)}L${pt(s1, t0)}L${pt(s1, t1 - .02)}Q${pt(sm, t1 + .02)} ${pt(s0, t1 - .02)}Z" fill="${tone}" stroke="#2b120a" stroke-opacity=".6" stroke-width=".8"/>`;
  }
  // Rồng chầu mặt trăng trên nóc
  const dragon = `<path d="M196 66C186 74 180 60 172 66S160 72 154 62S146 50 138 54" stroke="#6b7a62" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M196 64C186 72 180 58 172 64S160 70 154 60S146 48 138 52" stroke="#c9cfae" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M186 62l-2-8 5 5M170 60l-3-7 6 5M156 58l-5-6 7 3" stroke="#8d9a78" stroke-width="2" fill="none"/>`;
  const X0 = 128, X1 = 272, fy = 206; // thân chùa
  const post = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#wood)"/>`;
  const doors = range(6).map((k) => { const x = 146 + k * 18; return `<rect x="${x}" y="152" width="17" height="46" fill="#6e2c17"/><rect x="${x + 2}" y="155" width="13" height="19" fill="#2a100a"/>`
    + range(4).map((q) => `<path d="M${x + 2 + q * 4.3} 155v19" stroke="#a5542f" stroke-width="1.3"/>`).join('') + `<path d="M${x + 2} 161h13M${x + 2} 168h13" stroke="#a5542f" stroke-width="1"/><rect x="${x + 2.5}" y="178" width="12" height="16" fill="#84391f" stroke="#3a150a" stroke-width=".8"/>`; }).join('');
  const rail = `<rect x="${X0 - 16}" y="184" width="${X1 - X0 + 32}" height="4" fill="#b8693a"/><rect x="${X0 - 16}" y="200" width="${X1 - X0 + 32}" height="3" fill="#7a3c1e"/>`
    + range(30).map((k) => `<rect x="${X0 - 14 + k * 5.9}" y="188" width="2.2" height="12" fill="${k % 2 ? '#a85c32' : '#8d4826'}"/>`).join('');
  // 8 cánh tay đòn gỗ xoè từ cột đá đỡ sàn
  const struts = [-66, -40, 40, 66].map((d) => `<path d="M${200 + Math.sign(d) * 20} 262Q${200 + d * .82} 250 ${200 + d} 212" stroke="#3d1c0e" stroke-width="11" fill="none"/><path d="M${200 + Math.sign(d) * 20 - 2} 260Q${200 + d * .82 - 2} 248 ${200 + d - 2} 212" stroke="#a1603a" stroke-width="4" fill="none"/>`).join('');
  const pagoda = `<g id="pagoda" transform="translate(24 36) scale(.88)">`
    + `<rect x="178" y="206" width="44" height="100" fill="url(#stone)" filter="url(#grain)"/><rect x="178" y="206" width="44" height="100" fill="url(#cyl)"/><path d="M178 250h44M178 278h44" stroke="#4b463b" stroke-opacity=".4"/>` + struts
    + `<rect x="${X0 + 6}" y="146" width="${X1 - X0 - 12}" height="58" fill="#54210f"/>` + doors
    + [X0 + 4, 142, 252, X1 - 12].map((x) => post(x, 140, 8, 64)).join('') + `<rect x="${X0}" y="146" width="${X1 - X0}" height="20" fill="url(#eave)"/>`
    + `<rect x="174" y="160" width="52" height="14" rx="1" fill="#8c1c13" stroke="#e9b949" stroke-width="1.6"/>${[186, 200, 214].map((x) => `<path d="M${x} 171q-5-1-5-5q3 0 5 3q2-3 5-3q0 4-5 5ZM${x} 170q-2.6-4 0-8q2.6 4 0 8Z" fill="#ffd96b"/>`).join('')}`
    + rail + `<rect x="${X0 - 20}" y="${fy - 4}" width="${X1 - X0 + 40}" height="9" fill="url(#beam)"/><rect x="${X0 - 14}" y="${fy + 5}" width="${X1 - X0 + 28}" height="4" fill="#2a1209"/>`
    + `<g filter="url(#grain)">${tiles}</g><path d="${outline}" fill="url(#roofsh)"/>`
    + `<path d="M${range(41).map((k) => pt(k / 40, 1)).join('L')}" stroke="#d9966b" stroke-width="3.4" fill="none"/><path d="M${range(41).map((k) => { const [x, y] = roof(k / 40, 1); return `${f(x)} ${f(y + 3.6)}`; }).join('L')}" stroke="#2c130a" stroke-width="3" fill="none"/>`
    + [0, 1].map((s) => `<path d="M${range(21).map((k) => pt(s, k / 20)).join('L')}" stroke="#7b4a36" stroke-width="7" fill="none"/><path d="M${range(21).map((k) => pt(s, k / 20)).join('L')}" stroke="#d3a385" stroke-width="2" fill="none"/>`).join('')
    + `<path d="M68 128q-10-6-7-18q4 10 14 10ZM332 128q10-6 7-18q-4 10-14 10Z" fill="#a9b18f"/>`
    + `<rect x="152" y="66" width="96" height="9" rx="3" fill="#8a5842"/><rect x="152" y="66" width="96" height="3" rx="1.5" fill="#d8ab8d"/>` + dragon + `<g transform="matrix(-1 0 0 1 400 0)">${dragon}</g>`
    + `<circle cx="200" cy="54" r="8" fill="url(#gold)"/><path d="M200 42l3 6M190 46l5 4M210 46l-5 4" stroke="#e2b548" stroke-width="2"/></g>`;
  const pads = range(26).map(() => { const y = 312 + r() * 84; return [r() * 400, y, 9 + (y - 300) * .16 + r() * 5, ['#3f8443', '#569a48', '#2f6f3c', '#73ab4e'][Math.floor(r() * 4)]]; }).filter(([x, y]) => !(x > 140 && x < 262 && y < 350)).sort((a, b) => a[1] - b[1]);
  return scene(
    lin('sky', [[0, '#5b9ad0'], [1, '#e4f0f3']]) + lin('stone', [[0, '#cfc8b6'], [1, '#8f897a']]) + lin('cyl', [[0, '#fff', .3], [.35, '#fff', .05], [1, '#14100a', .62]], H)
    + lin('wood', [[0, '#c47a48'], [.5, '#93492a'], [1, '#4a1f10']], H) + lin('beam', [[0, '#c98452'], [1, '#6b331a']]) + lin('eave', [[0, '#120604', .85], [1, '#120604', 0]])
    + lin('roofsh', [[0, '#fff0d2', .34], [.45, '#fff0d2', 0], [1, '#1c0a05', .5]], 'x1=".1" y1="0" x2=".9" y2="1"') + LOTUS
    + `<radialGradient id="gold" cx=".35" cy=".3"><stop offset="0" stop-color="#fff3bf"/><stop offset="1" stop-color="#c58a1a"/></radialGradient>`
    + lin('cm', [[0, '#fff'], [1, '#fff', 0]]) + `<mask id="cmk"><rect width="400" height="180" fill="url(#cm)"/></mask><clipPath id="pond"><rect y="${wl - 4}" width="400" height="120"/></clipPath>`,
    `<rect width="400" height="300" fill="url(#sky)"/><g mask="url(#cmk)"><rect width="400" height="180" filter="url(#cloud)"/></g>`
    + `<g filter="url(#b1)"><path d="M-20 270V190H420V270Z" fill="#2c5130"/>`
    + [[20, 160, 58], [84, 142, 52], [150, 160, 50], [214, 152, 56], [282, 146, 54], [344, 134, 56], [396, 158, 52]].map(([x, y, q], k) => bush(x, y, q, 60 + k, ['#54784f', '#6c935b', '#8bb06c', '#b3cd8b'], 300, .085)).join('')
    + [[-4, 214, 50], [52, 220, 46], [112, 226, 44], [168, 230, 38], [236, 230, 38], [292, 224, 46], [352, 214, 48], [404, 222, 46]].map(([x, y, q], k) => bush(x, y, q, 80 + k, ['#234a29', '#39693a', '#5d8f49', '#92bb62'], 300, .085)).join('') + `</g>`
    + `<rect y="256" width="400" height="34" fill="#b3a78f" filter="url(#grain)"/><rect y="252" width="400" height="7" fill="#ded4bd"/>`
    + range(28).map((k) => `<path d="M${k * 15 + (k % 2) * 3} 259v30" stroke="#5d5443" stroke-opacity=".4"/>`).join('') + `<path d="M0 273h400" stroke="#5d5443" stroke-opacity=".4"/>`
    + water(wl - 4, '#6f9a7e', '#164a45', 'hn')
    + `<g clip-path="url(#pond)"><g opacity=".55" filter="url(#wobble)"><use href="#pagoda" transform="matrix(1 0 0 -.72 0 ${wl * 1.72 + 8})"/></g></g>`
    + pagoda + `<ellipse cx="200" cy="306" rx="30" ry="6" fill="#08241f" fill-opacity=".6" filter="url(#b1)"/><ellipse cx="200" cy="305" rx="24" ry="4.6" fill="#8f897a"/>`
    + pads.map((p) => pad(...p.map((v) => (typeof v === 'number' ? f(v) : v)))).join('') + lotus(40, 318, 1.1) + lotus(92, 342, 1.3) + lotus(336, 322, 1.15) + lotus(292, 346, 1.35) + lotus(372, 344, 1.2), 56);
}

// ---------- Hà Giang: cột cờ Lũng Cú trên đỉnh núi, ruộng bậc thang ----------
function haGiang() {
  const r = rng(3), wave = (k) => { const y = 176 + Math.pow(k / 13, 1.25) * 150; return range(41).map((q) => { const x = q * 10, t = x / 400 * 6.283; return [x, y + (Math.sin(t * 1.1 + k * .13) * 12 + Math.sin(t * 2.4 + k * .22 + 1) * 5) * (.7 + k * .07)]; }); };
  const pts = (w, d = 0) => w.map(([x, y]) => `${f(x)} ${f(y + d)}`).join('L');
  const fills = ['#c9b545', '#dcc04c', '#a9b545', '#e2c95a', '#8fae48', '#d3b43f'];
  const terr = range(13).map((k) => { const a = wave(k), h = 2.2 + k * .42; return `<path d="M${pts(a)}L400 420L0 420Z" fill="#5a4a26"/><path d="M${pts(a, h)}L400 420L0 420Z" fill="${fills[Math.floor(r() * 6)]}"/><path d="M${pts(a)}" stroke="#f3e79a" stroke-width="${f(1.2 + k * .12)}" fill="none"/>`; }).join('');
  const stone = blocks(182, 92, 36, 62, 9, 9, ['#cfc7b4', '#bdb39d', '#ddd6c5'], 5) + `<path d="M182 92h36v62h-36Z" fill="url(#cylg)"/>` + blocks(172, 146, 56, 16, 3, 14, ['#b7ad97', '#a89d86', '#c8bfab'], 6);
  return scene(lin('cylg', [[0, '#fff', .3], [.35, '#fff', 0], [1, '#14100a', .6]], H),
    sky('day', 190) + land(ridge(120, 26, 4, 2, 1.4), '#8fb0c6') + land(ridge(140, 24, 9, 2, 1.6), '#6c94a0') + mist(110, 60, .6)
    + peak(62, 200, 170, 118, 13, 6, '#8e9a78') + peak(344, 204, 180, 128, 17, -10, '#8e9a78')
    + land('M60 220C120 178 150 158 200 156S290 180 350 222V260H60Z', '#5d8a45', 'forest') + stone + box(176, 86, 48, 8, '#e5decd') + box(176, 93, 48, 2.4, '#000', 'fill-opacity=".4"')
    + range(4).map((k) => star5(188 + k * 8, 118, 0.1, '#000')).join('') + `<circle cx="200" cy="120" r="9" fill="#8d6d2f"/><circle cx="200" cy="120" r="7.6" fill="#d9b356"/><path d="M200 113v14M193 120h14M195 115l10 10M205 115l-10 10" stroke="#7a5a1e" stroke-width="1"/>`
    + flag(200, 18, 92, 54, 76) + `<g filter="url(#grass)">${terr}</g>`
    + [[36, 268, 22, 1], [372, 262, 24, 2]].map(([x, y, q, s]) => tree(x, y - 20, q, s)).join(''));
}

// ---------- Cao Bằng: thác Bản Giốc ----------
function caoBang() {
  const fall = (x, y, w, h) => { const r = rng(x * 7 + y), n = 14, top = range(n + 1).map((k) => `${f(x + w * k / n)} ${f(y + (r() - .5) * 5)}`).join('L'), bot = range(n + 1).map((k) => `${f(x + w * (1.04 - k / n * 1.08))} ${f(y + h + r() * 6)}`).join('L'); return `<path d="M${top}L${bot}Z" fill="url(#fallg)" filter="url(#fall)"/>`; };
  const spray = (x, y, w, h, o = .85) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="#fff" fill-opacity="${o}" filter="url(#b6)"/>`;
  return scene(lin('fallg', [[0, '#d9f0f6'], [.2, '#fff'], [1, '#eef9fb']]),
    sky('day', 150) + [[40, 110, 88, 3], [140, 90, 70, 5], [250, 110, 84, 8], [360, 120, 96, 9]].map(([x, w, h, s]) => `<path d="${karstPath(x, 130, w, h, s)}" fill="#89a9a4"/>`).join('') + mist(76, 56, .6)
    + peak(20, 150, 150, 120, 23, 4, '#93a07c', .4) + peak(380, 150, 170, 128, 27, -6, '#93a07c', .4)
    + land('M0 120C60 104 90 112 130 110S270 104 320 112S380 108 400 116V260H0Z', '#6f7f56', 'rock') + range(12).map((k) => bush(10 + k * 34, 114 + (k % 3) * 5, 17, 40 + k, undefined, 160, .1)).join('')
    + fall(84, 124, 74, 58) + fall(170, 118, 96, 60) + fall(280, 126, 54, 56)
    + land('M30 178C90 170 330 170 376 180V260H30Z', '#5e6b48', 'rock') + [[54, 178], [164, 180], [272, 180], [352, 178]].map(([x, y], k) => bush(x, y, 17, 70 + k, undefined, 160, .1)).join('')
    + spray(122, 184, 42, 9) + spray(218, 182, 54, 9) + spray(306, 184, 32, 8)
    + fall(66, 188, 90, 44) + fall(178, 188, 84, 44) + fall(284, 188, 62, 44)
    + water(228, '#7fd0c4', '#1b8f8d', 'cb') + spray(110, 234, 62, 10) + spray(220, 234, 58, 10) + spray(316, 234, 42, 9)
    + bush(-4, 226, 44, 91, undefined, 300, .085) + bush(404, 222, 46, 92, undefined, 300, .085)
    + sampan(206, 268, .95, '#8a6a34') + person(188, 268, .62, '#2b4a86') + person(216, 268, .62, '#a5312b', -1));
}

// ---------- Lạng Sơn: hoa đào, núi đá xứ Lạng ----------
function langSon() {
  const P = ['#f58fb0', '#ffc3d5', '#b51f52'];
  return scene('', sky('mist', 200, .7) + sun(292, 84, 15, 120)
    + [[70, 130, 92, 51], [190, 110, 74, 52], [320, 150, 100, 53]].map(([x, w, h, s]) => `<path d="${karstPath(x, 190, w, h, s)}" fill="#a9bcc2"/>`).join('') + mist(130, 70, .8)
    + peak(96, 226, 170, 108, 57, 8, '#a8ab98', .45) + peak(330, 232, 150, 92, 58, -4, '#a8ab98', .45) + mist(186, 56, .6)
    + land(ridge(214, 10, 6), '#6f9a52', 'grass') + land(ridge(258, 9, 7), '#58873f', 'grass')
    + `<g transform="translate(262 214)">${shadow(26, 26, 46, 7)}${box(0, 0, 52, 24, '#8c5a34', 'filter="url(#woodt)"')}${range(5).map((k) => box(4 + k * 10, 22, 3, 12, '#4a2f1b')).join('')}${box(20, 5, 10, 19, '#2c190e')}${box(35, 6, 9, 9, '#ffdc8f')}</g>` + roof({ x: 288, y0: 186, h0: 22, y1: 217, h1: 40, cols: 18, rows: 5, lift: 3, ex: 1, tones: ['#6a5a4c', '#7c6a58', '#594a3e'], cap: '#a89a86' })
    + blossomBranch(-14, 262, -.62, 170, 14, 41, P, 10.5, .75) + blossomBranch(-10, 26, .16, 150, 9, 29, P, 10, .75)
    + range(26).map((k) => { const r = rng(k + 200); return `<ellipse cx="${f(r() * 400)}" cy="${f(90 + r() * 200)}" rx="3.4" ry="2" fill="#ffb7cd" transform="rotate(${Math.round(r() * 180)} 200 200)"/>`; }).join(''));
}

// ---------- Bãi biển: khung chung ----------
const shore = (hz, y, top, bot, sand = ['#f6e3b4', '#d9b473']) => { const d = (q) => `M-4 ${y + q}C60 ${y - 14 + q} 120 ${y + 16 + q} 200 ${y + 4 + q}S330 ${y - 12 + q} 404 ${y + 8 + q}`;
  return water(hz, top, bot, 'sh') + `<defs>${lin('snd', [[0, sand[0]], [1, sand[1]]])}</defs>${land(`${d(-9)}V420H-4Z`, '#eafaf7', '', 'fill-opacity=".85" filter="url(#b1)"')}${land(`${d(-2)}V420H-4Z`, '#b89058')}${land(`${d(9)}V420H-4Z`, 'url(#snd)', 'sandf')}<path d="${d(-24)}" stroke="#fff" stroke-opacity=".85" stroke-width="5" fill="none" filter="url(#b1)"/><path d="${d(-42)}" stroke="#fff" stroke-opacity=".6" stroke-width="3" fill="none" filter="url(#b1)"/>`; };

// ---------- Trà Cổ: hàng phi lao, thuyền cá ----------
function traCo() {
  return scene('', sky('gold', 170) + sun(286, 96, 13, 110) + land(ridge(146, 7, 3), '#8fb0b8') + shore(146, 206, '#8fcdd0', '#1f7f94')
    + `<g id="cop">${sampan(262, 226, 1.15, '#2f6e9c', true)}${box(258, 160, 3, 58, '#5a3d22')}${flag(261, 160, 24, 14)}${box(272, 196, 30, 22, '#d9e4e6')}${box(276, 200, 9, 8, '#27404c')}${box(289, 200, 9, 8, '#27404c')}${box(269, 192, 36, 5, '#c8452f')}</g>` + shadow(262, 243, 62, 6)
    + casuarina(34, 262, 236, 5, 1.25) + casuarina(92, 246, 196, 6, 1.05) + casuarina(140, 234, 150, 7, .85) + shadow(60, 262, 70, 8, .35)
    + range(14).map((k) => `<path d="M${10 + k * 13} ${262 + (k % 4) * 8}q3-9 8-11M${10 + k * 13} ${262 + (k % 4) * 8}q-3-8-7-9" stroke="#5f8a46" stroke-width="2" fill="none"/>`).join(''));
}

// ---------- Điện Biên: đồi A1, hầm chỉ huy có lá cờ trên nóc ----------
function dienBien() {
  const bag = (x, y, k) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="7.4" fill="${['#b9a273', '#a89163', '#c7b183'][k % 3]}"/><path d="M${x - 12} ${y + 2}q12 6 24 0" stroke="#4e3f22" stroke-opacity=".7" stroke-width="2" fill="none"/><path d="M${x - 9} ${y - 4}q9-3 16-1" stroke="#fff3cf" stroke-opacity=".5" stroke-width="1.6" fill="none"/>`;
  const wall = (x0, n, rows, y) => range(rows).map((j) => range(n - j).map((k) => bag(x0 + j * 12 + k * 25, y - j * 11, j + k)).join('')).join('');
  return scene(lin('irn', [[0, '#e7dcc4'], [.45, '#9b917d'], [1, '#4d4637']]) + lin('dk', [[0, '#080604'], [1, '#3a2d1c']]),
    sky('gold', 200) + land(ridge(130, 24, 12, 1.4), '#8faebb') + land(ridge(154, 20, 15, 1.4), '#6d9680') + mist(120, 60, .5)
    + land('M-4 214C60 196 100 168 200 160S350 190 404 210V420H-4Z', '#77934a', 'grass') + land('M-4 262C90 236 300 236 404 262V420H-4Z', '#a07a48', 'grass')
    + shadow(200, 252, 150, 12, .5) + `<path d="M104 250V214C104 146 296 146 296 214V250Z" fill="url(#irn)" filter="url(#grain)"/>`
    + range(15).map((k) => { const a = Math.PI * (k + .5) / 15; return `<path d="M${f(200 - Math.cos(a) * 96)} ${f(214 - Math.sin(a) * 51)}L${f(200 - Math.cos(a) * 74)} ${f(218 - Math.sin(a) * 38)}" stroke="#3a3427" stroke-opacity=".55" stroke-width="2.6"/>`; }).join('')
    + `<path d="M126 252V218C126 168 274 168 274 218V252Z" fill="#5b5140"/><path d="M134 252V220C134 178 266 178 266 220V252Z" fill="url(#dk)"/>` + box(168, 206, 64, 46, '#1a130b') + box(164, 202, 72, 5, '#8a6b41') + box(164, 206, 5, 46, '#7a5c36') + box(231, 206, 5, 46, '#5a4225')
    + wall(20, 5, 5, 252) + wall(276, 5, 5, 252) + range(7).map((k) => bag(124 + k * 25, 168 - Math.sin((k + .5) / 7 * 3.14) * 16, k)).join('')
    + flag(200, 42, 104, 62, 108)
    + blossomBranch(410, 300, -2.2, 88, 7, 31, ['#f3dcec', '#fff', '#c768a8'], 10, 1.3));
}

// ---------- Sơn La: đồi chè Mộc Châu ----------
function sonLa() {
  // Mỗi quả đồi là các luống chè đồng tâm, luống sau thấp dần xuống chân đồi.
  const hill = (x, y, w, h, n, id, tone) => { const cl = `M${x - w} ${y + h}C${x - w * .72} ${y + h * .2} ${x - w * .4} ${y} ${x} ${y}S${x + w * .72} ${y + h * .2} ${x + w} ${y + h}V420H${x - w}Z`;
    return `<defs><clipPath id="c${id}"><path d="${cl}"/></clipPath>${lin(`h${id}`, [[0, '#fff7c0', .25], [.45, '#fff', 0], [1, '#0c2a16', .5]], H)}</defs><path d="${cl}" fill="#3c4a22"/><g clip-path="url(#c${id})"><g filter="url(#grass)">${range(n).map((k) => { const t = (k + .6) / n, rx = w * 1.25 * Math.pow(t, .8), ry = h * 1.25 * Math.pow(t, 1.1), sw = w * 1.25 / n * .8; return `<ellipse cx="${x}" cy="${f(y + ry * .92)}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="#22401c" stroke-width="${f(sw * .98)}"/><ellipse cx="${x}" cy="${f(y + ry * .92 - sw * .12)}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${tone[k % 2]}" stroke-width="${f(sw * .7)}"/><ellipse cx="${x}" cy="${f(y + ry * .92 - sw * .3)}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="#c3de6c" stroke-width="${f(sw * .2)}"/>`; }).join('')}</g><path d="${cl}" fill="url(#h${id})"/></g>`; };
  return scene('', sky('gold', 170) + sun(96, 74, 13, 110) + land(ridge(112, 20, 4, 1.2), '#93b3c0') + land(ridge(134, 18, 8, 1.2), '#7aa08a') + mist(100, 60, .7)
    + hill(300, 118, 190, 84, 15, 'a', ['#5f9a3a', '#6ba842']) + hill(70, 138, 180, 96, 15, 'b', ['#5a9637', '#67a53e'])
    + trunk(300, 122, 300, 92, 5) + bush(300, 82, 24, 8, undefined, 220, .1)
    + hill(214, 186, 270, 120, 15, 'c', ['#62a03a', '#74b046']) + person(150, 246, 1.15, '#a62c3b') + `<ellipse cx="136" cy="238" rx="9" ry="11" fill="#b98a4a"/><path d="M128 233h16M128 239h16M130 245h12" stroke="#6e4b20" stroke-width="1.3"/>` + person(268, 236, 1, '#2d5a9a', -1));
}

// ---------- Ninh Bình: Tràng An - Tam Cốc, sông lượn giữa ruộng lúa chín ----------
function ninhBinh() {
  return scene('', sky('gold', 170) + [[60, 100, 86, 61], [170, 90, 66, 62], [250, 100, 78, 63]].map(([x, w, h, s]) => `<path d="${karstPath(x, 160, w, h, s)}" fill="#9db6bb"/>`).join('') + mist(104, 62, .7)
    + `<g id="nk">${peak(56, 190, 170, 158, 64, 10, '#a9ad95')}${peak(346, 192, 168, 172, 65, -10, '#a9ad95')}${peak(196, 176, 104, 88, 66, 0, '#a9b09c', .4)}</g>`
    + land('M-4 178C100 170 300 170 404 178V420H-4Z', '#d8b23c', 'grass')
    + `<defs><clipPath id="riv"><path d="M176 180C196 190 262 194 262 208S120 222 104 244S60 292 40 420H372C360 300 326 262 286 240S300 200 214 180Z"/></clipPath></defs><path d="M172 179C196 190 256 195 256 208S114 222 98 244S52 292 32 420H380C368 300 332 260 292 239S306 199 218 179Z" fill="#6d6a2c"/><g clip-path="url(#riv)">${water(176, '#a9cbb4', '#2f7f78', 'nb')}${reflect('nk', 190, .8, .4)}</g>`
    + range(60).map((k) => { const r = rng(k + 9), side = k % 2, y = 214 + r() * 86, e = side ? 300 + (y - 214) * .75 : 84 - (y - 214) * .5, x = side ? e + r() * (400 - e) : r() * e; return `<path d="M${f(x)} ${f(y)}q-2-9-6-12M${f(x)} ${f(y)}q1-10 4-13M${f(x)} ${f(y)}q3-7 8-9" stroke="${['#f2d66a', '#c79a2c', '#e9c552'][k % 3]}" stroke-width="1.7" fill="none"/>`; }).join('')
    + sampan(196, 264, 1.25, '#6d4526') + person(176, 266, 1.02, '#7a2f4a') + person(214, 266, .92, '#e8e2d2', -1) + `<path d="M150 240L132 282" stroke="#c79a5e" stroke-width="2.6"/>`);
}

// ---------- Thanh Hoá: cửa Nam Thành nhà Hồ, 3 vòm đá ----------
function thanhHoa() {
  const arch = (x, w, h) => { const y = 252, top = y - h, a = w / 2; const p = `M${x - a} ${y}V${top + a}A${a} ${a} 0 0 1 ${x + a} ${top + a}V${y}Z`;
    return range(13).map((k) => { const q = Math.PI * k / 12, q2 = Math.PI * (k + 1) / 12; if (k > 11) return ''; const R = a + 17; return `<path d="M${f(x - Math.cos(q) * a)} ${f(top + a - Math.sin(q) * a)}L${f(x - Math.cos(q) * R)} ${f(top + a - Math.sin(q) * R)}L${f(x - Math.cos(q2) * R)} ${f(top + a - Math.sin(q2) * R)}L${f(x - Math.cos(q2) * a)} ${f(top + a - Math.sin(q2) * a)}Z" fill="${['#c9bea4', '#b5a98d', '#d6ccb4'][k % 3]}" stroke="#4d4636" stroke-width="1.2"/>`; }).join('')
      + `<path d="${p}" fill="url(#arc)"/><path d="M${x + a * .45} ${y}V${top + a * 1.1}A${a * .8} ${a * .8} 0 0 0 ${x} ${top + a * .2}A${a} ${a} 0 0 1 ${x + a} ${top + a}V${y}Z" fill="#a59a80" fill-opacity=".75" filter="url(#brickt)"/><path d="M${x - a * .7} ${y}V${top + a * 1.15}A${a * .56} ${a * .6} 0 0 1 ${x + a * .4} ${top + a * 1.15}V${y}Z" fill="url(#thru)"/><path d="M${x - a * .7} ${y}v-14q${a * .5}-10 ${a * 1.1} 0v14Z" fill="#6d9a4c"/>`; };
  return scene(lin('arc', [[0, '#1c1710'], [1, '#4b4333']]) + lin('thru', [[0, '#a9d2ec'], [.55, '#e4f0ea'], [.62, '#8fb27a'], [1, '#6c9a4c']]) + lin('ws', [[0, '#fff2d0', .22], [.5, '#fff', 0], [1, '#1a1206', .42]], 'x1="0" y1="0" x2="1" y2="1"'),
    sky('day', 190) + land(ridge(150, 16, 5), '#86a99c') + bush(30, 128, 40, 3, undefined, 280, .085) + bush(376, 124, 44, 4, undefined, 280, .085)
    + blocks(22, 96, 356, 158, 7, 46, ['#b3a688', '#a3967a', '#c2b698', '#978a6e', '#bcae8e'], 8) + `<path d="M22 96H378V254H22Z" fill="url(#ws)"/>`
    + range(46).map((k) => { const r = rng(k + 4), x = 22 + r() * 356; return `<ellipse cx="${f(x)}" cy="${f(97 + r() * 6)}" rx="${f(7 + r() * 9)}" ry="${f(3 + r() * 4)}" fill="${['#5d8a3c', '#77a64c', '#466f30'][k % 3]}"/>`; }).join('')
    + arch(200, 76, 118) + arch(98, 56, 92) + arch(302, 56, 92)
    + land('M-4 250C100 244 300 244 404 250V420H-4Z', '#84a950', 'grass') + `<path d="M164 252H236L300 420H100Z" fill="#cdb68c" filter="url(#grain)"/>` + flag(200, 40, 52, 31, 58));
}

// ---------- Nghệ An: nhà tranh Làng Sen, đầm sen ----------
function ngheAn() {
  const r = rng(15), leaf = range(34).map(() => { const y = 214 + r() * 90; return [r() * 400, y, 12 + (y - 206) * .2 + r() * 6, ['#3f8443', '#569a48', '#2f6f3c', '#73ab4e'][Math.floor(r() * 4)]]; }).sort((a, b) => a[1] - b[1]);
  const bamboo = (x, h, s) => range(9).map((k) => { const q = rng(s * 10 + k), b = (q() - .5) * 60; return `<path d="M${x + k * 5} 180Q${f(x + k * 5 + b * .2)} ${180 - h * .6} ${f(x + k * 5 + b)} ${f(180 - h * (.8 + q() * .25))}" stroke="${['#6f8f3f', '#8aa84e', '#54752f'][k % 3]}" stroke-width="3" fill="none"/>`; }).join('') + bush(x + 20, 180 - h * .72, h * .36, s, ['#38602c', '#558a3a', '#7fae4c', '#b3d071'], 420, .1);
  return scene(LOTUS + lin('th', [[0, '#d8b673'], [1, '#8f6a34']]) + lin('ths', [[0, '#fff2c8', .3], [.6, '#fff', 0], [1, '#1c0f03', .5]]),
    sky('day', 170) + land(ridge(134, 14, 6), '#7ea193') + bamboo(6, 150, 2) + bamboo(320, 160, 3) + bamboo(262, 120, 5)
    + land('M-4 172H404V300H-4Z', '#b98f5a', 'grain') + shadow(196, 178, 130, 7, .5)
    + box(96, 116, 200, 60, '#c9a468', 'filter="url(#thatch)"') + range(9).map((k) => box(94 + k * 24.8, 112, 5, 65, '#6a4524')).join('') + [[128, 40], [222, 40]].map(([x, w]) => box(x, 126, w, 34, '#2b1a0d') + range(6).map((k) => box(x + 3 + k * 6.6, 126, 2.4, 34, '#a57a42')).join('')).join('') + box(177, 122, 38, 55, '#21130a') + box(177, 122, 12, 55, '#8a5c30') + box(203, 122, 12, 55, '#6d4522')
    + box(96, 112, 200, 14, '#000', 'fill-opacity=".45"')
    + `<path d="M116 58C170 50 222 50 276 58L322 122Q196 134 70 122Z" fill="url(#th)" filter="url(#thatch)"/><path d="M116 58C170 50 222 50 276 58L322 122Q196 134 70 122Z" fill="url(#ths)"/><path d="M114 58C170 49 222 49 278 58" stroke="#7a5626" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M114 56C170 47 222 47 278 56" stroke="#eccf90" stroke-width="3" fill="none" stroke-linecap="round"/>`
    + range(70).map((k) => `<path d="M${72 + k * 3.6} ${f(122 + Math.sin(k / 69 * 3.14) * 6)}v${3 + (k * 7) % 6}" stroke="#a37c3e" stroke-width="1.5"/>`).join('')
    + water(196, '#8fb59a', '#1d5a50', 'na') + leaf.map((p) => pad(...p.map((v) => (typeof v === 'number' ? f(v) : v)))).join('') + [[52, 214, 1.25], [118, 250, 1.6], [214, 226, 1.35], [292, 254, 1.7], [354, 216, 1.3]].map((p) => lotus(...p)).join(''));
}

// ---------- Huế: Ngọ Môn, lầu Ngũ Phụng ----------
function hue() {
  const Y = ['#e0a92e', '#cf9622', '#eebc48', '#b98319', '#d9a23a'], G = ['#4f8a5a', '#3f7549', '#66a06d', '#376a44'];
  const cols = (x, y, w, n, h) => range(n).map((k) => pillar(x - w / 2 + k * (w - 5) / (n - 1), y, 5, h, '#a8281d')).join('');
  const lau = (x, y, w, tones, n) => box(x - w / 2, y + 20, w, 32, '#5a1a12') + range(n - 1).map((k) => box(x - w / 2 + 6 + k * (w - 5) / (n - 1), y + 26, (w - 5) / (n - 1) - 7, 26, k % 2 ? '#7c2a1a' : '#2c0f0a') + box(x - w / 2 + 6 + k * (w - 5) / (n - 1), y + 26, (w - 5) / (n - 1) - 7, 2, '#e0a92e')).join('') + cols(x, y + 20, w, n, 32) + box(x - w / 2, y + 20, w, 7, '#000', 'fill-opacity=".5"')
    + roof({ x, y0: y + 2, h0: w * .4, y1: y + 22, h1: w * .6, cols: Math.round(w / 5), rows: 4, tones, lift: 7, ex: 1.1, cap: '#f2dfae' });
  const top = (x, y, w, tones) => box(x - w * .32, y, w * .64, 14, '#8f2a1c') + range(5).map((k) => box(x - w * .28 + k * w * .125, y + 3, w * .07, 9, '#f0c86a')).join('') + roof({ x, y0: y - 20, h0: w * .26, y1: y + 2, h1: w * .44, cols: Math.round(w / 6), rows: 4, tones, lift: 8, ex: 1.1, cap: '#f2dfae' });
  return scene(lin('gw', [[0, '#fff', .2], [1, '#150c04', .35]]),
    sky('day', 190) + bush(20, 140, 46, 3, undefined, 300, .085) + bush(384, 138, 48, 4, undefined, 300, .085)
    + `<g id="ngo">` + lau(76, 96, 76, G, 5) + top(76, 98, 76, G) + lau(324, 96, 76, G, 5) + top(324, 98, 76, G) + lau(200, 88, 168, Y, 9) + top(200, 90, 150, Y)
    + `<path d="M194 68q6-11 6-17q0 6 6 17Z" fill="#e8c05a"/>` + [164, 236].map((x) => `<path d="M${x} 70q${x < 200 ? -9 : 9}-3 ${x < 200 ? -9 : 9}-12q3 5 ${x < 200 ? 11 : -11} 8Z" fill="#e8c05a"/>`).join('')
    + blocks(20, 146, 360, 82, 10, 20, ['#b98f6a', '#a97e5b', '#c79f7a', '#9c7352', '#b58763'], 9) + box(20, 146, 360, 82, 'url(#gw)') + box(14, 140, 372, 9, '#e4d6b4') + box(14, 148, 372, 2.6, '#000', 'fill-opacity=".45"') + range(37).map((k) => box(18 + k * 10, 131, 5, 10, k % 2 ? '#4f8a5a' : '#e0a92e')).join('') + box(14, 129, 372, 3, '#e4d6b4')
    + [[200, 40, 62], [142, 30, 54], [258, 30, 54]].map(([x, w, h]) => box(x - w / 2 - 5, 228 - h - 6, w + 10, h + 6, '#d6c39a') + box(x - w / 2, 228 - h, w, h, '#1a100a') + box(x - w / 2 + 6, 228 - h + 10, w - 12, h - 10, '#7e9a6a') + box(x - w / 2 + 6, 228 - h + 10, w - 12, 16, '#c7dbe0')).join('')
    + [[62, 26, 50], [338, 26, 50]].map(([x, w, h]) => `<path d="M${x - w / 2 - 4} 228V${228 - h + w / 2}A${w / 2 + 4} ${w / 2 + 4} 0 0 1 ${x + w / 2 + 4} ${228 - h + w / 2}V228Z" fill="#d6c39a"/><path d="M${x - w / 2} 228V${228 - h + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${228 - h + w / 2}V228Z" fill="#1a100a"/>`).join('') + `</g>`
    + box(0, 228, 400, 14, '#cdbd98', 'filter="url(#grain)"') + water(240, '#8fb7a4', '#2a6a62', 'hu') + `<defs><clipPath id="mo"><rect y="240" width="400" height="80"/></clipPath></defs><g clip-path="url(#mo)">${reflect('ngo', 236, .7, .45)}</g>`);
}

// ---------- Quảng Nam: phố cổ Hội An, đèn lồng ----------
function quangNam() {
  const win = (x, y, w, h) => box(x - 3, y - 3, w + 6, h + 6, '#5b3317') + box(x, y, w, h, '#ffd98a') + box(x, y, w, h, 'url(#wg)') + range(4).map((k) => box(x + k * w / 4, y, 1.8, h, '#6b3d1c')).join('') + box(x, y + h * .45, w, 2, '#6b3d1c')
    + [-1, 1].map((s) => { const a = s < 0 ? x - w * .52 - 3 : x + w + 3; return box(a, y - 2, w * .52, h + 4, '#3d6f5c') + range(7).map((k) => box(a + 2, y + 1 + k * h / 7, w * .52 - 4, 2, '#24493b')).join(''); }).join('');
  const L = [['#ff4b3a', '#8f1010'], ['#ffc53a', '#b45a08'], ['#3fa9f5', '#12407f'], ['#ff7ac0', '#94195c'], ['#6fd05a', '#1f6a24']];
  return scene(lin('wg', [[0, '#ff9b2e', .1], [1, '#a5480c', .55]]) + lin('wall', [[0, '#e8a93a'], [1, '#c57f1e']]) + lin('vg', [[0, '#1b1030', .42], [.35, '#1b1030', 0], [1, '#1b0a04', .3]]),
    sky('dusk', 150, .5) + box(0, 74, 400, 180, 'url(#wall)', 'filter="url(#plaster)"') + box(196, 74, 6, 180, '#8b5214') + box(0, 158, 400, 7, '#f3cf86') + box(0, 165, 400, 3, '#000', 'fill-opacity=".35"')
    + roof({ x: 98, y0: 26, h0: 100, y1: 76, h1: 112, cols: 30, rows: 7, lift: 0, ex: 1, tones: ['#8c5136', '#7a432b', '#a0644a', '#6b4a36', '#5e6b48'], cap: '#c9a184' }) + roof({ x: 306, y0: 16, h0: 100, y1: 76, h1: 114, cols: 30, rows: 8, lift: 0, ex: 1, tones: ['#7f4a33', '#945a40', '#6d3f2b', '#59654a', '#a26a4c'], cap: '#c9a184' })
    + win(50, 100, 34, 42) + win(128, 100, 34, 42) + win(236, 100, 34, 42) + win(320, 100, 34, 42)
    + [[24, 74], [124, 66], [222, 76], [322, 66]].map(([x, w]) => box(x - 4, 180, w + 8, 78, '#4a2812') + range(6).map((k) => box(x + k * w / 6, 184, w / 6 - 1.6, 74, k % 2 ? '#7a4522' : '#8b5229')).join('') + box(x + w / 3, 184, w / 3, 74, '#ffcf7d') + box(x + w / 3, 184, w / 3, 74, 'url(#wg)')).join('')
    + `<path d="M0 254H400V420H0Z" fill="#8f7d6c" filter="url(#brickt)"/>` + shadow(200, 256, 220, 6, .5) + stander(178, 290, 1.3, '#f3efe6', 1, '#d9d2c2') + stander(222, 291, 1.25, '#b03a7a', -1, '#8d2f63')
    + [[20, 74, 54], [372, 74, 60], [198, 74, 34]].map(([x, y, q], k) => bush(x, y + 12, q * .62, 31 + k, ['#2f5a2c', '#5b8f3d', '#c2317f', '#f46fb4'], 300, .09)).join('')
    + box(0, 0, 400, 300, 'url(#vg)') + `<path d="M0 30Q200 76 400 24" stroke="#2a1a10" stroke-width="1.8" fill="none"/>`
    + [[44, 96, 20, 25, 0, 52], [118, 118, 25, 24, 1, 62], [200, 112, 22, 29, 2, 56], [282, 118, 26, 25, 3, 64], [358, 92, 20, 26, 4, 44]].map(([x, y, w, h, c, q]) => lantern(x, y, w, h, L[c], Math.max(6, y - h - q))).join(''));
}

// ---------- Mỹ Khê: bãi biển Đà Nẵng, cầu Rồng ----------
function myKhe() {
  const P = range(121).map((k) => { const t = k / 120; return [62 + t * 262, 120 - 34 * Math.sin(t * 3 * Math.PI + .3) * (1 - t * .25)]; }), d = `M${P.map((p) => p.map(f).join(' ')).join('L')}`;
  return scene('', sky('day', 180) + [[60, 150, 60, 71], [330, 170, 70, 72]].map(([x, w, h, s]) => `<path d="${karstPath(x, 160, w, h, s)}" fill="#93b2bd"/>`).join('')
    + range(16).map((k) => { const r = rng(k + 3), h = 20 + r() * 44; return box(8 + k * 25, 158 - h, 14 + r() * 8, h, ['#c4d4dc', '#aebfca', '#d8e2e6'][k % 3]) + range(4).map((j) => box(10 + k * 25, 162 - h + j * 9, 12, 2, '#6f8a9a')).join(''); }).join('')
    + shore(156, 232, '#7fd0d6', '#1590ae') + box(-4, 138, 408, 10, '#e9ecec') + box(-4, 146, 408, 5, '#7f8c92') + range(7).map((k) => box(28 + k * 57, 150, 13, 30, '#c9d0d2') + box(36 + k * 57, 150, 5, 30, '#8a969b')).join('') + range(41).map((k) => `<path d="M${k * 10} 138v-6" stroke="#8a969b" stroke-width="1.4"/>`).join('') + `<path d="M0 132H400" stroke="#aab5b9" stroke-width="1.6"/>`
    + range(24).map((k) => { const [x, y] = P[4 + k * 5] || P[120]; return y < 136 ? `<path d="M${f(x)} ${f(y)}V138" stroke="#dfe5e7" stroke-width="1.8"/>` : ''; }).join('')
    + `<path d="${d}" stroke="#8d5a08" stroke-width="25" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#eda81c" stroke-width="20" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#ffd95e" stroke-width="8" fill="none" transform="translate(0 -4)" stroke-linecap="round"/>`
    + P.filter((_, k) => k % 3 === 0).map(([x, y]) => `<path d="M${f(x - 3)} ${f(y - 10)}q7 10 0 20" stroke="#9a6408" stroke-width="1.6" fill="none"/>`).join('') + P.filter((_, k) => k % 8 === 4).map(([x, y]) => `<path d="M${f(x - 5)} ${f(y - 10)}l4-11 6 10Z" fill="#e0861a"/>`).join('')
    + `<path d="M62 111C44 104 30 116 22 96C30 104 40 92 56 96Z" fill="#eda81c" stroke="#8d5a08" stroke-width="1.5"/>`
    + `<g transform="translate(324 98)"><path d="M-8-14C6-32 34-30 40-14L66-12C70-6 66-2 58-1L40 0L60 6C60 14 50 16 40 14C24 26 2 24-8 14Z" fill="#eda81c" stroke="#8d5a08" stroke-width="2"/><path d="M-4-18C-14-34-22-38-34-38C-26-32-22-24-16-14ZM8-26C4-40-4-46-14-50C-8-40-6-34-2-24Z" fill="#ffd95e" stroke="#8d5a08" stroke-width="1.5"/><path d="M44-2l4 5 4-5 4 4 4-5" fill="#fff"/><circle cx="24" cy="-13" r="6" fill="#fff"/><circle cx="26" cy="-13" r="3" fill="#7a1108"/><path d="M-6 4C6 12 22 12 34 8" stroke="#ffe48f" stroke-width="3" fill="none"/></g>`
    + `<path d="M386 98C394 88 404 92 410 80V120C402 108 396 112 386 98Z" fill="#ff8a1e" fill-opacity=".9"/>`
    + parasol(96, 276, 1.25, '#e23b32') + parasol(262, 272, 1.15, '#1f7fd0') + coco(370, 330, 352, 196, 1.05, 4));
}
// Dù bãi biển + ghế nằm
export const parasol = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})">${shadow(16, 6, 40, 7, .4)}<path d="M20 2L50-6L58-20L62-18L55-1L22 8Z" fill="#f4efe2"/><path d="M20 2L50-6L52-3L22 6Z" fill="${c}" fill-opacity=".8"/><path d="M26 6v7M50 0v8" stroke="#8a6a44" stroke-width="2"/><path d="M0 6L4-58" stroke="#8a5a2e" stroke-width="3.2"/><path d="M-38-34C-32-62-10-70 4-70S42-60 46-32C38-38 32-38 26-32C20-38 10-39 4-33C-2-39-10-39-17-34C-24-40-32-39-38-34Z" fill="${c}"/><path d="M4-70C-6-62-15-50-17-34C-24-40-32-39-38-34C-32-62-10-70 4-70ZM4-70C10-60 10-46 4-33C10-39 20-38 26-32C24-50 16-62 4-70Z" fill="#fff" fill-opacity=".88"/><path d="M4-70S42-60 46-32C38-38 32-38 26-32C24-50 16-62 4-70Z" fill="#000" fill-opacity=".2"/></g>`;

// ---------- Quảng Ngãi: ruộng tỏi đảo Lý Sơn ----------
function quangNgai() {
  const bulb = (x, y, s, rot) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${range(7).map((k) => `<path d="M${(k - 3) * 1.4} -34C${(k - 3) * 8} -60 ${(k - 3) * 13} -70 ${(k - 3) * 17} -78" stroke="${['#6f9a45', '#8fb95a', '#557f36'][k % 3]}" stroke-width="4" fill="none" stroke-linecap="round"/>`).join('')}<path d="M-4-38C-6-24-30-22-30 0C-30 18-14 24 0 24S30 18 30 0C30-22 6-24 4-38Z" fill="url(#gar)"/><path d="M-2-34C-6-20-18-14-18 4C-18 16-10 23-4 24M2-34C6-20 18-14 18 4C18 16 10 23 4 24M0-34V24" stroke="#a37aa6" stroke-opacity=".75" stroke-width="1.6" fill="none"/><path d="M-20-10C-26 0-24 10-18 16" stroke="#fff" stroke-width="4" stroke-opacity=".9" fill="none" stroke-linecap="round"/>${range(9).map((k) => `<path d="M${(k - 4) * 2} 23q${(k - 4) * 1.5} 7 ${(k - 4) * 2.4} 10" stroke="#d8c8a4" stroke-width="1.3" fill="none"/>`).join('')}</g>`;
  return scene(`<radialGradient id="gar" cx=".35" cy=".4" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#f0e4ec"/><stop offset="1" stop-color="#a985ab"/></radialGradient>`,
    sky('day', 170) + water(134, '#58c4cf', '#0f7f9c', 'ls') + land('M190 136C230 92 262 74 290 78C300 84 314 84 324 78C352 78 380 108 410 136Z', '#6f8a4e', 'rock') + `<path d="M290 78C300 86 314 86 324 78C318 74 298 74 290 78Z" fill="#3c4a2c"/>`
    + `<path d="M-4 158C120 150 280 150 404 160" stroke="#fff" stroke-width="4" stroke-opacity=".8" fill="none" filter="url(#b1)"/>`
    + land('M-4 164C120 156 280 156 404 166V420H-4Z', '#e6d8b8', 'sandf')
    + range(8).map((j) => { const y = 176 + j * j * 1.9 + j * 5; return range(44 - j * 2).map((k) => { const s = .32 + j * .11, x = -6 + k * (9.6 + j * .5) + (j % 2) * 4; return `<path d="M${f(x)} ${f(y)}q${f(-3 * s)} ${f(-12 * s)} ${f(-10 * s)} ${f(-17 * s)}M${f(x)} ${f(y)}q${f(s)} ${f(-14 * s)} ${f(-s)} ${f(-24 * s)}M${f(x)} ${f(y)}q${f(3 * s)} ${f(-12 * s)} ${f(11 * s)} ${f(-16 * s)}" stroke="${['#4f8a35', '#6aa646', '#8fc05c'][(k + j) % 3]}" stroke-width="${f(2.6 * s)}" fill="none" stroke-linecap="round"/>`; }).join('') + `<path d="M-4 ${y + 2}H404" stroke="#a08a62" stroke-opacity=".5" stroke-width="${f(1.5 + j * .3)}"/>`; }).join('')
    + shadow(200, 288, 150, 12, .45) + bulb(112, 252, 1.35, -14) + bulb(292, 250, 1.4, 12) + bulb(200, 262, 1.75, 0));
}

// ---------- Bình Định: tháp Chăm ----------
function binhDinh() {
  const T = ['#b5532f', '#a34726', '#c6683f', '#8f3d21', '#b95c38', '#9c5a3a'];
  const thap = (x, base, w, h, s) => { let g = '', y = base, W = w; const lv = [.44, .2, .15, .11];
    lv.forEach((q, k) => { const H0 = h * q; g += blocks(x - W / 2, y - H0, W, H0, Math.round(H0 / 5.2), 11, T, s + k); const n = 5; g += range(n).map((j) => box(x - W / 2 + (j + .12) * W / n, y - H0 + 2, W / n * .16, H0 - 4, '#000', 'fill-opacity=".28"') + box(x - W / 2 + (j + .04) * W / n, y - H0 + 2, W / n * .08, H0 - 4, '#ffd9b0', 'fill-opacity=".3"')).join('') + box(x - W / 2 - 5, y - H0 - 5, W + 10, 7, '#c9744a', 'filter="url(#brickt)"') + box(x - W / 2 - 5, y - H0 + 1, W + 10, 3, '#000', 'fill-opacity=".45"');
      g += `<path d="M${x - W * .16} ${y}V${y - H0 * .62}Q${x} ${y - H0 * 1.02} ${x + W * .16} ${y - H0 * .62}V${y}Z" fill="${k ? '#7d3519' : '#1a0c06'}" stroke="#d58a5c" stroke-width="${k ? 2 : 4}"/>`;
      g += [-1, 1].map((d) => `<path d="M${x + d * (W / 2)} ${y - H0 - 5}l${d * -2}-${H0 * .3}l${d * -7} ${H0 * .3}Z" fill="#b5603a"/>`).join(''); y -= H0 + 5; W *= .76; });
    return `<g>${g}<path d="M${x - W * .5} ${y}Q${x - W * .3} ${y - h * .1} ${x} ${y - h * .15}Q${x + W * .3} ${y - h * .1} ${x + W * .5} ${y}Z" fill="#a34f2c" filter="url(#brickt)"/><path d="M${x + w * .06} ${base}V${base - h * .92}L${x + w * .22} ${y + 4}L${x + w * .5 + 5} ${base - h * .46}V${base}Z" fill="#1a0a20" fill-opacity=".34"/>${range(9).map((k) => { const r = rng(s * 9 + k); return `<ellipse cx="${f(x + (r() - .5) * w)}" cy="${f(base - h * (.42 + r() * .3))}" rx="6" ry="3" fill="#6f9445"/>`; }).join('')}</g>`; };
  return scene('', sky('gold', 200) + sun(70, 104, 15, 120) + land(ridge(168, 18, 5, 1.2), '#8aa7a6') + land(ridge(196, 12, 9, 1), '#6f9468')
    + land('M-4 236C100 214 300 214 404 236V420H-4Z', '#8aa84e', 'grass') + shadow(230, 236, 130, 9, .5) + thap(312, 236, 70, 152, 5) + thap(178, 246, 104, 192, 3)
    + `<path d="M150 248H206L236 420H112Z" fill="#c99a6c" filter="url(#brickt)"/>` + bush(26, 226, 40, 5, undefined, 300, .085) + bush(388, 232, 32, 6, undefined, 280, .09) + stander(240, 284, 1.05, '#a62c5a'));
}

// ---------- Mũi Né: đồi cát ----------
function muiNe() {
  const dune = (d, dark, id, a = '#f0a04e', b = '#c9652a') => `<defs>${lin('d' + id, [[0, a], [1, b]])}${lin('e' + id, [[0, '#8f3f1c'], [1, '#c4652f']])}</defs><path d="${d}" fill="url(#d${id})" filter="url(#sandr)"/><path d="${dark}" fill="url(#e${id})" filter="url(#sandf)"/>`;
  return scene('', sky('gold', 160) + sun(316, 58, 14, 110) + water(120, '#6cc0cf', '#1d86a4', 'mn')
    + dune('M-4 150C60 120 110 112 160 118C230 126 300 150 404 132V420H-4Z', 'M160 118C200 134 210 160 262 178C320 186 370 176 404 170V132C300 150 230 126 160 118Z', 1, '#f7bd72', '#dd8a42')
    + dune('M-4 208C60 196 110 160 176 146C240 176 330 214 404 206V420H-4Z', 'M176 146C188 184 150 220 190 262C214 290 260 300 300 420H404V206C330 214 240 176 176 146Z', 2)
    + `<path d="M-4 208C60 196 110 160 176 146C188 184 150 220 190 262C214 290 260 300 300 420" stroke="#ffd79a" stroke-width="2.4" fill="none"/>`
    + range(17).map((k) => { const t = k / 16; return `<ellipse cx="${f(60 + t * 92)}" cy="${f(250 - t * 82 + Math.sin(t * 9) * 3)}" rx="${f(4.4 - t * 3)}" ry="${f(2 - t * 1.2)}" fill="#7a3414" fill-opacity=".6"/>`; }).join('')
    + stander(104, 232, 1.35, '#7a2f8a') + `<path d="M70 184Q104 172 138 184" stroke="#4a2a14" stroke-width="3" fill="none"/>${[70, 138].map((x) => `<path d="M${x} 184l-8 18M${x} 184l8 18" stroke="#4a2a14" stroke-width="1.2"/><path d="M${x - 11} 201h22l-4 10h-14Z" fill="#b98548"/><ellipse cx="${x}" cy="201" rx="11" ry="3.4" fill="#e23b32"/>`).join('')}`);
}

// ---------- Khánh Hoà: cáp treo vượt biển Nha Trang ----------
function khanhHoa() {
  const pylon = (x, base, h, w) => { let s = ''; const n = 9; for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n, wa = w * (1 - a * .82), wb = w * (1 - b * .82), ya = base - h * a, yb = base - h * b; s += `<path d="M${f(x - wa)} ${f(ya)}L${f(x + wb)} ${f(yb)}M${f(x + wa)} ${f(ya)}L${f(x - wb)} ${f(yb)}M${f(x - wb)} ${f(yb)}H${f(x + wb)}" stroke="#aeb9c0" stroke-width="1.6"/>`; } return s + `<path d="M${x - w} ${base}L${x - w * .18} ${base - h}M${x + w} ${base}L${x + w * .18} ${base - h}" stroke="#eef3f5" stroke-width="4"/><path d="M${x + w} ${base}L${x + w * .18} ${base - h}" stroke="#7c8a93" stroke-width="2"/>` + box(x - 20, base - h - 6, 40, 7, '#e8eef0'); };
  const cabin = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-48V-30" stroke="#4a555c" stroke-width="4"/><path d="M-10-50H10V-44H-10Z" fill="#39444b"/><path d="M-26-30H26Q32-30 33-24L36 14Q36 24 26 24H-26Q-36 24-36 14L-33-24Q-32-30-26-30Z" fill="${c}"/><path d="M-28-24H-3V6H-32ZM3-24H28L32 6H3Z" fill="url(#cg)"/><path d="M-24-20L-10-20-22 2-29 2Z" fill="#fff" fill-opacity=".6"/><path d="M6-30H26Q32-30 33-24L36 14Q36 24 26 24H14Z" fill="#000" fill-opacity=".2"/><path d="M-34 10H34" stroke="#fff" stroke-width="2.4" stroke-opacity=".85"/></g>`;
  return scene(lin('cg', [[0, '#dff3fb'], [1, '#3f7f9e']]),
    sky('day', 180) + land(ridge(150, 18, 8, 1.2), '#93b6c4') + water(152, '#66cbd3', '#0a7fa0', 'kh')
    + land('M196 170C230 120 280 96 330 104S400 130 410 140V176C340 184 250 184 196 170Z', '#5d8a48', 'forest') + `<path d="M196 170C250 184 340 184 410 176V182C340 192 250 192 190 172Z" fill="#f2dfae"/>`
    + range(9).map((k) => { const h = 12 + (k * 7) % 18; return box(262 + k * 14, 172 - h, 10, h, k % 2 ? '#f4efe3' : '#e4d3b2') + box(262 + k * 14, 168 - h, 10, 5, '#c8553a'); }).join('')
    + pylon(246, 214, 150, 17) + pylon(338, 168, 104, 11)
    + `<path d="M-10 16Q120 92 246 58Q300 74 338 60Q372 74 410 72" stroke="#2c363c" stroke-width="2.4" fill="none"/><path d="M-10 26Q120 102 246 64" stroke="#2c363c" stroke-width="1.4" fill="none"/>`
    + cabin(296, 98, .5, '#1f7fd0') + cabin(196, 122, .8, '#f0a51e') + cabin(92, 140, 1.75, '#e2352c')
    + `<g transform="translate(150 262)"><path d="M-40 0H44L34 14H-32Z" fill="#f7f7f4"/><path d="M-40 0H44L42 4H-38Z" fill="#1f7fd0"/><path d="M-18 0L-10-13H18L26 0Z" fill="#dfe8ec"/><path d="M-12-2L-7-10H4V-2ZM8-10H16L21-2H8Z" fill="#2f5f78"/><path d="M-60 16Q0 24 60 14" stroke="#fff" stroke-width="4" stroke-opacity=".85" fill="none" filter="url(#b1)"/></g>` + bush(-6, 296, 40, 8, undefined, 280, .09) + bush(396, 292, 38, 9, undefined, 280, .09));
}

// ---------- Lâm Đồng: rừng thông Đà Lạt bên hồ, cẩm tú cầu ----------
function lamDong() {
  const hyd = (x, y, q, s) => { const r = rng(s), C = [['#8c9be8', '#b7c2ff', '#fff6c8'], ['#b58be0', '#dcc0ff', '#fff6c8'], ['#7ab0ee', '#b9dcff', '#fff6c8']][s % 3]; return bush(x, y + q * .6, q * 1.1, s, ['#1f4a26', '#33693a', '#4f8a47', '#79ad5c'], 40, .24) + shadow(x + 3, y + q * .4, q, q * .5, .35) + range(64).map(() => { const a = r() * 6.283, d = Math.sqrt(r()) * q; return [x + Math.cos(a) * d, y + Math.sin(a) * d * .86]; }).sort((a, b) => a[1] - b[1]).map(([a, b]) => flower(a, b, q * .25, r() * 72, C)).join('') + `<ellipse cx="${x + q * .35}" cy="${y + q * .3}" rx="${q * .8}" ry="${q * .65}" fill="#1a1050" fill-opacity=".16"/>`; };
  return scene('', sky('mist', 190, .6) + sun(210, 84, 14, 130) + land(ridge(134, 22, 3, 1), '#9db9bf') + `<g opacity=".55">${range(26).map((k) => pine(6 + k * 16, 172 + (k % 3) * 3, 44 + (k * 13) % 20, 100 + k, ['#4d7a72', '#5f8d80', '#7fa796', '#a3c2ac'])).join('')}</g>` + mist(122, 66, .75)
    + `<g id="pn">${range(8).map((k) => pine(-4 + k * 17, 194 + (k % 2) * 4, 96 + (k * 17) % 40, 30 + k)).join('')}${range(8).map((k) => pine(284 + k * 17, 194 + (k % 2) * 4, 92 + (k * 19) % 44, 50 + k)).join('')}</g>`
    + water(196, '#b9d2cc', '#4a8c93', 'ld') + `<defs><clipPath id="lk"><rect y="196" width="400" height="120"/></clipPath></defs><g clip-path="url(#lk)">${reflect('pn', 196, .7, .5)}</g>` + mist(180, 34, .55)
    + land('M-4 264C60 236 110 250 150 290V420H-4ZM404 262C350 236 300 250 262 292V420H404Z', '#5f8f40', 'grass') + pine(44, 268, 218, 7) + pine(362, 266, 206, 9)
    + sampan(206, 236, .72, '#8a5a30') + hyd(98, 276, 22, 3) + hyd(148, 290, 24, 4) + hyd(40, 292, 22, 5) + hyd(310, 280, 22, 6) + hyd(262, 294, 22, 7) + hyd(366, 294, 24, 9));
}

// ---------- An Giang: hàng thốt nốt trên đồng nước nổi lúc hoàng hôn ----------
function anGiang() {
  return scene('', sky('dusk', 190, .55) + sun(214, 134, 24, 150) + land(ridge(168, 14, 5, 1), '#8c7a94') + land(ridge(180, 6, 8, 1), '#5e6a5c') + water(182, '#f4bd84', '#5c5a78', 'ag')
    + `<path d="M196 184H234L262 300H168Z" fill="#ffe7ac" fill-opacity=".45" filter="url(#b2)"/>`
    + `<g id="tn">${sugarPalm(88, 196, 146, 1.55, 3)}${sugarPalm(160, 190, 100, 1.05, 4)}${sugarPalm(286, 190, 112, 1.15, 5)}${sugarPalm(346, 198, 162, 1.6, 6)}${land('M-4 190C100 184 300 184 404 190V199H-4Z', '#38502c')}</g>` + `<defs><clipPath id="rf"><rect y="198" width="400" height="120"/></clipPath></defs><g clip-path="url(#rf)">${reflect('tn', 197, .72, .6)}</g>`
    + range(120).map((k) => { const r = rng(k + 5), y = 236 + r() * 70, s = (y - 200) / 60, x = r() * 400; return `<path d="M${f(x)} ${f(y)}q${f(-2 * s)} ${f(-9 * s)} ${f(-7 * s)} ${f(-13 * s)}M${f(x)} ${f(y)}q${f(s)} ${f(-11 * s)} ${f(4 * s)} ${f(-16 * s)}M${f(x)} ${f(y)}v${f(-15 * s)}" stroke="${['#4d7a35', '#6f9a44', '#a3b657'][k % 3]}" stroke-width="${f(1.4 * s)}" fill="none"/>`; }).join('')
    + sampan(214, 240, .95, '#4e3320') + person(196, 240, .9, '#5a2a4a') + `<path d="M172 214L150 252" stroke="#6a4a2a" stroke-width="2.4"/>`);
}

// ---------- Cần Thơ: chợ nổi Cái Răng ----------
function canTho() {
  const pile = (x, y, w, n, kind, s) => { const r = rng(s); let g = ''; for (let j = 0; j < n; j++) { const m = Math.max(1, Math.round(w / 15) - j); for (let k = 0; k < m; k++) { const a = x + (k - (m - 1) / 2) * 15 + (r() - .5) * 3, b = y - j * 10; g += kind === 'melon' ? `<ellipse cx="${f(a)}" cy="${f(b)}" rx="10" ry="8" fill="#2f7a34"/><path d="M${f(a - 8)} ${f(b)}q8-7 16 0M${f(a - 8)} ${f(b + 2)}q8 5 16 0" stroke="#8fca5c" stroke-width="1.6" fill="none"/><ellipse cx="${f(a - 3)}" cy="${f(b - 4)}" rx="3" ry="1.6" fill="#fff" fill-opacity=".5"/>`
    : kind === 'pine' ? `<path d="M${f(a - 2)} ${f(b - 8)}l-6-10M${f(a)} ${f(b - 8)}v-13M${f(a + 2)} ${f(b - 8)}l6-10" stroke="#4f8a3a" stroke-width="2.6"/><ellipse cx="${f(a)}" cy="${f(b)}" rx="7" ry="9" fill="#e2932a"/><path d="M${f(a - 6)} ${f(b - 3)}l12 7M${f(a - 6)} ${f(b + 3)}l12-7M${f(a - 4)} ${f(b - 7)}l9 6" stroke="#8a4d10" stroke-width="1.2"/>` : `<circle cx="${f(a)}" cy="${f(b)}" r="8" fill="${['#f28c1e', '#ffb03a', '#e2701a'][Math.floor(r() * 3)]}"/><circle cx="${f(a - 2.5)}" cy="${f(b - 3)}" r="2.4" fill="#fff" fill-opacity=".6"/>`; } } return g; };
  const ghe = (x, y, s, c, kind, k) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="34" rx="104" ry="7" fill="#04191a" fill-opacity=".5"/>${pile(-14, -4, 96, 4, kind, k)}<path d="M-108-16C-84 2 84 2 108-16C98 18 74 34 0 34S-98 18-108-16Z" fill="${c}"/><path d="M-108-16C-84 2 84 2 108-16C98 18 74 34 0 34S-98 18-108-16Z" fill="url(#ghs)"/><path d="M-108-16C-84 2 84 2 108-16" stroke="#e9bd86" stroke-width="4" fill="none"/><path d="M-98 4C-70 18 70 18 98 4" stroke="#000" stroke-opacity=".35" stroke-width="2" fill="none"/>${[-84, 84].map((q) => `<path d="M${q - 14} 2Q${q} -8 ${q + 14} 2Q${q} 14 ${q - 14} 2Z" fill="#fff"/><circle cx="${q}" cy="3" r="5" fill="#151515"/>`).join('')}</g>`;
  return scene(lin('ghs', [[0, '#fff', .18], [.4, '#000', 0], [1, '#000', .55]]),
    sky('gold', 160) + sun(306, 82, 13, 100) + range(12).map((k) => bush(k * 36, 142, 24, 20 + k, undefined, 200, .1)).join('') + range(7).map((k) => box(30 + k * 54, 130, 38, 24, ['#c9b08a', '#a9bcc0', '#d6c19a'][k % 3]) + `<path d="M${26 + k * 54} 131l8-12h30l8 12Z" fill="${['#9a5a3a', '#7a8a92', '#a86a44'][k % 3]}"/>` + box(38 + k * 54, 138, 8, 16, '#3a2a1c')).join('')
    + water(152, '#cdb48a', '#6b6a4a', 'ct') + `<g opacity=".95">${sampan(60, 178, .7, '#5a3b22', true)}${person(56, 178, .7, '#3a6a9a')}${sampan(342, 182, .75, '#5a3b22', true)}${person(338, 182, .7, '#a5312b')}</g>`
    + box(279, 84, 4, 110, '#a57f4a') + `<path d="M281 88h26" stroke="#a57f4a" stroke-width="2.4"/><ellipse cx="292" cy="104" rx="7" ry="9" fill="#e2932a"/><path d="M289 95l-4-9M292 95v-10M295 95l4-9" stroke="#4f8a3a" stroke-width="2.4"/><ellipse cx="306" cy="101" rx="7" ry="9" fill="#2f7a34"/>`
    + ghe(276, 206, .84, '#2f6b86', 'pine', 4) + person(334, 198, 1.3, '#8d2f63', -1) + ghe(134, 252, 1.12, '#a03a26', 'melon', 2) + person(206, 244, 1.75, '#2d5a9a', -1) + `<g transform="translate(332 284) scale(.6)">${pile(0, -4, 80, 3, 'cam', 3)}</g>` + sampan(332, 288, 1.05, '#7a4a26'));
}

// ---------- Phú Quốc: hoàng hôn, dừa nghiêng trên bãi biển ----------
function phuQuoc() {
  return scene('', sky('dusk', 190, .5) + sun(236, 134, 26, 160) + land('M-4 168C40 150 90 148 130 168Z', '#7a6a88') + shore(166, 224, '#f0b488', '#3f6f94', ['#f8dcab', '#c98f5a'])
    + `<path d="M216 168H258L276 220H200Z" fill="#fff0bd" fill-opacity=".6" filter="url(#b2)"/>` + `<g transform="translate(318 186)">${sampan(0, 0, .62, '#3a2a2a')}<path d="M0-6V-44L24-12Z" fill="#fff2dc"/><path d="M-3-6V-38L-18-12Z" fill="#e9c9a4"/></g>`
    + coco(58, 316, 150, 104, 1.6, 3) + coco(20, 312, 40, 66, 1.45, 5) + shadow(130, 292, 80, 8, .35) + coco(396, 320, 358, 128, 1.25, 8)
    + `<path d="M96 246Q168 290 226 254" stroke="#8d3a2c" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M96 243Q168 285 226 251" stroke="#f0d9b8" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M80 236L98 246M226 253L246 238" stroke="#5a3d28" stroke-width="2.4"/>` + trunk(250, 292, 248, 226, 7, 0));
}

// ---------- Hải Phòng: Nhà hát lớn, hoa phượng đỏ ----------
function haiPhong() {
  const RED = ['#e02718', '#ff5a36', '#ffd34d'], bw = (x, y, w, h) => `<path d="M${x - w / 2 - 3} ${y}V${y - h + w / 2}A${w / 2 + 3} ${w / 2 + 3} 0 0 1 ${x + w / 2 + 3} ${y - h + w / 2}V${y}Z" fill="#fff8e6"/><path d="M${x - w / 2} ${y}V${y - h + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${y - h + w / 2}V${y}Z" fill="url(#gl)"/><path d="M${x} ${y}V${y - h}M${x - w / 2} ${y - h * .45}H${x + w / 2}" stroke="#4d6a58" stroke-width="1.8"/>`;
  const canopy = (x, y, q, s) => { const r = rng(s); return bush(x, y, q, s, ['#234f28', '#33702f', '#4c8f3c', '#c22a18'], 260, .1) + range(Math.round(q * 2.3)).map(() => { const a = r() * 6.283, d = Math.sqrt(r()) * q; return [x + Math.cos(a) * d, y + Math.sin(a) * d * .85]; }).sort((a, b) => a[1] - b[1]).map(([a, b]) => flower(a, b, 5.5 + r() * 3, r() * 72, RED)).join(''); };
  return scene(lin('gl', [[0, '#8fb5c4'], [1, '#2c4b58']]) + lin('ylw', [[0, '#f4cf72'], [1, '#dba63f']]) + lin('hs', [[0, '#fff', .14], [.6, '#fff', 0], [1, '#301503', .3]], H),
    sky('day', 190) + box(66, 112, 268, 130, 'url(#ylw)', 'filter="url(#plaster)"') + `<path d="M58 112L84 82H316L342 112Z" fill="#7d8a90" filter="url(#grain)"/>`
    + box(130, 88, 140, 154, '#f2c963', 'filter="url(#plaster)"') + `<path d="M122 90Q200 34 278 90Z" fill="#fff4da"/><path d="M138 86Q200 46 262 86Z" fill="#e9b94f"/><circle cx="200" cy="72" r="10" fill="#fff"/><circle cx="200" cy="72" r="8" fill="#e7eff2"/><path d="M200 66V72L204 75" stroke="#2a2a2a" stroke-width="1.6" fill="none"/>`
    + box(118, 88, 164, 8, '#fffaf0') + box(118, 95, 164, 3, '#000', 'fill-opacity=".3"') + box(58, 110, 284, 7, '#fffaf0') + box(60, 166, 280, 7, '#fffaf0') + box(60, 172, 280, 3, '#000', 'fill-opacity=".28"')
    + [152, 200, 248].map((x) => bw(x, 160, 26, 52) + bw(x, 240, 30, 60)).join('') + [86, 114, 286, 314].map((x) => bw(x, 160, 14, 32) + bw(x, 238, 16, 46)).join('') + [131, 172, 220, 261].map((x) => pillar(x, 98, 8, 142, '#fff8e6')).join('') + [66, 98, 296, 327].map((x) => pillar(x, 116, 6, 126, '#fff4da')).join('') + box(66, 88, 268, 154, 'url(#hs)')
    + box(112, 240, 176, 5, '#efe6d2') + box(104, 245, 192, 5, '#dccfb4') + box(96, 250, 208, 6, '#c4b596') + `<path d="M-4 254H404V420H-4Z" fill="#b5aa9a" filter="url(#brickt)"/>` + flag(200, 18, 38, 22, 34)
    + trunk(26, 270, 34, 80, 17, 10, '#4d3626', '#9a7a5a') + `<path d="M34 130Q70 100 110 92" stroke="#4d3626" stroke-width="7" fill="none"/>` + canopy(20, 56, 58, 3) + canopy(92, 34, 46, 4) + canopy(4, 118, 34, 5) + canopy(382, 48, 54, 6) + canopy(322, 20, 36, 7) + canopy(402, 118, 30, 8)
    + range(40).map((k) => { const r = rng(k + 90); return flower(r() * 400, 262 + r() * 34, 4, r() * 72, RED); }).join('') + stander(166, 290, 1.15, '#fff', 1, '#e6e2ee') + stander(226, 291, 1.15, '#f4f0ff', -1, '#dcd6ea'));
}

// ---------- TP.HCM: chợ Bến Thành, Landmark 81 ----------
function hcm() {
  const tower = (x, base, w, h, c, s) => { const r = rng(s), n = Math.round(h / 6), m = Math.max(2, Math.round(w / 5)); return box(x, base - h, w, h, c) + range(n).map((j) => range(m).map((k) => (r() < .72 ? box(x + 1.4 + k * (w - 1.6) / m, base - h + 2 + j * 6, (w - 1.6) / m - 1.4, 3.6, r() < .2 ? '#ffe2a0' : '#f0f8ff', `fill-opacity="${f(.25 + r() * .5)}"`) : '')).join('')).join('') + box(x + w * .62, base - h, w * .38, h, '#0b1c30', 'fill-opacity=".28"'); };
  const L = [[30, 0], [30, 128], [25, 150], [19, 170], [13, 186], [8, 196]];
  const lm = range(5).map((k) => { const w = L[k + 1][0] * 1.06, h = L[k + 1][1], h0 = k ? L[k][1] - 4 : 0; return range(4).map((q) => box(316 - w + q * w / 2, 200 - h + (q % 2) * 6, w / 2 - .8, h - h0, ['#8fb6d0', '#b9d8ea', '#6f9cba', '#4f7d9c'][q])).join('') + range(Math.floor((h - h0) / 5)).map((j) => box(316 - w, 200 - h + 6 + j * 5, w * 2, .9, '#e9f6ff', 'fill-opacity=".5"')).join(''); }).join('') + `<path d="M316 6V-20" stroke="#c9dbe6" stroke-width="2.6"/>`;
  const arch = (x) => `<path d="M${x - 8} 236V206A8 8 0 0 1 ${x + 8} 206V236Z" fill="#4a3322"/><path d="M${x - 8} 236V206A8 8 0 0 1 ${x + 8} 206" stroke="#fff6e0" stroke-width="2" fill="none"/>`;
  return scene(lin('bt', [[0, '#f6e2b0'], [1, '#e0bf7c']]),
    sky('gold', 200) + tower(16, 200, 30, 92, '#8aa5ba', 1) + tower(52, 200, 24, 122, '#9fb4c4', 2) + tower(84, 200, 30, 76, '#7f9bb2', 3) + tower(236, 200, 28, 108, '#8fa8bc', 4) + tower(360, 200, 30, 96, '#93abbe', 5) + `<g transform="translate(0 24) scale(1 .88)">${lm}</g>`
    + range(9).map((k) => bush(10 + k * 48, 194, 18, 60 + k, undefined, 160, .11)).join('')
    + box(20, 184, 360, 54, 'url(#bt)', 'filter="url(#plaster)"') + roof({ x: 92, y0: 160, h0: 66, y1: 188, h1: 80, cols: 28, rows: 5, lift: 0, ex: 1, tones: ['#b5492f', '#a03d26', '#c65c3e', '#8f3a24'], cap: '#e8b393' }) + roof({ x: 308, y0: 160, h0: 66, y1: 188, h1: 80, cols: 28, rows: 5, lift: 0, ex: 1, tones: ['#b5492f', '#a03d26', '#c65c3e', '#8f3a24'], cap: '#e8b393' })
    + [36, 62, 88, 114, 286, 312, 338, 364].map(arch).join('') + box(20, 190, 360, 4, '#fff6e0')
    + box(146, 160, 108, 80, 'url(#bt)', 'filter="url(#plaster)"') + box(140, 156, 120, 7, '#fff6e0') + box(140, 163, 120, 3, '#000', 'fill-opacity=".3"') + [160, 240].map((x) => arch(x)).join('') + `<path d="M178 240V196A22 22 0 0 1 222 196V240Z" fill="#3a2618"/><path d="M178 240V196A22 22 0 0 1 222 196V240" stroke="#fff6e0" stroke-width="3.4" fill="none"/>`
    + `<path d="M168 158L174 84H226L232 158Z" fill="url(#bt)" filter="url(#plaster)"/><path d="M206 84H226L232 158H210Z" fill="#40200a" fill-opacity=".2"/>` + box(170, 80, 60, 6, '#fff6e0') + box(166, 136, 68, 5, '#fff6e0') + range(4).map((k) => box(181 + k * 11, 142, 6, 12, '#6b4a2c')).join('') + roof({ x: 200, y0: 54, h0: 8, y1: 80, h1: 40, cols: 14, rows: 5, lift: 2, ex: 1, tones: ['#b5492f', '#a03d26', '#c65c3e'], cap: '#e8b393' })
    + `<path d="M200 54V34" stroke="#6b4a2c" stroke-width="2.4"/><circle cx="200" cy="111" r="21" fill="#7a5a34"/><circle cx="200" cy="111" r="18.5" fill="#fffdf4"/>${range(12).map((k) => `<path d="M200 95v${k % 3 ? 2.6 : 5}" stroke="#2a1c10" stroke-width="${k % 3 ? 1.4 : 2.4}" transform="rotate(${k * 30} 200 111)"/>`).join('')}<path d="M200 111V98M200 111L210 116" stroke="#1a1008" stroke-width="2.8" stroke-linecap="round"/>`
    + box(0, 238, 400, 8, '#d9cdb8') + `<path d="M-4 246H404V420H-4Z" fill="#6f7276" filter="url(#asphalt)"/>` + range(8).map((k) => box(10 + k * 54, 270, 30, 4, '#f2efe6')).join('') + xeMay(76, 288, 1.2, '#d8362c') + xeMay(320, 286, 1.2, '#1f7fd0', -1)
    + `<g transform="translate(200 288)">${shadow(0, 2, 40, 5, .5)}<path d="M-30-10Q-30-22-14-22H8Q14-22 18-14L30-12Q34-10 34-2H-32Z" fill="#2f9e57"/><path d="M-24-14Q-22-20-14-20H-6V-13ZM-3-20H7Q11-20 14-13H-3Z" fill="#d5edf6"/>${[-18, 20].map((x) => `<circle cx="${x}" cy="-1" r="7" fill="#1b1b1b"/><circle cx="${x}" cy="-1" r="3" fill="#b9c0c4"/>`).join('')}</g>`);
}
const xeMay = (x, y, s, c, d = 1) => `<g transform="translate(${x} ${y}) scale(${s * d} ${s})">${shadow(0, 2, 22, 4, .5)}<path d="M-8-26Q-10-12-4-10L6-10L8-24Q0-32-8-26Z" fill="#35506b"/><circle cx="0" cy="-34" r="6.4" fill="${c}"/><path d="M-6-32h11" stroke="#e8b48c" stroke-width="4"/><path d="M-16-10H8L14-22L18-20L14-4H-14Z" fill="${c}"/><path d="M2-22L14-20" stroke="#35506b" stroke-width="4" stroke-linecap="round"/>${[-13, 15].map((q) => `<circle cx="${q}" cy="-1" r="6.6" fill="#1b1b1b"/><circle cx="${q}" cy="-1" r="3" fill="#b9c0c4"/>`).join('')}</g>`;

// ---------- Cơ hội: phong lì xì và đồng xu may mắn trên lụa đỏ ----------
const coin = (x, y, r, tilt = 0) => `<g transform="translate(${x} ${y}) rotate(${tilt})"><circle cx="${r * .07}" cy="${r * .12}" r="${r}" fill="#6e4608"/><circle r="${r}" fill="url(#cn)"/><circle r="${r * .86}" fill="none" stroke="#8d5f0e" stroke-width="${r * .05}"/><circle r="${r * .82}" fill="none" stroke="#fff3bd" stroke-width="${r * .03}"/><path d="M${-r * .24} ${-r * .24}H${r * .24}V${r * .24}H${-r * .24}Z" fill="#7a1a12" stroke="#8d5f0e" stroke-width="${r * .06}"/>${range(4).map((k) => `<path d="M0 ${-r * .7}q${r * .16} ${r * .14} 0 ${r * .28}q${-r * .16} ${-r * .14} 0 ${-r * .28}Z" fill="#9a6a12" transform="rotate(${k * 90})"/>`).join('')}</g>`;
const GOLD = `<radialGradient id="cn" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff6cf"/><stop offset=".4" stop-color="#f3c74a"/><stop offset="1" stop-color="#a86f10"/></radialGradient>`;
function coHoi() {
  const env = (x, y, rot, s) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><rect x="-58" y="-82" width="124" height="176" rx="7" fill="#1a0402" fill-opacity=".5" filter="url(#b2)"/><rect x="-62" y="-90" width="124" height="176" rx="7" fill="url(#ev)" filter="url(#sandf)"/><rect x="-55" y="-83" width="110" height="162" rx="4" fill="none" stroke="#f3c75a" stroke-width="2.4"/><path d="M-62-84Q-62-90-55-90H55Q62-90 62-84L6-42Q0-38-6-42Z" fill="#c21d17"/><path d="M-62-84L-6-42Q0-38 6-42L62-84" stroke="#f3c75a" stroke-width="2.6" fill="none"/><path d="M-62-82L-6-39Q0-35 6-39L62-82" stroke="#3a0604" stroke-opacity=".5" stroke-width="3" fill="none"/>${[[-55, 79, 0], [55, 79, -90], [-55, -20, 90], [55, -20, 180]].slice(0, 2).map(([a, b, q]) => `<g transform="translate(${a} ${b}) rotate(${q})" stroke="#f3c75a" stroke-width="2" fill="none"><path d="M4-26V-4H26M4-18H18V-4M10-26V-10H26"/></g>`).join('')}</g>`;
  return scene(GOLD + lin('ev', [[0, '#ee3b2c'], [1, '#b3130f']], 'x1="0" y1="0" x2="1" y2="1"') + `<radialGradient id="slk" cx=".5" cy=".45" r=".8"><stop offset="0" stop-color="#f7dfa6"/><stop offset="1" stop-color="#d39a3c"/></radialGradient>`,
    `<rect width="400" height="300" fill="url(#slk)" filter="url(#silk)"/>` + env(120, 160, -20, .92) + env(284, 160, 18, .92) + env(200, 152, 0, 1.14)
    + `<circle cx="204" cy="184" r="50" fill="#1a0402" fill-opacity=".45" filter="url(#b2)"/><circle cx="200" cy="178" r="49" fill="url(#cn)"/><circle cx="200" cy="178" r="42" fill="none" stroke="#8d5f0e" stroke-width="2.6"/>${range(36).map((k) => `<path d="M200 130v5" stroke="#8d5f0e" stroke-width="1.6" transform="rotate(${k * 10} 200 178)"/>`).join('')}`
    + `<text x="202" y="206" text-anchor="middle" font-size="76" font-weight="900" font-family="Georgia, serif" fill="#6b0d08" fill-opacity=".5">?</text><text x="200" y="203" text-anchor="middle" font-size="76" font-weight="900" font-family="Georgia, serif" fill="#c21d17">?</text>`
    + shadow(62, 274, 40, 7, .4) + coin(48, 252, 25, 12) + coin(90, 268, 23, -18) + shadow(338, 274, 40, 7, .4) + coin(350, 250, 26, -10) + coin(310, 270, 22, 24)
    + blossomBranch(-10, 14, .5, 62, 6, 12, ['#ffd23f', '#ffe27a', '#b5530c'], 9, 1) + blossomBranch(410, 10, 2.6, 62, 6, 16, ['#ffd23f', '#ffe27a', '#b5530c'], 9, 1));
}

// ---------- Thuế: tờ khai đóng dấu đỏ, chồng xu, máy tính ----------
function thue() {
  const stack = (x, y, n, w) => shadow(x + 10, y + 6, w * 1.2, 9, .5) + range(n).map((k) => { const b = y - k * 9, d = Math.sin(k * 2.7) * 2.4; return `<path d="M${f(x - w + d)} ${b - 5}V${b + 3}A${w} ${w * .34} 0 0 0 ${f(x + w + d)} ${b + 3}V${b - 5}Z" fill="url(#edge)"/>${range(15).map((q) => `<path d="M${f(x + d - w * Math.cos((q + .5) / 15 * 3.1416))} ${f(b - 4 + w * .34 * Math.sin((q + .5) / 15 * 3.1416))}v7" stroke="#7a4f08" stroke-opacity=".6" stroke-width="1"/>`).join('')}<ellipse cx="${f(x + d)}" cy="${b - 5}" rx="${w}" ry="${f(w * .34)}" fill="url(#cn)"/><ellipse cx="${f(x + d)}" cy="${b - 5}" rx="${f(w * .8)}" ry="${f(w * .26)}" fill="none" stroke="#8d5f0e" stroke-width="1.6"/>`; }).join('');
  return scene(GOLD + lin('edge', [[0, '#ffe48c'], [.35, '#d9a029'], [1, '#7a4f08']], H) + lin('tb', [[0, '#8a5530'], [1, '#5c3419']]) + lin('pp', [[0, '#fffefa'], [1, '#e9e2d0']], 'x1="0" y1="0" x2="1" y2="1"') + lin('kt', [[0, '#4b5560'], [1, '#262c33']]),
    `<rect width="400" height="300" fill="url(#tb)" filter="url(#woodt)"/>` + range(4).map((k) => box(0, 40 + k * 76, 400, 2, '#2a1408', 'fill-opacity=".6"')).join('')
    + `<g transform="translate(222 146) rotate(7)"><rect x="-104" y="-126" width="216" height="268" fill="#120702" fill-opacity=".5" filter="url(#b2)"/><rect x="-108" y="-132" width="212" height="264" fill="url(#pp)"/><text x="-2" y="-98" text-anchor="middle" font-size="21" font-weight="800" font-family="Georgia, serif" fill="#2a2a2e">TỜ KHAI THUẾ</text><path d="M-60-88H56" stroke="#2a2a2e" stroke-width="1.6"/>${range(9).map((k) => `<path d="M-92 ${-64 + k * 20}H${k % 3 === 2 ? 20 : 34}" stroke="#8f8b80" stroke-width="3"/><path d="M52 ${-64 + k * 20}H88" stroke="#5b6b86" stroke-width="3.4"/><path d="M-96 ${-54 + k * 20}H92" stroke="#c9c1ac" stroke-width="1"/>`).join('')}</g>`
    + `<g transform="translate(262 172) rotate(-15)" opacity=".92"><rect x="-84" y="-38" width="168" height="76" rx="9" fill="#fff" fill-opacity=".25" stroke="#cf1c17" stroke-width="7"/><rect x="-75" y="-29" width="150" height="58" rx="5" fill="none" stroke="#cf1c17" stroke-width="2.6"/><text y="18" text-anchor="middle" font-size="42" font-weight="900" font-family="Segoe UI, Tahoma, sans-serif" letter-spacing="2" fill="#cf1c17">THUẾ</text></g>`
    + stack(64, 176, 6, 34) + stack(116, 224, 11, 38) + stack(44, 258, 5, 36)
    + `<g transform="translate(346 262) rotate(-9)"><rect x="-42" y="-52" width="92" height="120" rx="8" fill="#120702" fill-opacity=".5" filter="url(#b2)"/><rect x="-46" y="-56" width="92" height="120" rx="8" fill="url(#kt)"/><rect x="-38" y="-48" width="76" height="24" rx="3" fill="#b9cda6"/><text x="33" y="-29" text-anchor="end" font-size="19" font-weight="700" font-family="Consolas, monospace" fill="#1c2a16">10%</text>${range(12).map((k) => `<rect x="${-38 + (k % 4) * 20}" y="${-16 + Math.floor(k / 4) * 18}" width="16" height="13" rx="3" fill="${k % 4 === 3 ? '#e08a2c' : '#e6e9ec'}"/>`).join('')}</g>`);
}

// ================= 4 ô góc: mặt đất nhìn từ trên xuống, hình đứng đặt lên trên =================
function xuatPhat() {
  const c = 25, sq = (x, y) => box(x, y, c, c, (x + y) / c % 2 ? '#1c1c1e' : '#f7f4ec');
  return square('', `<rect width="400" height="400" fill="#74787c" filter="url(#asphalt)"/>` + range(16).map((j) => [300, 325, 350].map((x) => sq(x, j * c)).join('')).join('') + `<rect x="300" width="75" height="400" fill="#8b8880" fill-opacity=".14"/>`
    + `<path d="M264 158H150V104L38 200L150 296V242H264Z" fill="#000" fill-opacity=".3" transform="translate(4 5)"/><path d="M264 158H150V104L38 200L150 296V242H264Z" fill="#fffdf2" stroke="#e8c04a" stroke-width="8" stroke-linejoin="round" filter="url(#sandf)"/>`
    + box(0, 0, 400, 14, '#d8362c') + range(8).map((k) => box(k * 50, 0, 25, 14, '#fff')).join('') + box(0, 386, 400, 14, '#d8362c') + range(8).map((k) => box(k * 50, 386, 25, 14, '#fff')).join(''));
}
function daoHoang() {
  const blob = (R, s) => { const r = rng(s), a = range(3).map(() => r() * 6.283); return `M${range(60).map((k) => { const t = k / 60 * 6.283, q = R * (1 + .07 * Math.sin(t * 3 + a[0]) + .04 * Math.sin(t * 5 + a[1])); return `${f(200 + Math.cos(t) * q)} ${f(200 + Math.sin(t) * q)}`; }).join('L')}Z`; };
  const rock = (x, y, s) => shadow(x + 5, y + 6, s * 1.1, s * .7, .4) + `<path d="M${x - s} ${y + s * .4}Q${x - s} ${y - s * .6} ${x - s * .1} ${y - s * .8}Q${x + s * .9} ${y - s * .6} ${x + s} ${y + s * .3}Q${x} ${y + s * .9} ${x - s} ${y + s * .4}Z" fill="#a8a294" filter="url(#rock)"/>`;
  return square(lin('dp', [[0, '#2aa3bd'], [1, '#0b5f80']], 'x1="0" y1="0" x2="1" y2="1"') + `<radialGradient id="snd" cx=".4" cy=".38"><stop offset="0" stop-color="#fbeabd"/><stop offset="1" stop-color="#dcb676"/></radialGradient>`,
    `<rect width="400" height="400" fill="url(#dp)" filter="url(#rip-c)"/><path d="${blob(178, 4)}" fill="#57c9cc" fill-opacity=".75" filter="url(#b6)"/><path d="${blob(152, 5)}" fill="#a5ebe0" fill-opacity=".8" filter="url(#b6)"/><path d="${blob(137, 5)}" fill="none" stroke="#fff" stroke-width="9" stroke-opacity=".9" filter="url(#b1)"/><path d="${blob(128, 5)}" fill="#b98d54"/><path d="${blob(122, 5)}" fill="url(#snd)" filter="url(#sandf)"/>`
    + rock(290, 118, 22) + rock(318, 146, 14) + rock(98, 268, 18) + bush(140, 130, 26, 4, undefined, 200, .11) + `<g transform="translate(214 292)" stroke-linecap="round"><path d="M-40 8L40-6M-34-10L36 12" stroke="#5f3c1e" stroke-width="9"/><path d="M-40 6L40-8M-34-12L36 10" stroke="#a9794a" stroke-width="3"/></g>`
    + `<text x="96" y="226" font-size="44" font-weight="800" font-family="Arial, sans-serif" letter-spacing="3" fill="#9c6a33" fill-opacity=".85">SOS</text>`);
}
function leHoi() {
  const r = rng(8), n = 12, T = ['#b9603f', '#a95336', '#c87150', '#9c4a30'];
  return square(`<radialGradient id="lh"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".55"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>`,
    `<rect width="400" height="400" fill="#5a2a1a"/><g filter="url(#brickt)">${range(n * n).map((k) => box((k % n) * 33.4 + 1, Math.floor(k / n) * 33.4 + 1, 31.4, 31.4, T[Math.floor(r() * 4)])).join('')}</g>`
    + `<circle cx="204" cy="206" r="158" fill="#000" fill-opacity=".35" filter="url(#b2)"/><circle cx="200" cy="200" r="156" fill="#c42a1f" filter="url(#sandf)"/><circle cx="200" cy="200" r="148" fill="none" stroke="#f0c04e" stroke-width="6"/><circle cx="200" cy="200" r="112" fill="none" stroke="#f0c04e" stroke-width="3"/><circle cx="200" cy="200" r="72" fill="none" stroke="#f0c04e" stroke-width="4"/>`
    + range(24).map((k) => `<path d="M200 60q11 14 0 24q-11-10 0-24Z" fill="#f0c04e" transform="rotate(${k * 15} 200 200)"/><circle cx="200" cy="106" r="5" fill="#f0c04e" transform="rotate(${k * 15 + 7.5} 200 200)"/>`).join('') + `<polygon points="${range(28).map((k) => { const a = k / 28 * 6.283, q = k % 2 ? 24 : 62; return `${f(200 + Math.cos(a) * q)},${f(200 + Math.sin(a) * q)}`; }).join(' ')}" fill="#f0c04e"/><circle cx="200" cy="200" r="13" fill="#c42a1f"/>`
    + `<rect width="400" height="400" fill="url(#lh)"/>` + range(46).map((k) => { const x = r() * 400, y = r() * 400; return k % 3 ? `<ellipse cx="${f(x)}" cy="${f(y)}" rx="7" ry="4.4" fill="#ffb3cb" transform="rotate(${Math.round(r() * 180)} ${f(x)} ${f(y)})"/>` : box(x, y, 9, 5, ['#ffd23f', '#4fc3f7', '#7ed957'][k % 9 / 3 | 0], `transform="rotate(${Math.round(r() * 180)} ${f(x)} ${f(y)})"`); }).join(''));
}
function sanBay() {
  const den = (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="#ffe27a" fill-opacity=".45"/><circle cx="${x}" cy="${y}" r="4" fill="#fffbe0"/>`;
  return square('', `<rect width="400" height="400" fill="#7da54c" filter="url(#grass)"/>` + box(84, 0, 232, 400, '#5f6468', 'filter="url(#asphalt)"') + box(92, 0, 5, 400, '#f7f4ec') + box(303, 0, 5, 400, '#f7f4ec')
    + range(4).map((k) => box(195, 24 + k * 74, 10, 46, '#f7f4ec')).join('') + range(8).map((k) => box(112 + k * 23.4, 330, 13, 52, '#f7f4ec')).join('') + `<path d="M150 0Q146 160 158 400M246 0Q252 200 240 400" stroke="#26282a" stroke-opacity=".28" stroke-width="16" fill="none" filter="url(#b2)"/>`
    + range(6).map((k) => den(72, 30 + k * 68) + den(328, 30 + k * 68)).join('') + `<g transform="translate(362 330)"><path d="M0 20V-34" stroke="#e9ecee" stroke-width="5"/><path d="M0-34L-34-22V-10L0-16Z" fill="#f0682a"/><path d="M-12-30L-23-26V-12L-12-14Z" fill="#fff"/></g>`);
}


export const O = {
  0: xuatPhat, 8: daoHoang, 16: leHoi, 24: sanBay, 12: coHoi, 30: thue,
  1: haGiang, 2: caoBang, 3: langSon, 4: traCo, 5: dienBien, 6: sonLa, 7: ninhBinh, 9: thanhHoa, 10: ngheAn, 11: hue, 13: quangNam, 14: myKhe, 15: quangNgai,
  17: binhDinh, 18: muiNe, 19: khanhHoa, 21: lamDong, 22: anGiang, 23: canTho, 25: phuQuoc, 26: quangNinh, 27: haiPhong, 29: haNoi, 31: hcm,
};
