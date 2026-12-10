// Hình 3D đứng trên ô, kiểu chibi bóng bẩy (ANam chốt): nhà phố Việt 1–4 tầng, Khách sạn, khu nghỉ bãi biển, biểu tượng ô góc, cờ, vương miện.
// Tất cả là chuỗi SVG ghép từ số và màu cố định (không chứa dữ liệu người chơi); màu chủ ô lấy từ biến CSS --own.
//
// Nhà / khu nghỉ vẽ isometric trong khung viewBox "-52 -122 104 154", tâm ô ở (0,0): iso(u, v, h) với u, v ∈ [-1, 1], h = độ cao (px).
// Mặt tường vẽ phẳng 2D rồi "dán" lên mặt nghiêng bằng ma trận: 1 đơn vị x = 1/50 ô theo trục, y = chiều cao (âm là lên trên).
//   planeL: mặt trước-trái (v = const, chạy theo u) · planeR: mặt trước-phải (u = const, chạy theo -v) · planeT: mặt nằm ngang.

const iso = (u, v, h) => [(u - v) * 25, (u + v) * 14.5 - h];
const P = (pts) => pts.map((p) => iso(...p).map((n) => n.toFixed(1)).join(',')).join(' ');
const OUT = 'stroke="#2b2118" stroke-width="1.1" stroke-linejoin="round"';
const LINE = 'vector-effect="non-scaling-stroke"';
const poly = (pts, fill, extra = OUT) => `<polygon points="${P(pts)}" fill="${fill}" ${extra}/>`;
const at = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const planeL = (u0, v, h0, s) => `<g transform="matrix(.5 .29 0 1 ${at(iso(u0, v, h0))})">${s}</g>`;
const planeR = (u, v1, h0, s) => `<g transform="matrix(.5 -.29 0 1 ${at(iso(u, v1, h0))})">${s}</g>`;
const planeT = (u0, v0, h, s) => `<g transform="matrix(.5 .29 -.5 .29 ${at(iso(u0, v0, h))})">${s}</g>`;
const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const ink = (w = 1) => `stroke="#2b2118" stroke-width="${w}" ${LINE} stroke-linejoin="round"`;

// Màu chuyển dùng chung: gắn vào trang 1 lần (main.js).
export const SPRITE_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="bd-lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".08"/></linearGradient>
<linearGradient id="bd-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".14"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
<linearGradient id="bd-gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="bd-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3f6ff"/><stop offset=".45" stop-color="#8fd0f5"/><stop offset="1" stop-color="#3f8fd0"/></linearGradient>
<linearGradient id="bd-tower" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8e2ff"/><stop offset="1" stop-color="#2c79b8"/></linearGradient>
<linearGradient id="bd-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9aa5ad"/><stop offset=".35" stop-color="#f4f7f9"/><stop offset="1" stop-color="#8a959d"/></linearGradient>
<linearGradient id="bd-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c58a50"/><stop offset="1" stop-color="#8a5a2e"/></linearGradient>
<linearGradient id="bd-thatch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2d58a"/><stop offset="1" stop-color="#b98d42"/></linearGradient>
<linearGradient id="bd-water" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9df0ff"/><stop offset="1" stop-color="#1e9bd7"/></linearGradient>
<linearGradient id="bd-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffd23f"/><stop offset="1" stop-color="#d18a00"/></linearGradient>
<linearGradient id="bd-sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe8a8"/><stop offset="1" stop-color="#e2b866"/></linearGradient>
<linearGradient id="bd-red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b6b"/><stop offset="1" stop-color="#c92a2a"/></linearGradient>
<linearGradient id="bd-leaf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#69db7c"/><stop offset="1" stop-color="#2b8a3e"/></linearGradient>
</defs></svg>`;

// ---------- Chi tiết mặt tiền (2D, trước khi dán lên mặt tường) ----------
// Cửa sổ có khung trắng, kính bóng, chấn song, 2 cánh cửa chớp xanh (rất "nhà phố Việt"), bậu cửa.
function windowAt(x, y, w, h, shutter = true) {
  const sw = w * 0.32;
  return (shutter ? rect(x - sw, y, sw, h, '#2f9e6e', ink(.6)) + rect(x + w, y, sw, h, '#2f9e6e', ink(.6))
      + [0.25, 0.5, 0.75].map((f) => `<path d="M${x - sw} ${y + h * f}h${sw}M${x + w} ${y + h * f}h${sw}" stroke="#1d6b49" stroke-width=".5" ${LINE}/>`).join('') : '')
    + rect(x, y, w, h, '#fff', ink(.7)) + rect(x + w * 0.12, y + h * 0.12, w * 0.76, h * 0.76, 'url(#bd-glass)')
    + `<path d="M${x + w / 2} ${y + h * 0.12}v${h * 0.76}M${x + w * 0.12} ${y + h / 2}h${w * 0.76}" stroke="#fff" stroke-width=".7" ${LINE}/>`
    + `<path d="M${x + w * 0.2} ${y + h * 0.7}l${w * 0.25} ${-h * 0.45}" stroke="#fff" stroke-width=".9" stroke-opacity=".8" ${LINE}/>`
    + rect(x - 1, y + h, w + 2, 1.4, '#f1f3f5', ink(.5));
}
const door = (x, w, h) => rect(x, -h, w, h, 'url(#bd-wood)', ink(.8)) + `<path d="M${x + w / 2} ${-h}v${h}" stroke="#5a3a1c" stroke-width=".7" ${LINE}/>`
  + rect(x + w * 0.12, -h * 0.85, w * 0.26, h * 0.3, '#8fd0f5') + rect(x + w * 0.62, -h * 0.85, w * 0.26, h * 0.3, '#8fd0f5')
  + `<circle cx="${x + w / 2 - 1.4}" cy="${-h * 0.45}" r=".7" fill="#ffd23f"/><circle cx="${x + w / 2 + 1.4}" cy="${-h * 0.45}" r=".7" fill="#ffd23f"/>`;
// Cửa cuốn kim loại + biển hiệu màu chủ ở tầng trệt (nhà mặt phố buôn bán).
const shopfront = (x, w, h) => rect(x, -h * 0.72, w, h * 0.72, '#ced4da', ink(.7))
  + Array.from({ length: 6 }, (_, k) => `<path d="M${x} ${-h * 0.72 + (k + 1) * h * 0.1}h${w}" stroke="#868e96" stroke-width=".5" ${LINE}/>`).join('')
  + rect(x - 1.5, -h * 0.98, w + 3, h * 0.24, 'var(--own)', ink(.8)) + rect(x - 1.5, -h * 0.98, w + 3, h * 0.08, '#fff', 'fill-opacity=".35"')
  + [0.18, 0.34, 0.5, 0.66, 0.82].map((f) => `<rect x="${x + w * f - 1.4}" y="${-h * 0.92}" width="2.8" height="${h * 0.1}" rx=".6" fill="#fff" fill-opacity=".9"/>`).join('');
// Lan can ban công: thanh ngang màu chủ, song trắng; chậu hoa giấy hồng rủ xuống.
const railing = (x, y, w) => rect(x, y - 5, w, 1.4, 'var(--own)', ink(.6))
  + ((n) => Array.from({ length: n }, (_, k) => `<path d="M${x + (k + .5) * w / n} ${y - 3.6}v3.6" stroke="#fff" stroke-width=".9" ${LINE}/>`).join(''))(Math.max(3, Math.round(w / 4)))
  + `<path d="M${x} ${y}h${w}" stroke="#2b2118" stroke-width=".8" ${LINE}/>`;
const bougainvillea = (x, y, n = 7) => Array.from({ length: n }, (_, k) => `<circle cx="${x + (k % 4) * 2.4 - 3}" cy="${y + Math.floor(k / 4) * 2.2 + (k % 2)}" r="1.5" fill="${k % 3 ? '#e64980' : '#f783ac'}"/>`).join('')
  + `<circle cx="${x - 2}" cy="${y - 1}" r="1.2" fill="#40c057"/><circle cx="${x + 4}" cy="${y + 2}" r="1.1" fill="#40c057"/>`;
const pot = (x, y) => `<path d="M${x - 2.2} ${y - 3}h4.4l-.8 3h-2.8Z" fill="#d9480f" ${ink(.5)}/><circle cx="${x}" cy="${y - 5}" r="2.6" fill="url(#bd-leaf)" ${ink(.5)}/><circle cx="${x - .8}" cy="${y - 5.8}" r=".8" fill="#fff" fill-opacity=".5"/>`;

// Khối tường: mặt trước (planeL) + mặt bên (planeR), mỗi mặt có lớp sáng / tối; `front`, `side` là chi tiết 2D vẽ thêm.
function walls(u0, v0, u1, v1, h0, h1, wall, front = '', side = '') {
  const H = h1 - h0, W = (u1 - u0) * 50, D = (v1 - v0) * 50;
  return planeL(u0, v1, h0, rect(0, -H, W, H, wall) + front + rect(0, -H, W, H, 'url(#bd-lit)') + rect(0, -H, W, H, 'none', ink(1.1)))
    + planeR(u1, v1, h0, rect(0, -H, D, H, wall) + rect(0, -H, D, H, 'url(#bd-shade)') + side + rect(0, -H, D, H, 'none', ink(1.1)));
}
// Mái bằng có tường chắn mái + bồn nước inox (đặc trưng nhà phố Việt).
function flatRoof(u0, v0, u1, v1, h, wall, extra = '') {
  const p = 3;
  return poly([[u0, v0, h], [u1, v0, h], [u1, v1, h], [u0, v1, h]], '#e9ecef')
    + extra
    + walls(u0, v0, u1, v1, h, h + p, wall)
    + poly([[u0, v0, h + p], [u1, v0, h + p], [u1, v1, h + p], [u0, v1, h + p]], 'none', OUT);
}
function tank(u, v, h) {
  const [x, y] = iso(u, v, h);
  return `<g transform="translate(${at([x, y])})"><ellipse cx="0" cy="0" rx="5.4" ry="2.6" fill="#000" fill-opacity=".2"/>`
    + `<path d="M-4.6 -1 V-11 A4.6 2.2 0 0 1 4.6 -11 V-1 A4.6 2.2 0 0 1 -4.6 -1Z" fill="url(#bd-steel)" ${ink(.8)}/>`
    + `<ellipse cx="0" cy="-11" rx="4.6" ry="2.2" fill="#f1f3f5" ${ink(.7)}/><ellipse cx="0" cy="-11.4" rx="1.6" ry=".8" fill="#adb5bd"/>`
    + `<path d="M-4.6 -6h9.2" stroke="#868e96" stroke-width=".5" ${LINE}/><rect x="-3" y="-1.6" width="1" height="2.6" fill="#495057"/><rect x="2" y="-1.6" width="1" height="2.6" fill="#495057"/></g>`;
}
// Mái ngói 2 mái (nóc chạy theo u) màu chủ, có hàng ngói và lớp bóng.
function gableRoof(u0, v0, u1, v1, w, rise, wall) {
  const o = 0.07, a = u0 - o, b = u1 + o, f = v1 + o, k = v0 - o, t = w + rise;
  const rows = [0.25, 0.5, 0.75].map((s) => { const v = f + (0 - f) * s, h = w + rise * s; return `<path d="M${P([[a, v, h]])}L${P([[b, v, h]])}" stroke="#000" stroke-opacity=".25" stroke-width=".8" ${LINE}/>`; }).join('');
  return poly([[a, k, w], [b, k, w], [b, 0, t], [a, 0, t]], 'var(--own)') + poly([[a, k, w], [b, k, w], [b, 0, t], [a, 0, t]], '#000', 'fill-opacity=".28"')
    + planeR(u1, v1, w, `<path d="M0 0 L${(v1 - v0) * 25} ${-rise} L${(v1 - v0) * 50} 0Z" fill="${wall}"/><path d="M0 0 L${(v1 - v0) * 25} ${-rise} L${(v1 - v0) * 50} 0Z" fill="url(#bd-shade)" ${ink(1.1)}/>`
      + `<circle cx="${(v1 - v0) * 25}" cy="${-rise * 0.4}" r="2.2" fill="url(#bd-glass)" ${ink(.6)}/>`)
    + poly([[a, f, w], [b, f, w], [b, 0, t], [a, 0, t]], 'var(--own)') + rows
    + `<polygon points="${P([[a, f, w], [b, f, w], [b, 0, t], [a, 0, t]])}" fill="url(#bd-gloss)"/>`
    + `<path d="M${P([[a, 0, t]])}L${P([[b, 0, t]])}" stroke="#2b2118" stroke-width="2.2" stroke-linecap="round"/><path d="M${P([[a, 0, t]])}L${P([[b, 0, t]])}" stroke="var(--own)" stroke-width="1.2" stroke-linecap="round"/>`;
}
// Mái Thái (4 mái) màu chủ cho nhà 4 tầng.
function hipRoof(u0, v0, u1, v1, w, rise) {
  const o = 0.08, a = u0 - o, b = u1 + o, f = v1 + o, k = v0 - o, t = w + rise, ia = (a + b) / 2 - (b - a) * 0.18, ib = (a + b) / 2 + (b - a) * 0.18;
  const R1 = [ia, 0, t], R2 = [ib, 0, t];
  return poly([[a, k, w], [b, k, w], R2, R1], 'var(--own)') + poly([[a, k, w], [b, k, w], R2, R1], '#000', 'fill-opacity=".3"')
    + poly([[a, f, w], [a, k, w], R1], 'var(--own)') + poly([[a, f, w], [a, k, w], R1], '#000', 'fill-opacity=".18"')
    + poly([[b, f, w], [b, k, w], R2], 'var(--own)') + poly([[b, f, w], [b, k, w], R2], '#000', 'fill-opacity=".22"')
    + poly([[a, f, w], [b, f, w], R2, R1], 'var(--own)') + `<polygon points="${P([[a, f, w], [b, f, w], R2, R1])}" fill="url(#bd-gloss)"/>`
    + [0.3, 0.6].map((s) => `<path d="M${P([[a + (ia - a) * s, f * (1 - s), w + rise * s]])}L${P([[b + (ib - b) * s, f * (1 - s), w + rise * s]])}" stroke="#000" stroke-opacity=".25" stroke-width=".8" ${LINE}/>`).join('')
    + `<path d="M${P([R1])}L${P([R2])}" stroke="#2b2118" stroke-width="2.2" stroke-linecap="round"/><path d="M${P([R1])}L${P([R2])}" stroke="var(--own)" stroke-width="1.2" stroke-linecap="round"/>`;
}
// Ban công đua ra mặt trước: sàn + lan can + hoa.
function balcony(u0, u1, v1, h, flowers = true) {
  const d = 0.12, W = (u1 - u0) * 50;
  return poly([[u0, v1, h], [u1, v1, h], [u1, v1 + d, h], [u0, v1 + d, h]], '#f8f9fa') + poly([[u0, v1 + d, h - 2], [u1, v1 + d, h - 2], [u1, v1 + d, h], [u0, v1 + d, h]], '#dee2e6')
    + planeL(u0, v1 + d, h, railing(0, 0, W) + (flowers ? bougainvillea(W * 0.15, -4) + bougainvillea(W * 0.78, -4, 5) : ''));
}

// ---------- Nhà phố 1–4 tầng ----------
// [nửa cạnh, số tầng, cao mỗi tầng, màu tường pastel]: mỗi cấp một căn to và cao dần (ANam chốt), mỗi cấp một màu tường để dễ phân biệt.
const TIERS = [null, [0.42, 1, 20, '#ffe08a'], [0.48, 2, 17, '#ffc4d4'], [0.54, 3, 16, '#b8ecd6'], [0.6, 4, 15, '#cfe0ff']];
function townhouse(level) {
  const [r, floors, fh, wall] = TIERS[level], u0 = -r, u1 = r, v0 = -r, v1 = r, W = 2 * r * 50, H = floors * fh;
  let front = '', side = '';
  // tầng trệt: nhà 1 tầng có cửa gỗ + cửa sổ + chậu cây; từ 2 tầng là cửa hàng mặt phố có biển hiệu màu chủ
  if (floors === 1) front += door(W * 0.52, W * 0.3, fh * 0.72) + windowAt(W * 0.14, -fh * 0.78, W * 0.2, fh * 0.42) + pot(W * 0.92, 0)
    + `<path d="M${W * 0.46} ${-fh * 0.8}h${W * 0.42}l-2 3h${-W * 0.42 + 4}Z" fill="var(--own)" ${ink(.6)}/>`;
  else front += shopfront(W * 0.1, W * 0.62, fh) + door(W * 0.78, W * 0.16, fh * 0.7);
  for (let f = 1; f < floors; f++) {
    const y = -f * fh;
    front += windowAt(W * 0.14, y - fh * 0.78, W * 0.22, fh * 0.55) + windowAt(W * 0.6, y - fh * 0.78, W * 0.22, fh * 0.55)
      + rect(0, y - 1, W, 1.6, '#fff', 'fill-opacity=".7"'); // gờ phân tầng
  }
  for (let f = 0; f < floors; f++) side += windowAt(W * 0.42, -f * fh - fh * 0.74, W * 0.16, fh * 0.4, false);
  if (floors >= 4) side += `<g transform="translate(${W * 0.12} ${-fh * 2.4})">${rect(0, 0, 9, 5, '#f1f3f5', ink(.6))}<circle cx="6" cy="2.5" r="1.6" fill="none" stroke="#868e96" stroke-width=".6"/></g>`; // cục nóng điều hoà
  let s = walls(u0, v0, u1, v1, 0, H, wall, front, side);
  for (let f = 1; f < floors; f++) s += balcony(u0 + 0.06, u1 - 0.06, v1, f * fh + 1, f % 2 === 1 || floors < 4);
  if (floors === 1) return s + gableRoof(u0, v0, u1, v1, H, 15, wall);
  if (floors === 4) return s + hipRoof(u0, v0, u1, v1, H, 18);
  const hut = floors === 3 ? walls(-r * 0.75, -r * 0.75, -r * 0.05, -r * 0.05, H, H + 11, wall, windowAt(8, -9, 9, 6, false)) + gableRoof(-r * 0.75, -r * 0.75, -r * 0.05, -r * 0.05, H + 11, 7, wall) : '';
  return s + flatRoof(u0, v0, u1, v1, H, wall, hut + tank(floors === 3 ? r * 0.4 : -r * 0.3, floors === 3 ? -r * 0.5 : -r * 0.3, H));
}

// ---------- Khách sạn: tháp kính cao tầng, sảnh có mái che màu chủ, biển dọc HOTEL, mái có sao ----------
function hotel() {
  const a = -0.66, b = 0.66, t = -0.56, T = 0.56, base = 14, H = 96, Wb = (b - a) * 50, Wt = (T - t) * 50;
  let s = walls(a, a, b, b, 0, base, '#f8f1e3', door(Wb * 0.4, Wb * 0.22, base * 0.8) + windowAt(Wb * 0.1, -base * 0.8, Wb * 0.18, base * 0.5, false) + windowAt(Wb * 0.72, -base * 0.8, Wb * 0.18, base * 0.5, false),
    windowAt(Wb * 0.2, -base * 0.8, Wb * 0.18, base * 0.5, false) + windowAt(Wb * 0.6, -base * 0.8, Wb * 0.18, base * 0.5, false))
    + poly([[a, a, base], [b, a, base], [b, b, base], [a, b, base]], '#e9ecef');
  // mái che sảnh
  s += poly([[a + 0.4, b, base - 3], [a + 0.86, b, base - 3], [a + 0.86, b + 0.22, base - 5], [a + 0.4, b + 0.22, base - 5]], 'var(--own)') + `<polygon points="${P([[a + 0.4, b, base - 3], [a + 0.86, b, base - 3], [a + 0.86, b + 0.22, base - 5], [a + 0.4, b + 0.22, base - 5]])}" fill="url(#bd-gloss)"/>`;
  const floors = 7, fh = (H - base - 6) / floors;
  let glassF = rect(0, -(H - base), Wt, H - base, 'url(#bd-tower)'), glassS = rect(0, -(H - base), Wt, H - base, 'url(#bd-tower)');
  for (let f = 0; f < floors; f++) {
    const y = -(f + 1) * fh;
    glassF += `<path d="M0 ${y}h${Wt}" stroke="#fff" stroke-opacity=".8" stroke-width=".9" ${LINE}/>`; glassS += `<path d="M0 ${y}h${Wt}" stroke="#fff" stroke-opacity=".6" stroke-width=".9" ${LINE}/>`;
  }
  for (const x of [0.2, 0.4, 0.6]) { glassF += `<path d="M${Wt * x} 0v${-(H - base)}" stroke="#fff" stroke-opacity=".45" stroke-width=".6" ${LINE}/>`; glassS += `<path d="M${Wt * x} 0v${-(H - base)}" stroke="#fff" stroke-opacity=".35" stroke-width=".6" ${LINE}/>`; }
  glassF += `<path d="M${Wt * 0.05} ${-(H - base) * 0.15}L${Wt * 0.3} ${-(H - base) * 0.85}L${Wt * 0.38} ${-(H - base) * 0.85}L${Wt * 0.13} ${-(H - base) * 0.15}Z" fill="#fff" fill-opacity=".35"/>`;
  // biển dọc HOTEL màu chủ ở mép phải mặt trước
  const sign = `<rect x="${Wt * 0.74}" y="${-(H - base) * 0.9}" width="${Wt * 0.2}" height="${(H - base) * 0.62}" rx="2" fill="var(--own)" ${ink(.9)}/>`
    + `<rect x="${Wt * 0.76}" y="${-(H - base) * 0.88}" width="${Wt * 0.07}" height="${(H - base) * 0.58}" rx="1" fill="#fff" fill-opacity=".3"/>`
    + [...'HOTEL'].map((c, k) => `<text x="${Wt * 0.84}" y="${-(H - base) * 0.84 + k * (H - base) * 0.115 + 6}" text-anchor="middle" font-size="7.5" font-weight="900" font-family="system-ui, sans-serif" fill="#fff" stroke="#2b2118" stroke-width="1.2" paint-order="stroke">${c}</text>`).join('');
  s += planeL(t, T, base, glassF + sign + rect(0, -(H - base), Wt, H - base, 'none', ink(1.1)))
    + planeR(T, T, base, glassS + rect(0, -(H - base), Wt, H - base, 'url(#bd-shade)') + rect(0, -(H - base), Wt, H - base, 'none', ink(1.1)));
  // mái: tầng kỹ thuật màu chủ, hàng sao vàng, cột ăng-ten
  s += poly([[t, t, H], [T, t, H], [T, T, H], [t, T, H]], '#dee2e6')
    + walls(-0.3, -0.3, 0.3, 0.3, H, H + 9, 'var(--own)') + poly([[-0.3, -0.3, H + 9], [0.3, -0.3, H + 9], [0.3, 0.3, H + 9], [-0.3, 0.3, H + 9]], 'var(--own)')
    + `<polygon points="${P([[-0.3, -0.3, H + 9], [0.3, -0.3, H + 9], [0.3, 0.3, H + 9], [-0.3, 0.3, H + 9]])}" fill="url(#bd-gloss)"/>`
    + planeL(-0.3, 0.3, H, [6, 15, 24].map((x) => `<text x="${x}" y="-2.6" text-anchor="middle" font-size="6" fill="url(#bd-gold)" stroke="#8a5a00" stroke-width=".5">★</text>`).join(''))
    + `<path d="M${P([[0, 0, H + 9]])}V${(iso(0, 0, H + 22)[1]).toFixed(1)}" stroke="#495057" stroke-width="1.2"/><circle cx="0" cy="${iso(0, 0, H + 22)[1].toFixed(1)}" r="1.6" fill="#ff6b6b" ${ink(.5)}/>`;
  return s;
}

export const buildingSvg = (level) => (level === 5 ? hotel() : townhouse(level));

// ---------- Khu nghỉ bãi biển: theo số bãi người chủ đang có ----------
const shift = (du, dv, svg) => `<g transform="translate(${at(iso(du, dv, 0))})">${svg}</g>`;
function umbrella() {
  const R = 0.36, H = 27, n = 8, top = [0, 0, H + 8];
  const rim = Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2; return [R * Math.cos(a), R * Math.sin(a), H]; });
  const segs = rim.map((p, k) => [p, rim[(k + 1) % n], k]).sort((x, y) => x[0][0] + x[0][1] + x[1][0] + x[1][1] - (y[0][0] + y[0][1] + y[1][0] + y[1][1]));
  return `<ellipse cx="0" cy="0" rx="9" ry="4.5" fill="#000" fill-opacity=".15"/>` + poly([[-0.02, 0.02, 0], [0.02, 0.02, 0], [0.02, 0.02, H + 2], [-0.02, 0.02, H + 2]], '#8a5a2e', ink(.7))
    + segs.map(([p, q, k]) => poly([p, q, top], k % 2 ? '#fff' : 'var(--own)', ink(.8)) + (p[0] + p[1] + q[0] + q[1] < 0 ? poly([p, q, top], '#000', 'fill-opacity=".18"') : '')).join('')
    + `<circle cx="${iso(...top)[0]}" cy="${iso(...top)[1].toFixed(1)}" r="1.6" fill="url(#bd-gold)" ${ink(.5)}/>`
    + `<path d="M${P([rim[6]])}Q${at(iso(0.1, 0.1, H + 6))} ${P([rim[1]])}" stroke="#fff" stroke-opacity=".7" stroke-width="1.2" fill="none"/>`;
}
function sunbed() {
  return `<ellipse cx="0" cy="2" rx="9" ry="4" fill="#000" fill-opacity=".14"/>`
    + poly([[-0.13, -0.26, 3], [0.13, -0.26, 3], [0.13, 0.12, 3], [-0.13, 0.12, 3]], '#fff')
    + poly([[-0.13, 0.12, 3], [0.13, 0.12, 3], [0.13, 0.26, 8], [-0.13, 0.26, 8]], '#f1f3f5')
    + poly([[-0.1, -0.22, 3.6], [0.1, -0.22, 3.6], [0.1, 0.12, 3.6], [-0.1, 0.12, 3.6]], 'var(--own)', ink(.5))
    + [-0.12, -0.02, 0.08].map((v) => `<path d="M${P([[-0.1, v, 3.7]])}L${P([[0.1, v, 3.7]])}" stroke="#fff" stroke-width="1"/>`).join('')
    + poly([[-0.08, 0.17, 6], [0.08, 0.17, 6], [0.08, 0.23, 8.4], [-0.08, 0.23, 8.4]], '#fff', ink(.5))
    + [[-0.12, -0.24], [0.12, -0.24], [0.12, 0.12], [-0.12, 0.12]].map(([u, v]) => `<path d="M${P([[u, v, 0]])}L${P([[u, v, 3]])}" stroke="#868e96" stroke-width="1"/>`).join('');
}
// Chòi lá bán nước dừa: cột tre, quầy gỗ, trái dừa cắm ống hút, mái lá.
function kiosk() {
  const r = 0.22, H = 16, top = [0, 0, H + 11];
  const fringe = (p, q) => Array.from({ length: 6 }, (_, k) => { const s = (k + 0.5) / 6, u = p[0] + (q[0] - p[0]) * s, v = p[1] + (q[1] - p[1]) * s; return `<path d="M${P([[u, v, H]])}l0 2.4" stroke="#a87b32" stroke-width=".8"/>`; }).join('');
  const e = r + 0.08, rim = [[e, -e, H], [e, e, H], [-e, e, H]];
  return `<ellipse cx="0" cy="2" rx="10" ry="5" fill="#000" fill-opacity=".14"/>`
    + [[-r, -r], [r, -r], [-r, r], [r, r]].map(([u, v]) => `<path d="M${P([[u, v, 0]])}L${P([[u, v, H]])}" stroke="#a87b32" stroke-width="1.6"/>`).join('')
    + walls(-r, -r, r, r, 0, H * 0.45, '#c58a50', `<path d="M0 ${-H * 0.22}h${r * 100}" stroke="#8a5a2e" stroke-width=".6" ${LINE}/>`, `<path d="M0 ${-H * 0.22}h${r * 100}" stroke="#8a5a2e" stroke-width=".6" ${LINE}/>`)
    + poly([[-r, -r, H * 0.45], [r, -r, H * 0.45], [r, r, H * 0.45], [-r, r, H * 0.45]], '#e0a868')
    + [[-0.08, 0.08], [0.06, 0.12]].map(([u, v]) => { const [x, y] = iso(u, v, H * 0.45); return `<circle cx="${x.toFixed(1)}" cy="${(y - 2.2).toFixed(1)}" r="2.6" fill="#5c940d" ${ink(.6)}/><circle cx="${(x - .8).toFixed(1)}" cy="${(y - 3).toFixed(1)}" r=".8" fill="#fff" fill-opacity=".6"/><path d="M${x.toFixed(1)} ${(y - 4.4).toFixed(1)}l1.5 -4" stroke="var(--own)" stroke-width="1"/>`; }).join('')
    + poly([[e, -e, H], [e, e, H], top], 'url(#bd-thatch)') + poly([[e, -e, H], [e, e, H], top], '#000', 'fill-opacity=".2"')
    + poly([[-e, e, H], [e, e, H], top], 'url(#bd-thatch)') + fringe(rim[2], rim[1]) + fringe(rim[1], rim[0])
    + `<circle cx="${iso(...top)[0]}" cy="${iso(...top)[1].toFixed(1)}" r="1.4" fill="var(--own)" ${ink(.5)}/>`;
}
// Bungalow mái lá trên cột: sàn gỗ, vách tre, cửa, bậc thang.
function bungalow() {
  const r = 0.26, s = 5, H = 14;
  return `<ellipse cx="0" cy="2" rx="13" ry="6" fill="#000" fill-opacity=".14"/>`
    + [[-r, -r], [r, -r], [-r, r], [r, r]].map(([u, v]) => `<path d="M${P([[u, v, 0]])}L${P([[u, v, s]])}" stroke="#7a4f28" stroke-width="1.6"/>`).join('')
    + poly([[-r - 0.05, -r - 0.05, s], [r + 0.05, -r - 0.05, s], [r + 0.05, r + 0.05, s], [-r - 0.05, r + 0.05, s]], 'url(#bd-wood)')
    + walls(-r, -r, r, r, s, s + H, '#e8c48a', door(r * 50 - 5, 10, H * 0.78) + Array.from({ length: 6 }, (_, k) => `<path d="M${k * r * 100 / 6} 0v${-H}" stroke="#b98d42" stroke-width=".4" ${LINE}/>`).join(''),
      windowAt(r * 50 - 5, -H * 0.75, 10, H * 0.4, false))
    + gableRoof(-r, -r, r, r, s + H, 11, '#e8c48a').replace(/var\(--own\)/g, 'url(#bd-thatch)')
    + poly([[0.02, r + 0.05, s], [0.14, r + 0.05, s], [0.14, r + 0.2, 0], [0.02, r + 0.2, 0]], '#a87b32');
}
function pool() {
  return poly([[-0.24, -0.36, 1], [0.24, -0.36, 1], [0.24, 0.36, 1], [-0.24, 0.36, 1]], '#f8f9fa')
    + poly([[-0.18, -0.3, 1.2], [0.18, -0.3, 1.2], [0.18, 0.3, 1.2], [-0.18, 0.3, 1.2]], 'url(#bd-water)', 'stroke="#1971c2" stroke-width=".6"')
    + planeT(-0.18, -0.3, 1.3, [8, 16, 24].map((y) => `<path d="M3 ${y}q3 -2 6 0t6 0" stroke="#fff" stroke-opacity=".8" stroke-width="1" fill="none"/>`).join(''))
    + (() => { const [x, y] = iso(0.02, 0.06, 1.4); return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="4" ry="2.2" fill="none" stroke="var(--own)" stroke-width="2"/><ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="4" ry="2.2" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="2 2.3"/>`; })()
    + [0.08, 0.14].map((u) => `<path d="M${P([[u, -0.3, 1]])}l0 -6" stroke="#adb5bd" stroke-width="1.1" fill="none"/>`).join('');
}
function palmTree() {
  const fr = (a, len, c) => `<path d="M0 0 Q${(Math.cos(a) * len * 0.5).toFixed(1)} ${(Math.sin(a) * len * 0.5 - 6).toFixed(1)} ${(Math.cos(a) * len).toFixed(1)} ${(Math.sin(a) * len + 4).toFixed(1)} Q${(Math.cos(a) * len * 0.45).toFixed(1)} ${(Math.sin(a) * len * 0.45 + 1).toFixed(1)} 0 0Z" fill="${c}" ${ink(.6)}/>`;
  return `<ellipse cx="0" cy="1" rx="9" ry="4" fill="#000" fill-opacity=".15"/>`
    + `<path d="M0 0 Q-4 -20 2 -40" stroke="#6b4423" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M0 0 Q-4 -20 2 -40" stroke="#a8743c" stroke-width="3" fill="none" stroke-dasharray="2.4 1.2"/>`
    + `<g transform="translate(2 -40)">${[[3.4, 17, '#2b8a3e'], [2.6, 18, '#2f9e44'], [0.4, 17, '#2b8a3e'], [-0.3, 18, '#37b24d'], [4.4, 16, '#40c057'], [1.5, 15, '#51cf66']].map(([a, l, c]) => fr(a, l, c)).join('')}`
    + `<circle cx="-1.6" cy="2" r="2" fill="#7a4f28" ${ink(.5)}/><circle cx="1.8" cy="2.4" r="2" fill="#8a5a2e" ${ink(.5)}/><circle cx="0" cy="3.6" r="1.8" fill="#6b4423" ${ink(.5)}/></g>`;
}
// Vị trí từng món theo số bãi (u, v trên ô), vẽ từ xa tới gần (u + v tăng dần).
const RESORT = [null,
  [[0, -0.15, umbrella], [0.32, 0.28, sunbed]],
  [[-0.38, -0.38, kiosk], [0.25, 0, umbrella], [0.45, 0.4, sunbed]],
  [[-0.42, -0.42, bungalow], [0.38, -0.45, kiosk], [0, 0.25, umbrella], [0.42, 0.46, sunbed]],
  [[-0.48, -0.48, bungalow], [0.42, -0.5, bungalow], [0.18, 0.22, pool], [-0.4, 0.38, umbrella], [0.58, 0.05, palmTree]],
];
export const resortSvg = (n) => RESORT[n].slice().sort((a, b) => a[0] + a[1] - b[0] - b[1]).map(([u, v, f]) => shift(u, v, f())).join('');

// ---------- Biểu tượng đứng trên ô (nhìn thẳng, kiểu sticker chibi): thay emoji cũ ----------
const S = (vb, body) => `<svg viewBox="${vb}" aria-hidden="true">${body}</svg>`;
export const ICONS = {
  // Đảo hoang: gò cát giữa vòng sóng, cây dừa, chai thư cầu cứu
  jail: S('-30 -52 60 62', `<ellipse cx="0" cy="4" rx="27" ry="6" fill="#4dabf7" fill-opacity=".55"/><ellipse cx="0" cy="4" rx="27" ry="6" fill="none" stroke="#fff" stroke-width="1.4" stroke-dasharray="4 3"/>`
    + `<path d="M-20 4 Q-12 -9 0 -9 Q14 -9 20 4Z" fill="url(#bd-sand)" ${ink(1.2)}/><path d="M-12 -3 Q-4 -7 4 -6" stroke="#fff" stroke-opacity=".7" stroke-width="1.4" fill="none"/>`
    + `<g transform="translate(-2 -6)">${palmTree().replace(/<ellipse[^>]*\/>/, '')}</g>`
    + `<g transform="translate(12 -2) rotate(-30)"><rect x="-1.6" y="-5" width="3.2" height="6" rx="1.4" fill="#a5d8ff" ${ink(.7)}/><rect x="-1" y="-7" width="2" height="2.2" fill="#a8743c"/><rect x="-1" y="-3.4" width="2" height="2" fill="#fff"/></g>`),
  // Lễ hội: cổng chào mái cong đỏ viền vàng, 2 đèn lồng, dải cờ
  festival: S('-30 -50 60 58', `<ellipse cx="0" cy="5" rx="24" ry="4" fill="#000" fill-opacity=".18"/>`
    + [-17, 13].map((x) => `<rect x="${x}" y="-30" width="4.5" height="35" rx="1.2" fill="url(#bd-red)" ${ink(1)}/><rect x="${x + 0.8}" y="-28" width="1.2" height="31" fill="#fff" fill-opacity=".35"/>`).join('')
    + `<path d="M-27 -30 Q0 -38 27 -30 L24 -25 Q0 -31 -24 -25Z" fill="url(#bd-red)" ${ink(1.1)}/><path d="M-29 -31 Q-26 -36 -22 -33 M29 -31 Q26 -36 22 -33" stroke="#2b2118" stroke-width="1.6" fill="none"/>`
    + `<path d="M-27 -30 Q0 -38 27 -30" stroke="url(#bd-gold)" stroke-width="2.2" fill="none"/><path d="M-20 -38 Q0 -46 20 -38 L18 -34 Q0 -41 -18 -34Z" fill="url(#bd-red)" ${ink(1)}/>`
    + `<rect x="-9" y="-28" width="18" height="7" rx="1.5" fill="url(#bd-gold)" ${ink(.8)}/><path d="M-6 -24.5h12" stroke="#c92a2a" stroke-width="1.6" stroke-dasharray="2 1"/>`
    + [-9, 9].map((x) => `<line x1="${x}" y1="-21" x2="${x}" y2="-18" stroke="#2b2118" stroke-width=".8"/><ellipse cx="${x}" cy="-14" rx="4" ry="4.6" fill="url(#bd-red)" ${ink(.8)}/><rect x="${x - 2}" y="-19" width="4" height="1.4" fill="url(#bd-gold)"/><rect x="${x - 2}" y="-10" width="4" height="1.4" fill="url(#bd-gold)"/><path d="M${x} -8.6v3" stroke="#ffd23f" stroke-width="1"/>`).join('')
    + `<path d="M-13 -21 Q0 -15 13 -21" stroke="#2b2118" stroke-width=".5" fill="none"/>${[-8, -3, 2, 7].map((x, k) => `<path d="M${x} ${-19.5 + Math.abs(x) * 0.08}l2 3.6l2 -3.6Z" fill="${['#ffd23f', '#4dabf7', '#69db7c', '#f783ac'][k]}"/>`).join('')}`),
  // Sân bay: máy bay chibi bụng tròn, cửa sổ, đuôi đỏ, mây
  travel: S('-32 -40 64 48', `<ellipse cx="-20" cy="-4" rx="8" ry="4" fill="#fff" fill-opacity=".9"/><ellipse cx="22" cy="2" rx="9" ry="4" fill="#fff" fill-opacity=".9"/>`
    + `<ellipse cx="0" cy="6" rx="18" ry="3" fill="#000" fill-opacity=".15"/>`
    + `<path d="M-4 -12 L-14 -28 L-8 -28 L6 -12Z" fill="#dee2e6" ${ink(1)}/>`
    + `<path d="M-24 -10 Q-26 -20 -18 -20 L14 -20 Q26 -20 27 -12 Q26 -4 14 -4 L-18 -4 Q-24 -4 -24 -10Z" fill="#fff" ${ink(1.2)}/>`
    + `<path d="M-24 -10 Q-26 -20 -18 -20 L14 -20 Q26 -20 27 -12" fill="none" stroke="#a5d8ff" stroke-width="1.4" stroke-opacity=".9"/>`
    + `<path d="M-23 -9 H22" stroke="#1c7ed6" stroke-width="2.2"/><path d="M-22 -20 L-27 -32 L-19 -32 L-14 -20Z" fill="url(#bd-red)" ${ink(1)}/>`
    + `<path d="M17 -18 Q24 -18 25 -13 L17 -13Z" fill="#74c0fc" ${ink(.7)}/>`
    + [-12, -6, 0, 6].map((x) => `<circle cx="${x}" cy="-14" r="1.8" fill="#74c0fc" ${ink(.6)}/>`).join('')
    + `<path d="M-6 -8 L-16 6 L-9 6 L6 -8Z" fill="#e9ecef" ${ink(1)}/>`),
  // Bãi biển chưa có chủ: dù sọc đỏ trắng, khăn tắm, lâu đài cát
  beach: S('-26 -46 52 54', `<ellipse cx="0" cy="5" rx="22" ry="4" fill="#000" fill-opacity=".15"/>`
    + `<path d="M-2 -28 L2 4" stroke="#8a5a2e" stroke-width="2.4" stroke-linecap="round"/>`
    + `<path d="M-22 -24 Q-2 -48 20 -24Z" fill="#fff" ${ink(1.1)}/><path d="M-22 -24 Q-17 -38 -9 -40 Q-12 -30 -11 -24Z M-1 -42 Q5 -36 6 -24 L-3 -24 Q-4 -34 -1 -42Z M13 -36 Q19 -31 20 -24 L14 -24 Q15 -30 13 -36Z" fill="url(#bd-red)"/>`
    + `<path d="M-22 -24 Q-2 -48 20 -24" fill="none" stroke="#2b2118" stroke-width="1.1"/><path d="M-16 -30 Q-8 -40 2 -40" stroke="#fff" stroke-opacity=".7" stroke-width="1.6" fill="none"/>`
    + `<path d="M-20 4 L-4 -2 L8 3 L-8 8Z" fill="#4dabf7" ${ink(.8)}/><path d="M-15 2 L0 -2.6 M-11 5 L4 0" stroke="#fff" stroke-width="1"/>`
    + `<path d="M10 4 V-3 H12 V-1 H14 V-3 H16 V-1 H18 V-3 H20 V4Z" fill="url(#bd-sand)" ${ink(.7)}/><path d="M15 -3 V-8 L18 -6.6 L15 -5.4" fill="#ff6b6b" stroke="#2b2118" stroke-width=".5"/>`),
  // Độc quyền: vương miện vàng có đá quý
  crown: S('-16 -16 32 24', `<path d="M-13 4 L-14 -10 L-7 -3 L0 -13 L7 -3 L14 -10 L13 4Z" fill="url(#bd-gold)" ${ink(1.1)}/><rect x="-13.5" y="2" width="27" height="5" rx="1.6" fill="url(#bd-gold)" ${ink(1)}/>`
    + `<circle cx="-14" cy="-11" r="2" fill="#ffd23f" ${ink(.7)}/><circle cx="0" cy="-14" r="2.2" fill="#ffd23f" ${ink(.7)}/><circle cx="14" cy="-11" r="2" fill="#ffd23f" ${ink(.7)}/>`
    + `<circle cx="0" cy="-2" r="2.4" fill="#e03131" ${ink(.6)}/><circle cx="-7" cy="0" r="1.6" fill="#1c7ed6" ${ink(.5)}/><circle cx="7" cy="0" r="1.6" fill="#2f9e44" ${ink(.5)}/>`
    + `<path d="M-10 -6 L-10 1 M-8 4.5 H8" stroke="#fff" stroke-opacity=".75" stroke-width="1.2" stroke-linecap="round"/>`),
  // Ô tăng giá: cột cờ, 2 lá cờ đuôi nheo đỏ / vàng bay
  hot: S('-4 -34 30 38', `<ellipse cx="2" cy="3" rx="5" ry="1.6" fill="#000" fill-opacity=".2"/><rect x="0.6" y="-32" width="2.4" height="35" rx="1" fill="url(#bd-wood)" ${ink(.8)}/><circle cx="1.8" cy="-32" r="2" fill="url(#bd-gold)" ${ink(.6)}/>`
    + `<path d="M3 -30 Q12 -33 24 -28 L17 -24 L24 -20 Q12 -24 3 -21Z" fill="url(#bd-red)" ${ink(.9)}/><path d="M5 -28 Q12 -30 19 -27" stroke="#fff" stroke-opacity=".55" stroke-width="1.1" fill="none"/>`
    + `<path d="M3 -18 Q11 -21 21 -16 L15 -13 L21 -9 Q11 -13 3 -10Z" fill="url(#bd-gold)" ${ink(.9)}/><text x="10" y="-11.4" text-anchor="middle" font-size="7" fill="#c92a2a">★</text>`),
};
