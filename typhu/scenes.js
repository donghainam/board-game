// Tranh nền cho từng ô đất / bãi biển Cờ Tỷ Phú: SVG tự vẽ (không ảnh, không thư viện), khung 100×100.
// Màu chuyển (gradient) dùng chung khai báo 1 lần trong DEFS, mỗi tranh tham chiếu url(#tp-...).
// Chuỗi SVG cố định, không chứa dữ liệu người chơi.

export const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="tp-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc3ea"/><stop offset="1" stop-color="#e3f4ff"/></linearGradient>
<linearGradient id="tp-dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a6b"/><stop offset=".55" stop-color="#ffd59a"/><stop offset="1" stop-color="#fff1d6"/></linearGradient>
<linearGradient id="tp-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fb6d3"/><stop offset="1" stop-color="#1b7fa6"/></linearGradient>
<linearGradient id="tp-jade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fd0c0"/><stop offset="1" stop-color="#21907f"/></linearGradient>
<linearGradient id="tp-river" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fc9a8"/><stop offset="1" stop-color="#5a9e86"/></linearGradient>
<linearGradient id="tp-far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fb8c9"/><stop offset="1" stop-color="#c7d7e0"/></linearGradient>
<linearGradient id="tp-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fbf5a"/><stop offset="1" stop-color="#3f7d3a"/></linearGradient>
<linearGradient id="tp-karst" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4f7f52"/><stop offset=".45" stop-color="#7fae6b"/><stop offset="1" stop-color="#3d6640"/></linearGradient>
<linearGradient id="tp-sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe7b5"/><stop offset="1" stop-color="#e8c27a"/></linearGradient>
<linearGradient id="tp-dune" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2a65a"/><stop offset="1" stop-color="#c8662f"/></linearGradient>
<linearGradient id="tp-brick" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b5532e"/><stop offset=".5" stop-color="#d9774a"/><stop offset="1" stop-color="#9a4224"/></linearGradient>
<linearGradient id="tp-stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9c2b2"/><stop offset="1" stop-color="#9c9483"/></linearGradient>
<linearGradient id="tp-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd76a"/><stop offset="1" stop-color="#d89b1d"/></linearGradient>
<radialGradient id="tp-sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6c4"/><stop offset=".6" stop-color="#ffd84d"/><stop offset="1" stop-color="#ffd84d" stop-opacity="0"/></radialGradient>
<radialGradient id="tp-lantern" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#e03131"/></radialGradient>
</defs></svg>`;

// ---------- Mảnh dùng chung ----------
const sky = (g = 'tp-sky') => `<rect width="100" height="100" fill="url(#${g})"/>`;
const sun = (x, y, r = 12) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#tp-sun)"/>`;
const cloud = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity=".9"><ellipse cx="0" cy="0" rx="9" ry="4"/><ellipse cx="6" cy="-3" rx="6" ry="4.5"/><ellipse cx="-5" cy="-2" rx="5" ry="3.5"/></g>`;
const farHills = (y = 55) => `<path d="M0 ${y} Q12 ${y - 14} 25 ${y - 6} T52 ${y - 10} T78 ${y - 4} T100 ${y - 12} V100 H0Z" fill="url(#tp-far)"/>`;
const ground = (y, fill = 'url(#tp-hill)') => `<path d="M0 ${y} Q30 ${y - 5} 55 ${y} T100 ${y - 2} V100 H0Z" fill="${fill}"/>`;
const sea = (y, g = 'tp-sea') => `<rect y="${y}" width="100" height="${100 - y}" fill="url(#${g})"/>`
  + `<path d="M8 ${y + 8} q4 -2 8 0 M40 ${y + 14} q4 -2 8 0 M70 ${y + 6} q4 -2 8 0 M58 ${y + 22} q4 -2 8 0" stroke="#fff" stroke-opacity=".6" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
// Núi đá vôi tròn đỉnh (Ninh Bình, Hạ Long): x giữa, chân y, rộng w, cao h.
const karst = (x, y, w, h) => `<path d="M${x - w / 2} ${y} C${x - w / 2} ${y - h * 0.7} ${x - w * 0.3} ${y - h} ${x} ${y - h} C${x + w * 0.35} ${y - h} ${x + w / 2} ${y - h * 0.6} ${x + w / 2} ${y}Z" fill="url(#tp-karst)"/>`
  + `<path d="M${x - w * 0.2} ${y - h * 0.8} q4 10 1 20" stroke="#2f5232" stroke-opacity=".45" stroke-width="1" fill="none"/>`;
const pine = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-1" y="-4" width="2" height="5" fill="#6b4a2b"/><path d="M0 -26 L-7 -12 H-3 L-9 -4 H9 L3 -12 H7Z" fill="#2f6b3a"/><path d="M0 -26 L-7 -12 H-3 L-9 -4 H0Z" fill="#3e8a4b"/></g>`;
const palm = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 Q-2 -14 2 -30" stroke="#7a5230" stroke-width="2.6" fill="none"/>`
  + `<path d="M2 -30 q-12 -2 -18 6 q10 -8 18 -6 q-6 -10 -16 -12 q12 2 16 12 q4 -12 14 -14 q-10 6 -14 14 q12 -4 18 4 q-10 -6 -18 -4Z" fill="#2f9e44"/></g>`;
const boat = (x, y, s = 1, sail = '') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-10 0 H10 L7 4 H-7Z" fill="#7a4b24"/>`
  + (sail || `<path d="M-2 0 L-2 -2 L2 -2 L2 0Z" fill="#7a4b24"/><path d="M-4 -2 L0 -7 L4 -2Z" fill="#f4e2b0"/>`) + `</g>`;

// ---------- Tranh từng ô (chỉ số ô trên bàn → tranh) ----------
export const SCENES = {
  // Hà Giang: núi đá tai mèo, ruộng bậc thang, cột cờ Lũng Cú, hoa tam giác mạch
  1: sky() + cloud(22, 18) + farHills(48)
    + `<path d="M0 70 L22 34 L38 52 L58 22 L80 50 L100 38 V100 H0Z" fill="url(#tp-hill)"/>`
    + `<path d="M6 74 Q30 66 52 72 T100 66 M4 82 Q30 74 54 80 T100 74 M0 90 Q30 82 56 88 T100 82" stroke="#cfe6a8" stroke-width="1.4" fill="none"/>`
    + `<rect x="57" y="8" width="1.6" height="16" fill="#5c4a36"/><path d="M58.6 9 L72 12 L58.6 15Z" fill="#da251d"/><circle cx="64" cy="12" r="1.2" fill="#ffde00"/>`
    + `<path d="M0 92 Q25 86 50 92 T100 90 V100 H0Z" fill="#e4a5cf"/>`
    + `<g fill="#fff0f8">${[8, 18, 30, 44, 60, 74, 88].map((x, k) => `<circle cx="${x}" cy="${94 + (k % 2) * 2}" r="1.3"/>`).join('')}</g>`,
  // Cao Bằng: thác Bản Giốc nhiều tầng giữa vách xanh
  2: sky() + farHills(44)
    + `<path d="M0 40 Q20 30 30 44 V100 H0Z M100 36 Q78 28 70 44 V100 H100Z" fill="url(#tp-hill)"/>`
    + `<path d="M30 44 H70 V58 H30Z" fill="#5d8f53"/><path d="M26 62 H74 V76 H26Z" fill="#5d8f53"/>`
    + `<path d="M32 44 H68 L70 60 H30Z M28 60 H72 L76 78 H24Z" fill="#e8f7ff"/>`
    + `<path d="M36 46 V58 M44 46 V58 M52 46 V58 M60 46 V58 M32 62 V76 M42 62 V76 M52 62 V76 M62 62 V76 M70 62 V76" stroke="#9fd8f0" stroke-width="1.3"/>`
    + `<path d="M0 80 Q50 74 100 80 V100 H0Z" fill="url(#tp-river)"/><ellipse cx="50" cy="80" rx="30" ry="3" fill="#fff" opacity=".7"/>`,
  // Lạng Sơn: núi Tô Thị phía xa, cành hoa đào tiền cảnh
  3: sky() + farHills(56) + ground(74)
    + `<path d="M74 56 l2 -12 l3 2 l-1 10Z" fill="#8a8170"/>`
    + `<path d="M0 28 Q22 30 40 44 Q52 52 66 50 M24 32 Q30 20 42 16 M44 46 Q46 34 56 28" stroke="#5a3a22" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
    + `<g fill="#f7a8c4">${[[18, 28], [30, 22], [40, 16], [36, 36], [48, 44], [56, 28], [62, 48], [26, 34], [52, 36]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2"/>`).join('')}</g>`
    + `<g fill="#e05a8c">${[[18, 28], [40, 16], [48, 44], [56, 28], [30, 22]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.1"/>`).join('')}</g>`,
  // Điện Biên: đồi A1, lá cờ "Quyết chiến quyết thắng"
  5: sky() + cloud(76, 20, 0.9) + farHills(60)
    + `<path d="M0 100 V72 Q26 42 52 46 Q78 50 100 74 V100Z" fill="url(#tp-hill)"/>`
    + `<rect x="50" y="18" width="1.6" height="30" fill="#5c4a36"/><path d="M51.6 19 Q62 16 72 21 Q62 26 51.6 31Z" fill="#da251d"/>`
    + `<path d="M58 23 l1 -2.4 l1 2.4 l-2 -1.4 h2.4Z" fill="#ffde00"/>`
    + `<path d="M30 70 q6 -4 12 0 M60 64 q6 -4 12 0" stroke="#2f5a2c" stroke-width="1.2" fill="none"/>`,
  // Sơn La: đồi chè Mộc Châu xếp luống
  6: sky() + cloud(70, 18) + farHills(50)
    + `<path d="M0 100 V62 Q40 38 100 58 V100Z" fill="#6fae4a"/>`
    + `<path d="M0 68 Q40 46 100 64 M0 76 Q40 54 100 72 M0 84 Q40 62 100 80 M0 92 Q40 70 100 88" stroke="#3f7d2e" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
    + `<rect x="80" y="40" width="1.8" height="14" fill="#6b4a2b"/><circle cx="81" cy="38" r="7" fill="#3e8a4b"/>`,
  // Ninh Bình: núi đá Tràng An soi bóng sông, thuyền nan
  7: sky() + sun(80, 18, 10) + karst(22, 66, 30, 48) + karst(52, 66, 22, 34) + karst(82, 66, 28, 44)
    + `<rect y="66" width="100" height="34" fill="url(#tp-river)"/>`
    + `<path d="M8 72 h28 M44 76 h18 M70 72 h26" stroke="#4f7f52" stroke-opacity=".5" stroke-width="3"/>`
    + boat(50, 84, 1.3),
  // Thanh Hoá: cổng Thành nhà Hồ bằng đá xanh
  9: sky() + cloud(20, 16) + ground(78)
    + `<path d="M12 78 V36 H88 V78Z" fill="url(#tp-stone)"/>`
    + `<path d="M12 46 H88 M12 56 H88 M12 66 H88 M30 36 V46 M50 36 V46 M70 36 V46 M22 46 V56 M42 46 V56 M62 46 V56 M80 46 V56" stroke="#867e6e" stroke-width=".8"/>`
    + `<path d="M38 78 V58 Q50 44 62 58 V78Z" fill="#3b342a"/><path d="M10 34 H90 V38 H10Z" fill="#a59d8c"/>`,
  // Nghệ An: đầm sen quê Bác
  10: sky() + farHills(46)
    + `<rect y="52" width="100" height="48" fill="url(#tp-river)"/>`
    + `<g fill="#3e9a52">${[[16, 70, 10], [44, 84, 12], [78, 66, 10], [70, 90, 9], [24, 92, 8]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.45}"/>`).join('')}</g>`
    + [[30, 60], [58, 70], [88, 80]].map(([x, y]) => `<path d="M${x} ${y + 12} V${y}" stroke="#2f7a3e" stroke-width="1.2"/>`
      + `<path d="M${x} ${y - 9} Q${x - 7} ${y - 4} ${x} ${y} Q${x + 7} ${y - 4} ${x} ${y - 9}Z" fill="#f48fb1"/>`
      + `<path d="M${x} ${y} Q${x - 9} ${y - 1} ${x - 7} ${y - 6} Q${x - 3} ${y - 2} ${x} ${y}Z M${x} ${y} Q${x + 9} ${y - 1} ${x + 7} ${y - 6} Q${x + 3} ${y - 2} ${x} ${y}Z" fill="#ec6a9c"/>`).join(''),
  // Huế: Ngọ Môn, lầu Ngũ Phụng mái vàng, sông Hương
  11: sky() + cloud(82, 14, 0.8)
    + `<path d="M8 82 V54 H92 V82Z" fill="url(#tp-brick)"/>`
    + `<path d="M22 82 V68 Q26 62 30 68 V82Z M45 82 V66 Q50 59 55 66 V82Z M70 82 V68 Q74 62 78 68 V82Z" fill="#3b2a1e"/>`
    + `<rect x="20" y="40" width="60" height="14" fill="#c9302c"/><path d="M14 42 L50 30 L86 42Z" fill="url(#tp-gold)"/><path d="M24 30 L50 20 L76 30Z" fill="url(#tp-gold)"/>`
    + `<rect x="24" y="30" width="52" height="4" fill="#c9302c"/>`
    + `<rect y="84" width="100" height="16" fill="url(#tp-river)"/>`,
  // Quảng Nam: phố cổ Hội An, đèn lồng
  13: sky('tp-dusk')
    + `<path d="M0 58 H46 V90 H0Z" fill="#f2c94c"/><path d="M-4 60 L22 44 L50 60Z" fill="#8a4b2a"/>`
    + `<path d="M50 62 H100 V90 H50Z" fill="#e9b949"/><path d="M46 64 L76 48 L104 64Z" fill="#7a3f22"/>`
    + `<rect x="12" y="70" width="10" height="20" fill="#5a3a22"/><rect x="66" y="72" width="10" height="18" fill="#5a3a22"/>`
    + `<path d="M0 22 Q50 36 100 22" stroke="#5c4a36" stroke-width=".8" fill="none"/>`
    + [[14, 25], [32, 29], [50, 30], [68, 29], [86, 25]].map(([x, y]) => `<line x1="${x}" y1="${y - 2}" x2="${x}" y2="${y + 1}" stroke="#5c4a36" stroke-width=".6"/><ellipse cx="${x}" cy="${y + 6}" rx="5" ry="6" fill="url(#tp-lantern)"/><rect x="${x - 2}" y="${y + 11}" width="4" height="2" fill="#5c4a36"/>`).join('')
    + `<rect y="90" width="100" height="10" fill="url(#tp-river)"/>`,
  // Quảng Ngãi: đảo Lý Sơn, củ tỏi
  15: sky() + sun(18, 18, 9) + sea(54)
    + `<path d="M40 56 Q56 30 74 40 Q84 44 92 56Z" fill="#6f9a61"/><path d="M58 40 l4 -6 l4 6Z" fill="#7a6a50"/>`
    + [[24, 88], [42, 92], [60, 86]].map(([x, y]) => `<path d="M${x} ${y} Q${x - 9} ${y - 3} ${x - 6} ${y - 12} Q${x - 2} ${y - 16} ${x} ${y - 22} Q${x + 2} ${y - 16} ${x + 6} ${y - 12} Q${x + 9} ${y - 3} ${x} ${y}Z" fill="#f6f1e6" stroke="#c9b9a0" stroke-width=".8"/>`
      + `<path d="M${x} ${y} V${y - 18} M${x - 4} ${y - 2} Q${x - 4} ${y - 8} ${x - 1} ${y - 15} M${x + 4} ${y - 2} Q${x + 4} ${y - 8} ${x + 1} ${y - 15}" stroke="#d9cbb2" stroke-width=".7" fill="none"/>`).join(''),
  // Bình Định: tháp Chăm gạch đỏ trên đồi
  17: sky() + cloud(20, 20) + ground(80)
    + `<path d="M34 82 V50 H66 V82Z" fill="url(#tp-brick)"/><path d="M38 50 V36 H62 V50Z" fill="url(#tp-brick)"/><path d="M42 36 V26 H58 V36Z" fill="url(#tp-brick)"/>`
    + `<path d="M46 26 Q50 14 54 26Z" fill="#9a4224"/><path d="M44 82 V64 Q50 56 56 64 V82Z" fill="#4a2414"/>`
    + `<path d="M32 50 H68 M36 36 H64 M40 26 H60" stroke="#7a3318" stroke-width="1.6"/>`,
  // Khánh Hoà: vịnh Nha Trang, cáp treo vượt biển
  19: sky() + sun(84, 16, 9) + sea(58)
    + `<path d="M60 60 Q74 40 92 46 Q100 50 100 60Z" fill="#6f9a61"/><path d="M0 92 Q30 86 60 94 V100 H0Z" fill="url(#tp-sand)"/>`
    + `<path d="M4 40 L96 22" stroke="#4a4a4a" stroke-width=".8"/><rect x="20" y="10" width="1.6" height="78" fill="#7a7a7a"/>`
    + [[34, 33], [62, 27]].map(([x, y]) => `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + 4}" stroke="#4a4a4a" stroke-width=".6"/><rect x="${x - 4}" y="${y + 4}" width="8" height="6" rx="1.5" fill="#e03131"/><rect x="${x - 3}" y="${y + 5}" width="6" height="2" fill="#cfe9ff"/>`).join(''),
  // Lâm Đồng: rừng thông Đà Lạt, sương sớm, hoa
  21: sky() + farHills(50)
    + `<rect y="46" width="100" height="10" fill="#fff" opacity=".45"/>` + ground(70)
    + pine(14, 74, 1.1) + pine(30, 70, 1.3) + pine(50, 76, 1) + pine(70, 70, 1.4) + pine(88, 74, 1.1)
    + `<g>${[[8, 90, '#d6336c'], [20, 94, '#ae3ec9'], [40, 92, '#ffd43b'], [58, 95, '#d6336c'], [76, 92, '#f08c00'], [92, 95, '#ae3ec9']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="${c}"/><circle cx="${x}" cy="${y}" r=".8" fill="#fff6c4"/>`).join('')}</g>`,
  // An Giang: cây thốt nốt trên đồng lúa, núi Sam xa
  22: sky('tp-dusk') + sun(70, 40, 12) + farHills(62)
    + `<rect y="70" width="100" height="30" fill="#b8d26a"/><path d="M0 78 H100 M0 86 H100 M0 94 H100" stroke="#9cbc4f" stroke-width="1"/>`
    + [[24, 74, 1.1], [44, 76, 0.9], [80, 74, 1.2]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-1.2" y="-34" width="2.4" height="34" fill="#5a3a22"/>`
      + `<g fill="#2f6b3a">${[-60, -30, 0, 30, 60, 90, 120, 150, 180, 210, 240, 270].map((a) => `<path d="M0 -34 L${(9 * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(-34 + 7 * Math.sin((a * Math.PI) / 180)).toFixed(1)}" stroke="#2f6b3a" stroke-width="2.2" stroke-linecap="round"/>`).join('')}</g></g>`).join(''),
  // Cần Thơ: chợ nổi Cái Răng, ghe chở trái cây
  23: sky() + cloud(24, 16) + farHills(42)
    + `<rect y="44" width="100" height="56" fill="url(#tp-river)"/>`
    + [[30, 62, 1.4, ['#f08c00', '#40c057', '#e03131']], [72, 82, 1.6, ['#ffd43b', '#e03131', '#a3d977']], [74, 54, 1, ['#40c057', '#f08c00']]].map(([x, y, s, fr]) =>
      `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 0 H14 Q12 5 0 5 Q-12 5 -14 0Z" fill="#6b3f1f"/><path d="M-12 0 H12" stroke="#a0662f" stroke-width="1"/>`
      + fr.map((c, k) => `<circle cx="${-6 + k * 6}" cy="-2.5" r="3" fill="${c}"/>`).join('') + `<rect x="9" y="-14" width="1" height="14" fill="#5a3a22"/><path d="M10 -14 l6 2 l-6 2Z" fill="#da251d"/></g>`).join(''),
  // Quảng Ninh: vịnh Hạ Long, đảo đá, thuyền buồm nâu
  26: sky() + cloud(20, 14) + sea(64, 'tp-jade')
    + karst(16, 66, 22, 36) + karst(46, 66, 14, 24) + karst(80, 66, 26, 44)
    + boat(50, 84, 1.5, `<rect x="-0.6" y="-16" width="1.2" height="16" fill="#5a3a22"/><path d="M0 -16 Q-9 -10 -8 -2 H0Z M0 -14 Q7 -9 6 -2 H0Z" fill="#c0612b"/><path d="M-8 -9 H0 M-7 -5 H0 M0 -9 H6" stroke="#8a3f18" stroke-width=".5"/>`),
  // Hải Phòng: hoa phượng đỏ, phố
  27: sky()
    + `<rect x="0" y="62" width="22" height="30" fill="#e9e1d0"/><rect x="74" y="58" width="26" height="34" fill="#f2e6c9"/>`
    + `<path d="M4 68 h5 v5 h-5Z M13 68 h5 v5 h-5Z M78 64 h6 v6 h-6Z M88 64 h6 v6 h-6Z M78 76 h6 v6 h-6Z M88 76 h6 v6 h-6Z" fill="#8fb8d6"/>`
    + `<path d="M0 92 H100 V100 H0Z" fill="#9a9a9a"/><path d="M48 92 Q46 70 50 52" stroke="#5a3a22" stroke-width="4" fill="none"/>`
    + `<path d="M50 60 Q38 54 30 58 M50 56 Q62 50 70 54" stroke="#5a3a22" stroke-width="2" fill="none"/>`
    + `<g fill="#e8342a">${[[50, 30, 20], [28, 44, 14], [72, 42, 15], [40, 52, 10], [62, 52, 11]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.7}"/>`).join('')}</g>`
    + `<g fill="#ff8a5c">${[[44, 26], [56, 30], [30, 42], [74, 40], [50, 40], [66, 50]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2"/>`).join('')}</g>`
    + `<g fill="#3e8a4b">${[[36, 34], [64, 34], [22, 48], [80, 46]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2"/>`).join('')}</g>`,
  // Hà Nội: Chùa Một Cột giữa hồ sen
  29: sky() + cloud(80, 16, 0.9)
    + `<rect y="62" width="100" height="38" fill="url(#tp-river)"/><rect x="10" y="60" width="80" height="4" fill="#c9c2b2"/>`
    + `<rect x="46" y="46" width="8" height="34" fill="url(#tp-stone)"/><ellipse cx="50" cy="80" rx="10" ry="2.5" fill="#000" opacity=".15"/>`
    + `<rect x="34" y="34" width="32" height="12" fill="#a8452a"/><rect x="38" y="36" width="24" height="9" fill="#5a2a18"/>`
    + `<path d="M26 36 Q50 26 74 36 L70 30 Q50 18 30 30Z" fill="#6b3a24"/><path d="M26 36 Q22 34 24 30 M74 36 Q78 34 76 30" stroke="#6b3a24" stroke-width="1.6" fill="none"/>`
    + `<g fill="#3e9a52">${[[18, 84], [80, 88], [30, 94]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="3"/>`).join('')}</g>`
    + `<path d="M84 84 q-3 -6 0 -9 q3 3 0 9Z" fill="#f48fb1"/>`,
  // TP.HCM: chợ Bến Thành phía trước, toà Landmark 81 phía sau
  31: sky('tp-dusk') + sun(18, 30, 10)
    + `<path d="M72 6 L76 2 L80 6 V70 H72Z" fill="#8fa9c4"/><path d="M76 2 V70" stroke="#b7cbe0" stroke-width="1"/>`
    + `<rect x="56" y="34" width="12" height="36" fill="#a7b9cc"/><rect x="86" y="28" width="12" height="42" fill="#9cb0c6"/><rect x="4" y="42" width="14" height="28" fill="#b4c3d3"/>`
    + `<g fill="#e9f2fb" opacity=".8">${[60, 64].flatMap((x) => [40, 48, 56, 64].map((y) => `<rect x="${x}" y="${y}" width="2" height="3"/>`)).join('')}</g>`
    + `<rect x="14" y="62" width="56" height="26" fill="#f1e3c2"/><rect x="36" y="44" width="12" height="44" fill="#f6ead0"/><path d="M34 46 L42 38 L50 46Z" fill="#b5462e"/>`
    + `<circle cx="42" cy="54" r="4" fill="#fff" stroke="#5c4a36" stroke-width=".8"/><path d="M42 54 V51.5 M42 54 H44" stroke="#5c4a36" stroke-width=".6"/>`
    + `<path d="M38 88 V76 Q42 70 46 76 V88Z" fill="#7a4b24"/><path d="M12 62 H72" stroke="#b5462e" stroke-width="2"/>`
    + `<rect y="88" width="100" height="12" fill="#8c8c8c"/>`,

  // ---------- Bãi biển ----------
  // Trà Cổ: bãi dài, rặng phi lao
  4: sky() + sea(46) + `<path d="M0 70 Q50 62 100 72 V100 H0Z" fill="url(#tp-sand)"/>`
    + [12, 26, 40].map((x) => `<g transform="translate(${x} 84)"><rect x="-1" y="-16" width="2" height="16" fill="#6b4a2b"/><path d="M0 -36 Q-8 -22 -6 -14 Q0 -18 6 -14 Q8 -22 0 -36Z" fill="#3f6b3a"/></g>`).join(''),
  // Mỹ Khê (Đà Nẵng): cầu Rồng vàng phía xa
  14: sky() + sun(82, 18, 9) + sea(40)
    + `<path d="M4 40 Q18 22 32 36 Q46 50 60 34 Q72 20 84 32" stroke="url(#tp-gold)" stroke-width="3.4" fill="none" stroke-linecap="round"/><circle cx="85" cy="31" r="3" fill="#d89b1d"/>`
    + `<path d="M0 72 Q50 64 100 74 V100 H0Z" fill="url(#tp-sand)"/>`
    + `<path d="M30 80 L40 72 L50 80Z" fill="#e03131"/><rect x="39.4" y="80" width="1.2" height="10" fill="#6b4a2b"/>`,
  // Mũi Né: đồi cát đỏ
  18: sky('tp-dusk') + sun(76, 22, 12)
    + `<path d="M0 60 Q30 40 60 56 T100 50 V100 H0Z" fill="url(#tp-dune)"/>`
    + `<path d="M0 78 Q40 58 100 74 V100 H0Z" fill="#e7a35c"/>`
    + `<path d="M10 70 q10 -4 20 0 M50 66 q10 -4 20 0 M30 86 q10 -4 20 0" stroke="#fff" stroke-opacity=".5" stroke-width="1" fill="none"/>`,
  // Phú Quốc: hoàng hôn, hàng dừa
  25: sky('tp-dusk') + sun(60, 40, 14) + sea(52)
    + `<path d="M0 76 Q50 70 100 78 V100 H0Z" fill="url(#tp-sand)"/>` + palm(18, 88, 1.3) + palm(84, 86, 1.1),
};

// ---------- Ô Cơ hội (12, 20, 28): bao lì xì đỏ, dấu hỏi vàng ----------
const LIXI = `<rect width="100" height="100" fill="#fff1d6"/>`
  + `<g fill="#f2c14e">${[[14, 18, 3], [86, 26, 2.5], [84, 84, 3], [16, 82, 2.5], [50, 10, 2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`
  + `<rect x="27" y="18" width="46" height="66" rx="5" fill="#d9302c"/><rect x="27" y="18" width="46" height="66" rx="5" fill="none" stroke="#a3241f" stroke-width="1.5"/>`
  + `<path d="M27 32 L50 46 L73 32" fill="none" stroke="#f2c14e" stroke-width="2.5"/>`
  + `<circle cx="50" cy="64" r="11" fill="#f2c14e"/><text x="50" y="70" font-size="16" font-weight="800" text-anchor="middle" fill="#a3241f" font-family="system-ui, sans-serif">?</text>`;
SCENES[12] = SCENES[20] = SCENES[28] = LIXI;

// ---------- Ô Thuế (30): chồng xu và con dấu đỏ ----------
SCENES[30] = `<rect width="100" height="100" fill="#eef1f4"/>`
  + `<g fill="#e9b949" stroke="#a87b1a" stroke-width="1">${[78, 72, 66, 60, 54].map((y) => `<ellipse cx="34" cy="${y}" rx="17" ry="5.5"/>`).join('')}${[78, 72].map((y) => `<ellipse cx="66" cy="${y}" rx="15" ry="5"/>`).join('')}</g>`
  + `<g transform="rotate(-14 62 34)"><rect x="40" y="22" width="44" height="22" rx="4" fill="none" stroke="#d9302c" stroke-width="2.4"/>`
  + `<text x="62" y="38" font-size="12" font-weight="800" text-anchor="middle" fill="#d9302c" font-family="system-ui, sans-serif">THUẾ</text></g>`;

// ---------- Mặt trống đồng Đông Sơn ở giữa bàn (tâm 50,50, bán kính r) ----------
// Ngôi sao 14 cánh ở giữa, vòng tròn chấm, vòng chim Lạc bay, vòng vạch, vòng chấm ngoài.
// Vẽ bằng 1 màu `ink` (độ đậm `op`) để in hoà vào chất liệu từng nền: khắc trên cát, ánh vàng dưới nước, cấy bằng mạ, in trên chiếu (ANam chốt).
const ring = (n, f) => Array.from({ length: n }, (_, k) => f((k * 360) / n)).join('');
const drum = (ink, op, r = 44) => { const k = r / 48, at = (rr, a) => [50 + rr * k * Math.cos((a * Math.PI) / 180), 50 + rr * k * Math.sin((a * Math.PI) / 180)].map((x) => x.toFixed(2));
  const star = Array.from({ length: 28 }, (_, i) => at(i % 2 ? 5 : 15, (i * 360) / 28 - 90).join(',')).join(' ');
  return `<g opacity="${op}" fill="${ink}" stroke="${ink}">`
    + `<g fill="none" stroke-width="${(.6 * k).toFixed(2)}">${[47, 44.5, 38, 36.5, 27.5, 26, 17.5, 16].map((rr) => `<circle cx="50" cy="50" r="${(rr * k).toFixed(2)}"/>`).join('')}</g>`
    + `<polygon points="${star}" stroke="none"/>`
    + ring(18, (a) => { const [x, y] = at(21.8, a); return `<circle cx="${x}" cy="${y}" r="${(2.6 * k).toFixed(2)}" fill="none" stroke-width="${(.5 * k).toFixed(2)}"/><circle cx="${x}" cy="${y}" r="${(.8 * k).toFixed(2)}" stroke="none"/>`; })
    + ring(10, (a) => { const [x, y] = at(32, a); return `<g transform="translate(${x} ${y}) rotate(${(a - 90).toFixed(1)}) scale(${k.toFixed(3)})" stroke="none">`
      + `<path d="M-6 0 Q-2 -1.6 3 -.6 L7 -.2 L3 .4 Q-2 1.4 -6 0Z"/><path d="M-1 -.8 L1.5 -3.4 L2 -.8Z M-1 .8 L1.5 3.4 L2 .8Z"/><path d="M-6 0 L-8.5 -1.8 L-7.6 0 L-8.5 1.8Z"/></g>`; })
    + ring(56, (a) => { const [x1, y1] = at(38.6, a), [x2, y2] = at(44, a + 3); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${(.5 * k).toFixed(2)}"/>`; })
    + ring(40, (a) => { const [x, y] = at(45.8, a); return `<circle cx="${x}" cy="${y}" r="${(.7 * k).toFixed(2)}" stroke="none"/>`; })
    + `</g>`; };

// ---------- Cảnh biển quanh bàn cờ (khung 140×100) ----------
// Nhìn từ trên cao xuống cùng góc với bàn cờ, nên chân trời nằm sát mép trên (y=13): một dải trời mỏng, còn lại là mặt biển.
// Bàn cờ che phần giữa và thẻ người chơi che 4 góc, nên chi tiết đặt ở các khoảng hở: giữa mép trên, hai bên sườn, hai góc dưới.
const puff = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="1.2" rx="9" ry="2.2" fill="#cfe9f7"/>`
  + `<circle cx="-4.5" cy="0" r="3"/><circle cx="0" cy="-1.6" r="4"/><circle cx="4.5" cy="-.3" r="3.2"/><ellipse cx="0" cy=".8" rx="8.5" ry="2"/></g>`;
const gull = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-2 0 Q-1 -1.3 0 0 Q1 -1.3 2 0"/>`;
const wave = (x, y, w) => `<path d="M${x} ${y} q${w / 4} -${w / 6} ${w / 2} 0 t${w / 2} 0"/>`;
const H = 13; // chân trời
const SEA = `<svg viewBox="0 0 140 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>`
  + `<linearGradient id="tp-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc8ee"/><stop offset="1" stop-color="#e2f5ff"/></linearGradient>`
  + `<linearGradient id="tp-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fdcea"/><stop offset=".25" stop-color="#4cb9d2"/><stop offset="1" stop-color="#1b7c9e"/></linearGradient>`
  + `<radialGradient id="tp-sun"><stop offset="0" stop-color="#fff8d0"/><stop offset="1" stop-color="#fff8d0" stop-opacity="0"/></radialGradient></defs>`
  + `<rect width="140" height="${H}" fill="url(#tp-sky)"/><rect y="${H}" width="140" height="${100 - H}" fill="url(#tp-sea)"/>`
  // mặt trời có tia, mây nhỏ (ở xa) trong dải trời
  + `<circle cx="100" cy="6" r="8" fill="url(#tp-sun)"/>`
  + `<g stroke="#ffd43b" stroke-width=".5" stroke-linecap="round">${ring(12, (a) => { const p = (d) => [100 + d * Math.cos(a * Math.PI / 180), 6 + d * Math.sin(a * Math.PI / 180)].map((v) => v.toFixed(2)); const [x1, y1] = p(4), [x2, y2] = p(5.6); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; })}</g>`
  + `<circle cx="100" cy="6" r="3" fill="#ffe066" stroke="#fcc419" stroke-width=".4"/>`
  + `<g fill="#fff">${puff(40, 7, .45)}${puff(53, 4, .3)}${puff(84, 8, .4)}${puff(118, 5, .3)}${puff(20, 5, .35)}</g>`
  // đảo đá vôi xa ở chân trời + vệt sáng dưới mặt trời
  + `<g fill="#8fbfad"><path d="M26 ${H} Q27 9 29 10 Q30 7 32 9.5 Q33 8.5 34 ${H}Z"/><path d="M104 ${H} Q105 10 107 10.5 Q108 8 110 10 Q112 9 113 ${H}Z"/><path d="M76 ${H} Q77 11 78.5 11.5 Q79.5 10.5 80.5 ${H}Z"/></g>`
  + `<g stroke="#fff" stroke-width=".4" stroke-linecap="round" opacity=".8"><line x1="96" y1="14.2" x2="104" y2="14.2"/><line x1="97.5" y1="15.6" x2="103" y2="15.6"/><line x1="99" y1="17" x2="101.5" y2="17"/></g>`
  // gợn sóng và bọt trắng rải trên mặt biển, nhỏ dần về phía xa
  + `<g fill="none" stroke="#fff" stroke-width=".45" stroke-linecap="round" opacity=".65">${[[30, 18, 3], [62, 16, 2.5], [88, 18, 3], [118, 17, 2.5], [4, 24, 4], [16, 34, 5], [6, 46, 5], [20, 56, 4], [3, 64, 6], [130, 24, 4], [122, 36, 5], [134, 48, 5], [118, 60, 4], [132, 68, 6], [8, 92, 7], [28, 97, 6], [36, 88, 5], [104, 96, 6], [116, 85, 5], [135, 95, 4], [60, 98, 6], [80, 96, 5]].map((w) => wave(...w)).join('')}</g>`
  // đàn hải âu bay trên biển (sườn trái) và một cánh buồm nhỏ ở xa (sườn phải)
  + `<g fill="none" stroke="#2f3e4e" stroke-width=".45" stroke-linecap="round">${gull(12, 28, 1)}${gull(17, 31, .8)}${gull(9, 32.5, .7)}${gull(128, 43, .8)}${gull(132, 40, .6)}</g>`
  + `<g transform="translate(124 28) scale(.45)"><path d="M-6 0 H6 L4.5 2 H-4.5Z" fill="#6b3d1f"/><line x1="0" y1="0" x2="0" y2="-10" stroke="#3e2210" stroke-width=".6"/><path d="M0 -9.5 Q-5 -7 -5.5 -1 H0Z" fill="#c4572b"/></g>`
  // thuyền buồm nâu (góc dưới trái)
  + `<g transform="translate(14 83)"><ellipse cx="1" cy="3" rx="10" ry="1.6" fill="#145f7a" opacity=".35"/><path d="M-8 0 H8 L6 3 H-6Z" fill="#6b3d1f"/><path d="M-8 0 H8" stroke="#3e2210" stroke-width=".6"/>`
  + `<line x1="-1" y1="0" x2="-1" y2="-14" stroke="#3e2210" stroke-width=".6"/><line x1="4.5" y1="0" x2="4.5" y2="-9" stroke="#3e2210" stroke-width=".5"/>`
  + `<path d="M-1 -13.5 Q-7 -11 -7.5 -1.5 H-1Z" fill="#c4572b"/><path d="M4.5 -8.5 Q1 -6 .8 -1.5 H4.5Z" fill="#d9733a"/>`
  + `<g stroke="#8a3517" stroke-width=".35"><line x1="-1" y1="-10.5" x2="-6" y2="-9.5"/><line x1="-1" y1="-7" x2="-7" y2="-6.4"/><line x1="-1" y1="-3.8" x2="-7.3" y2="-3.5"/><line x1="4.5" y1="-4.8" x2="1.4" y2="-4.4"/></g>`
  + `<path d="M-9 3.6 q2 -.8 4 0 t4 0 t4 0 t4 0 t4 0" fill="none" stroke="#fff" stroke-width=".45" opacity=".8"/></g>`
  // thuyền thúng có người đội nón lá (góc dưới phải)
  + `<g transform="translate(124 88)"><ellipse cx="0" cy="1.4" rx="6" ry="1.4" fill="#145f7a" opacity=".45"/>`
  + `<path d="M-5 0 Q0 4.2 5 0Z" fill="#8a5a2b"/><ellipse cx="0" cy="0" rx="5" ry="1.3" fill="#a87440" stroke="#5e3b18" stroke-width=".4"/>`
  + `<g stroke="#5e3b18" stroke-width=".25"><path d="M-3.5 .4 Q-3 2 -2 2.6"/><path d="M0 1.3 V3"/><path d="M3.5 .4 Q3 2 2 2.6"/></g>`
  + `<rect x="-.9" y="-3.6" width="1.8" height="3.2" rx=".6" fill="#3a6ea5"/><circle cx="0" cy="-4.3" r=".9" fill="#f1c9a0"/>`
  + `<path d="M-2.4 -4.4 L0 -6.6 L2.4 -4.4Z" fill="#e8c77a" stroke="#a8843a" stroke-width=".25"/>`
  + `<line x1="1" y1="-2.6" x2="5.5" y2="2.5" stroke="#5e3b18" stroke-width=".4"/></g>`
  + `</svg>`;

// ---------- Phố cổ đêm đèn lồng: sông đêm, dãy nhà cổ ở mép trên, hoa đăng trôi, thuyền gỗ ----------
const lantern = (x, y, s, c = '#e8402a') => `<g transform="translate(${x} ${y}) scale(${s})"><line y1="-2.2" y2="-1.4" stroke="#3a2a1a" stroke-width=".2"/>`
  + `<circle r="2.6" fill="url(#tp-glow)"/><ellipse rx="1.1" ry="1.4" fill="${c}"/><ellipse rx=".45" ry="1.4" fill="#ffd27a" opacity=".35"/>`
  + `<rect x="-.6" y="-1.55" width="1.2" height=".3" fill="#3a2a1a"/><rect x="-.6" y="1.25" width="1.2" height=".3" fill="#3a2a1a"/><line y1="1.55" y2="2.4" stroke="#ffd43b" stroke-width=".2"/></g>`;
const hoaDang = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="3.4" fill="url(#tp-glow)"/><ellipse cy=".3" rx="1.7" ry=".7" fill="#c2185b"/>`
  + `<path d="M-1.5 .1 Q-1.1 -1.4 -.4 -.2 Q0 -1.9 .4 -.2 Q1.1 -1.4 1.5 .1Z" fill="#f48fb1"/><circle cy="-.5" r=".3" fill="#fff3b0"/>`
  + `<path d="M-1 1.4 h2" stroke="#ffd27a" stroke-width=".25" opacity=".5"/></g>`;
const PH = 14;
const pho = `<svg viewBox="0 0 140 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>`
  + `<linearGradient id="tp-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1633"/><stop offset="1" stop-color="#2a3a66"/></linearGradient>`
  + `<linearGradient id="tp-river" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d4e6e"/><stop offset="1" stop-color="#061a30"/></linearGradient>`
  + `<radialGradient id="tp-glow"><stop offset="0" stop-color="#ffd27a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>`
  + `<rect width="140" height="${PH}" fill="url(#tp-night)"/><rect y="${PH}" width="140" height="${100 - PH}" fill="url(#tp-river)"/>`
  // sao + trăng khuyết
  + `<g fill="#fff">${[[22, 3], [33, 6], [48, 2], [58, 7], [70, 3], [84, 6], [91, 2], [114, 4], [126, 7], [8, 6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".3"/>`).join('')}</g>`
  + `<circle cx="104" cy="5.5" r="2.8" fill="#fff4c9"/><circle cx="105.3" cy="4.7" r="2.5" fill="#0f1d3d"/>`
  // dãy nhà cổ tường vàng mái ngói, cửa sổ sáng đèn, đèn lồng dưới hiên
  + Array.from({ length: 20 }, (_, k) => { const x = k * 7, h = 4 + (k % 3); return `<rect x="${x}" y="${PH - h}" width="6.8" height="${h}" fill="${k % 2 ? '#b8903a' : '#a67f30'}"/>`
    + `<path d="M${x - .4} ${PH - h} L${x + 3.4} ${PH - h - 2} L${x + 7.2} ${PH - h}Z" fill="#4a1f16"/><rect x="${x + 1.2}" y="${PH - h + 1}" width="1.6" height="1.4" fill="#ffd27a"/>`
    + `<rect x="${x + 4}" y="${PH - 2.6}" width="1.6" height="2.6" fill="#3a1d10"/>`; }).join('')
  + [10, 24, 38, 52, 66, 80, 94, 108, 122, 136].map((x, k) => lantern(x, PH + .6, .55, k % 3 === 1 ? '#f2b705' : '#e8402a')).join('')
  // ánh đèn in xuống sông
  + `<g stroke="#ffd27a" stroke-linecap="round" opacity=".35">${[6, 20, 34, 48, 90, 104, 118, 132].map((x, k) => `<line x1="${x}" y1="${PH + 3 + (k % 2)}" x2="${x + 3}" y2="${PH + 3 + (k % 2)}" stroke-width=".5"/><line x1="${x + 1}" y1="${PH + 5}" x2="${x + 2.4}" y2="${PH + 5}" stroke-width=".4"/>`).join('')}</g>`
  + `<g fill="none" stroke="#7fb3d5" stroke-width=".35" stroke-linecap="round" opacity=".4">${[[4, 30, 5], [16, 44, 5], [6, 58, 6], [126, 30, 5], [130, 50, 5], [118, 62, 5], [30, 96, 6], [100, 96, 6]].map((w) => wave(...w)).join('')}</g>`
  // hoa đăng trôi
  + [[8, 26, 1], [20, 36, .8], [12, 50, .9], [24, 62, .7], [130, 24, .9], [120, 40, 1], [134, 56, .8], [122, 70, .7], [40, 92, .8], [96, 94, .9], [60, 97, .7], [78, 98, .6]].map((p) => hoaDang(...p)).join('')
  // thuyền gỗ có mui, đèn lồng ở mũi (góc dưới trái)
  + `<g transform="translate(15 84)"><ellipse cx="0" cy="2.6" rx="10" ry="1.4" fill="#000" opacity=".3"/><path d="M-9 0 Q0 4 9 0 Q0 1.4 -9 0Z" fill="#5b3a1f"/>`
  + `<path d="M-9 0 Q0 1.4 9 0" fill="none" stroke="#2e1d0f" stroke-width=".4"/><path d="M-4 .5 Q0 -5 4 .5Z" fill="#3b2a1a"/><path d="M-3 .4 Q0 -3.6 3 .4" fill="none" stroke="#6b4a2a" stroke-width=".3"/>`
  + `${lantern(7.5, -1.8, .6)}<line x1="7.5" y1="-3.2" x2="7.5" y2=".2" stroke="#2e1d0f" stroke-width=".3"/></g>`
  // khóm sen (góc dưới phải)
  + `<g transform="translate(124 88)">${[[-4, 0, 2.6], [2, -1.6, 2.2], [3.6, 2, 1.8], [-1, 3, 1.6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2f6b3a"/><path d="M${x} ${y} L${x + r} ${y - .4} L${x + r} ${y + .4}Z" fill="#1d4e6e"/>`).join('')}`
  + `<g transform="translate(-.5 -.2)"><path d="M-1.4 0 Q-1 -2 0 -.6 Q1 -2 1.4 0 Q0 1 -1.4 0Z" fill="#f48fb1"/><path d="M-.6 -.3 Q0 -2.2 .6 -.3Z" fill="#fce4ec"/></g></g>`
  + `</svg>`;

// ---------- Ruộng bậc thang Tây Bắc: núi rừng mây ở mép trên; từng bậc ruộng có bờ đất, lúa xanh / lúa chín / mạ non / ruộng nước; nhà sàn, trâu, đống rơm, cò ----------
const RH = 12;
// Lúa vẽ bằng pattern: nền màu + những khóm lúa nhỏ xếp hàng; ruộng nước: mặt nước sáng có mạ cấy thành hàng.
const ricePat = (id, bg, ink, tip) => `<pattern id="${id}" width="2.2" height="1.5" patternUnits="userSpaceOnUse"><rect width="2.2" height="1.5" fill="${bg}"/>`
  + `<path d="M.5 1.2 L.35 .45 M.55 1.2 L.7 .4 M1.6 .55 L1.45 -.2 M1.65 .55 L1.8 -.25 M1.6 2.05 L1.45 1.3 M1.65 2.05 L1.8 1.25" stroke="${ink}" stroke-width=".22" stroke-linecap="round"/>`
  + `<circle cx=".52" cy=".42" r=".14" fill="${tip}"/><circle cx="1.62" cy="-.23" r=".14" fill="${tip}"/><circle cx="1.62" cy="1.27" r=".14" fill="${tip}"/></pattern>`;
const RICE_DEFS = ricePat('tp-rg', '#6fae34', '#4a8424', '#93cc4e') + ricePat('tp-ry', '#e0b334', '#b8861e', '#f6d660') + ricePat('tp-rl', '#a2d04e', '#73a83a', '#c4e676')
  + `<pattern id="tp-rw" width="2.4" height="1.6" patternUnits="userSpaceOnUse"><rect width="2.4" height="1.6" fill="#8ccad0"/><circle cx=".6" cy=".5" r=".22" fill="#4f9a3a"/><circle cx="1.8" cy="1.3" r=".22" fill="#4f9a3a"/></pattern>`;
const FIELD = ['tp-rg', 'tp-ry', 'tp-rl', 'tp-rg', 'tp-rw', 'tp-ry', 'tp-rl'];
const contour = (k) => { const y0 = RH + 1.5 + k * 3.6 + Math.sin(k * 1.7) * .7, a1 = 1.4 + (k % 3) * .5, ph = k * 37, ph2 = k * 23; const pts = [];
  for (let x = -2; x <= 142; x += 3.5) pts.push([x, y0 + a1 * Math.sin((x + ph) / 12) + .5 * Math.sin((x * 1.6 + ph2) / 8)]);
  return pts; };
const line = (pts, dy = 0) => pts.map(([x, y], n) => `${n ? 'L' : 'M'}${x} ${(y + dy).toFixed(2)}`).join(' ');
const back = (pts, dy) => pts.slice().reverse().map(([x, y]) => `L${x} ${(y + dy).toFixed(2)}`).join(' ');
const terraces = Array.from({ length: 25 }, (_, k) => { const c = contour(k), d = line(c), f = FIELD[(k * 3 + (k >> 2)) % FIELD.length];
  return `<path d="${d} L142 102 L-2 102Z" fill="url(#${f})"/>`
    + (f === 'tp-rw' ? `<path d="${line(c, 1.4)}" fill="none" stroke="#fff" stroke-width=".3" stroke-dasharray="3 5" opacity=".7"/>` : '')
    + `<path d="${d} ${back(c, .85)}Z" fill="#5f6e2c"/><path d="${line(c, .85)}" fill="none" stroke="#3f4a1c" stroke-width=".18"/>`
    + `<path d="${d}" fill="none" stroke="#4d7a22" stroke-width=".3"/><path d="${line(c, -.25)}" fill="none" stroke="#eef3c4" stroke-width=".16" opacity=".7"/>`; }).join('');
const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx=".6" cy="1.2" rx="2.6" ry=".9" fill="#2f4a18" opacity=".35"/><rect x="-.2" y="-.4" width=".4" height="1.4" fill="#5a3d22"/>`
  + `<circle cx="-.9" cy="-.9" r="1.3" fill="#3f7a2c"/><circle cx=".9" cy="-1" r="1.3" fill="#3f7a2c"/><circle cx="0" cy="-1.9" r="1.4" fill="#4f8f34"/><circle cx="-.4" cy="-2.2" r=".6" fill="#6aa848"/></g>`;
const hay = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx=".5" cy=".9" rx="2.4" ry=".7" fill="#3e5a1a" opacity=".35"/><path d="M-2 .8 Q-2 -1.6 0 -3.2 Q2 -1.6 2 .8Z" fill="#e0b94e"/>`
  + `<path d="M-2 .8 Q-1.6 -1 0 -3.2" fill="none" stroke="#f4d77a" stroke-width=".3"/><path d="M-1.4 -.6 H1.4 M-1.8 .3 H1.8" stroke="#b48f2a" stroke-width=".2"/><line x1="0" y1="-3.2" x2="0" y2="-4" stroke="#5a3d22" stroke-width=".25"/></g>`;
const egret = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="1" ry=".55" fill="#fff"/><path d="M.7 -.2 Q1.1 -1.3 .8 -1.6" fill="none" stroke="#fff" stroke-width=".3"/><path d="M.8 -1.6 L1.5 -1.5" stroke="#f2b705" stroke-width=".18"/><path d="M-.2 .5 V1.2 M.2 .5 V1.2" stroke="#333" stroke-width=".1"/></g>`;
const farmer = (x, y) => `<g transform="translate(${x} ${y})"><ellipse cx=".4" cy=".9" rx="1.6" ry=".4" fill="#2f5a5a" opacity=".3"/><path d="M-.5 .9 Q-.6 -.2 0 -.3 Q.6 -.2 .5 .9Z" fill="#3a4f7a"/>`
  + `<circle r="1.6" cy="-.9" fill="#e8c77a" stroke="#a8843a" stroke-width=".2"/><circle r=".9" cy="-.9" fill="none" stroke="#c9a55a" stroke-width=".15"/><circle r=".22" cy="-.9" fill="#a8843a"/></g>`;
const ruong = `<svg viewBox="0 0 140 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>`
  + `<linearGradient id="tp-hsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd1ee"/><stop offset="1" stop-color="#eef8ff"/></linearGradient>`
  + `<linearGradient id="tp-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4fbff" stop-opacity=".35"/><stop offset="1" stop-color="#f4fbff" stop-opacity="0"/></linearGradient>${RICE_DEFS}</defs>`
  + `<rect width="140" height="100" fill="url(#tp-hsky)"/>`
  // 3 lớp núi xa → gần, lớp gần có rừng; dải mây mù vắt ngang chân núi
  + `<path d="M0 ${RH} L0 6 Q7 1.5 14 5 Q22 0 31 4.5 Q40 -.5 50 5 Q60 2 70 5 Q82 0 94 4.5 Q104 1.5 114 5 Q126 0 140 4 V${RH}Z" fill="#b4c9d6"/>`
  + `<path d="M0 ${RH} L0 8 Q9 4 18 7.5 Q28 3.5 38 7.5 Q50 4 62 8 Q76 4.5 88 7.5 Q100 3.5 112 7.5 Q125 4.5 140 7 V${RH}Z" fill="#87a9a4"/>`
  + `<path d="M0 ${RH + 1} L0 9.6 Q10 6.5 20 9.6 Q30 7.2 40 9.8 Q52 6.8 64 9.8 Q78 7.2 90 9.8 Q102 6.8 114 9.8 Q126 7.2 140 9.4 V${RH + 1}Z" fill="#5f8c66"/>`
  + `<g fill="#3f6e48">${Array.from({ length: 36 }, (_, k) => { const x = 2 + k * 4 + (k % 3), y = 10 + (k % 2) * .6; return `<path d="M${x} ${y} l.9 -2 l.9 2Z"/>`; }).join('')}</g>`
  + `<g fill="#fff"><ellipse cx="22" cy="8.6" rx="10" ry="1" opacity=".75"/><ellipse cx="86" cy="7.6" rx="12" ry=".9" opacity=".7"/><ellipse cx="126" cy="9.4" rx="9" ry=".9" opacity=".7"/><ellipse cx="55" cy="11" rx="14" ry=".8" opacity=".55"/></g>`
  + terraces
  + `<rect y="${RH}" width="140" height="24" fill="url(#tp-haze)"/>`
  // cây, đống rơm, người cấy, cò trắng
  + tree(5, 38, 1) + tree(9, 41, .8) + tree(133, 30, 1) + tree(128, 33, .75) + tree(36, 22, .6)
  + hay(22, 54, 1.4) + hay(27, 56.5, 1.1) + hay(118, 50, 1.4)
  + farmer(18, 44) + farmer(23, 46.5) + farmer(121, 59)
  + egret(30, 47, .9) + egret(114, 44, .8) + egret(126, 66, .8)
  + `<g fill="none" stroke="#fff" stroke-width=".5" stroke-linecap="round">${gull(12, 26, 1)}${gull(16, 29, .8)}${gull(126, 38, .9)}</g>`
  // nhà sàn (góc dưới trái): cột gỗ, cầu thang, vách nứa, mái gianh, khói bếp, bắp ngô treo hiên
  + `<g transform="translate(15 82)"><ellipse cx="1" cy="4.8" rx="10" ry="1.4" fill="#3e5a1a" opacity=".35"/>`
  + `<g stroke="#4a3018" stroke-width=".7">${[-6, -2, 2, 6].map((x) => `<line x1="${x}" y1="0" x2="${x}" y2="4.6"/>`).join('')}</g>`
  + `<g stroke="#6b4a26" stroke-width=".35"><line x1="7.5" y1="4.8" x2="5.4" y2=".4"/><line x1="9" y1="4.8" x2="6.9" y2=".4"/>${[1.4, 2.6, 3.8].map((y) => `<line x1="${5.6 + (4.6 - y) * .1}" y1="${y}" x2="${7.4 + (4.8 - y) * .3}" y2="${y}"/>`).join('')}</g>`
  + `<rect x="-7.4" y=".2" width="14.8" height=".7" fill="#5a3d22"/><rect x="-7" y="-4" width="14" height="4.3" fill="#b0824a"/>`
  + `<g stroke="#8a6034" stroke-width=".22">${[-6, -5, -4, -3, -2, 2, 3, 4, 5, 6].map((x) => `<line x1="${x}" y1="-4" x2="${x}" y2=".3"/>`).join('')}<line x1="-7" y1="-2" x2="7" y2="-2"/></g>`
  + `<rect x="-1.3" y="-3.2" width="2.6" height="3.5" fill="#3e2610"/><rect x="3" y="-3" width="2" height="1.4" fill="#3e2610"/>`
  + `<path d="M-10.5 -3.4 L-5.2 -10.4 H5.2 L10.5 -3.4Z" fill="#9a7a44"/><path d="M-5.2 -10.4 H5.2 L4 -11.2 H-4Z" fill="#7d6236"/>`
  + `<g stroke="#7a5f30" stroke-width=".22" opacity=".8">${[-9, -6.5, -4, -1.5, 1, 3.5, 6, 8.5].map((x) => `<line x1="${x}" y1="-3.6" x2="${(x * .55).toFixed(2)}" y2="-10.2"/>`).join('')}</g>`
  + `<path d="M-10.5 -3.4 H10.5" stroke="#5a4020" stroke-width=".4"/>`
  + `<g fill="#f2c230">${[-6.4, -5.6].map((x) => `<ellipse cx="${x}" cy="-2.6" rx=".35" ry=".8"/>`).join('')}</g>`
  + `<g fill="#e9eef2" opacity=".75"><circle cx="3" cy="-12" r=".9"/><circle cx="3.8" cy="-13.6" r="1.1"/><circle cx="3.2" cy="-15.4" r="1.3"/></g></g>`
  // trâu (góc dưới phải) có cò đậu trên lưng
  + `<g transform="translate(124 88)"><ellipse cx="0" cy="3" rx="6.4" ry="1.1" fill="#3e5a1a" opacity=".35"/>`
  + `<g stroke="#2f2f2f" stroke-width=".9" stroke-linecap="round"><line x1="-3" y1="0" x2="-3.2" y2="2.8"/><line x1="-1.6" y1="0" x2="-1.4" y2="2.8"/><line x1="2.2" y1="0" x2="2" y2="2.8"/><line x1="3.4" y1="0" x2="3.6" y2="2.8"/></g>`
  + `<ellipse cx="0" cy="-.4" rx="4.8" ry="2.3" fill="#4a4a4a"/><ellipse cx="-.6" cy="-1.4" rx="3.6" ry=".9" fill="#6a6a6a" opacity=".6"/><ellipse cx="5.4" cy="-1.2" rx="1.6" ry="1.2" fill="#555"/>`
  + `<circle cx="5.9" cy="-1.5" r=".18" fill="#111"/><ellipse cx="6.7" cy="-.8" rx=".5" ry=".35" fill="#777"/>`
  + `<path d="M4.6 -2.1 Q3 -4.4 5 -4.2 M6.2 -2.1 Q7.8 -4.4 5.8 -4.2" fill="none" stroke="#e8e0cc" stroke-width=".45" stroke-linecap="round"/>`
  + `<path d="M-4.8 -.6 Q-6.4 .4 -6 1.8" fill="none" stroke="#4d4d4d" stroke-width=".35"/>${egret(-1, -2.9, .7)}</g>`
  + `</svg>`;

// Chân bàn nền Ruộng: bàn đặt trên thửa ruộng cao nhất có bờ đất dày; bên ngoài là ruộng nước cấy mạ; cỏ mọc ven bờ, bó mạ, nước chảy tràn qua góc bờ.
const terraceBase = () => `<defs><clipPath id="tp-pad"><path d="${dia(BC + 2.6, BX + 6.5, BY + 4.6)}"/></clipPath></defs>`
  + `<path d="${dia(BC + 2.6, BX + 6.5, BY + 4.6)}" fill="url(#tp-rw)" stroke="#5f8a2a" stroke-width=".5"/>`
  + `<g clip-path="url(#tp-pad)" stroke="#fff" stroke-width=".25" opacity=".6"><line x1="-46" y1="20" x2="-30" y2="20"/><line x1="30" y1="22" x2="44" y2="22"/><line x1="-8" y1="37" x2="6" y2="37"/></g>`
  + `<path d="M${L[0]} ${L[1]} L${B[0]} ${B[1]} L${B[0]} ${B[1] + 1.9} L${L[0]} ${L[1] + 1.9}Z" fill="#9a7446"/><path d="M${B[0]} ${B[1]} L${R[0]} ${R[1]} L${R[0]} ${R[1] + 1.9} L${B[0]} ${B[1] + 1.9}Z" fill="#7a5a32"/>`
  + `<g stroke="#5d4222" stroke-width=".15" opacity=".7"><path d="M${L[0]} ${L[1] + 1} L${B[0]} ${B[1] + 1} L${R[0]} ${R[1] + 1}"/></g>`
  + `<path d="${DOCK}" fill="url(#tp-rg)"/><path d="${DOCK}" fill="none" stroke="#5f8a2a" stroke-width=".55"/>`;
const tuft = ([x, y], s = 1) => `<path transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${s})" d="M-.8 0 L-1 -1.2 M-.3 0 L-.4 -1.6 M.2 0 L.4 -1.4 M.7 0 L1 -1" stroke="#4f8a2c" stroke-width=".25" stroke-linecap="round" fill="none"/>`;
const terraceFront = () => [.08, .2, .33, .47, .6, .72, .86].map((f, k) => tuft(along(L, B, f), k % 2 ? .8 : 1)).join('') + [.12, .27, .4, .53, .67, .8, .93].map((f, k) => tuft(along(B, R, f), k % 2 ? 1 : .8)).join('')
  // nước tràn qua góc bờ phía trước
  + `<path d="M-.6 ${(B[1] + .2).toFixed(2)} Q-.4 ${(B[1] + 1.3).toFixed(2)} -.9 ${(B[1] + 2.6).toFixed(2)} M.6 ${(B[1] + .2).toFixed(2)} Q.4 ${(B[1] + 1.3).toFixed(2)} .9 ${(B[1] + 2.6).toFixed(2)}" stroke="#d9f0f2" stroke-width=".35" fill="none"/>`
  + `<ellipse cx="0" cy="${(B[1] + 2.9).toFixed(2)}" rx="1.8" ry=".45" fill="none" stroke="#fff" stroke-width=".2" opacity=".8"/>`
  // bó mạ để trên bờ
  + [[-20, 22.6], [24, 21.4]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M-.6 0 L-1 -2 M0 0 L0 -2.4 M.6 0 L1 -2 M-.3 0 L-.5 -2.2 M.3 0 L.5 -2.2" stroke="#6fae3a" stroke-width=".3" stroke-linecap="round"/><rect x="-.6" y="-.7" width="1.2" height=".35" fill="#c8a66a"/><path d="M-.7 0 Q0 .6 .7 0" fill="#8a6538"/></g>`).join('');

// ---------- Tết hoa đào: sân gạch Bát Tràng, hiên nhà gỗ mái ngói treo đèn lồng và câu đối, cành đào, chậu mai, mâm ngũ quả, dây pháo, bánh chưng ----------
const TH = 9;
// Hoa 5 cánh: cánh hình giọt có viền đậm, nhị hoa toả ra; nụ hoa là chấm tròn nhỏ.
const flower = (x, y, r, c, edge, mid, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})">${ring(5, (a) => `<ellipse cx="0" cy="${(-r * .52).toFixed(2)}" rx="${(r * .4).toFixed(2)}" ry="${(r * .55).toFixed(2)}" fill="${c}" stroke="${edge}" stroke-width="${(r * .07).toFixed(2)}" transform="rotate(${a})"/>`)}`
  + `${ring(8, (a) => `<line x1="0" y1="0" x2="0" y2="${(-r * .42).toFixed(2)}" stroke="${mid}" stroke-width="${(r * .06).toFixed(2)}" transform="rotate(${a + 20})"/><circle cy="${(-r * .44).toFixed(2)}" r="${(r * .07).toFixed(2)}" fill="#ffe066" transform="rotate(${a + 20})"/>`)}<circle r="${(r * .16).toFixed(2)}" fill="${mid}"/></g>`;
const bud = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><path d="M${x - r * .7} ${y + r * .6} Q${x} ${y + r * 1.4} ${x + r * .7} ${y + r * .6}" fill="#5a7d2a"/>`;
const leaf = (x, y, s, rot) => `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0 0 Q1 -.7 2 0 Q1 .7 0 0Z" fill="#6a9a3a"/>`;
const peach = (x, y, r, rot) => flower(x, y, r, '#f9b6cf', '#e0729a', '#c2185b', rot);
const apricot = (x, y, r, rot) => flower(x, y, r, '#ffd43b', '#f0a800', '#e8590c', rot);
const lixi = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><line y1="-2.2" y2="-1" stroke="#c9a227" stroke-width=".12"/><rect x="-.7" y="-1" width="1.4" height="2" rx=".15" fill="#d62828"/><circle cy=".1" r=".38" fill="#f2c94c"/></g>`;
const lantern2 = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><line y1="-3" y2="-1.9" stroke="#3a170f" stroke-width=".22"/><rect x="-.7" y="-2" width="1.4" height=".4" fill="#c9a227"/>`
  + `<ellipse rx="1.9" ry="1.7" fill="#e53935"/><path d="M-1.1 -1.6 Q-1.6 0 -1.1 1.6 M0 -1.7 V1.7 M1.1 -1.6 Q1.6 0 1.1 1.6" stroke="#b71c1c" stroke-width=".18" fill="none"/>`
  + `<ellipse cx="-.6" cy="-.5" rx=".5" ry=".9" fill="#ff8a80" opacity=".5"/><rect x="-.7" y="1.6" width="1.4" height=".4" fill="#c9a227"/>`
  + `<path d="M-.4 2 V3.6 M0 2 V3.9 M.4 2 V3.6" stroke="#f2c94c" stroke-width=".18"/></g>`;
const fruit = (x, y, r, c, hi) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - r * .35}" cy="${y - r * .35}" r="${r * .35}" fill="${hi}" opacity=".6"/>`;
const tet = `<svg viewBox="0 0 140 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>`
  // gạch Bát Tràng: 4 viên một ô lặp, mỗi viên một sắc đỏ gạch, mạch vữa sáng, mép trên sáng
  + `<pattern id="tp-brick" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#d9ab84"/>`
  + [[0, 0, '#c4623b'], [5, 0, '#b9572f'], [0, 5, '#bf5d36'], [5, 5, '#c96c44']].map(([x, y, c]) => `<rect x="${x + .25}" y="${y + .25}" width="4.5" height="4.5" fill="${c}"/><rect x="${x + .25}" y="${y + .25}" width="4.5" height=".5" fill="#d47a52" opacity=".7"/><rect x="${x + .25}" y="${y + 4.25}" width="4.5" height=".5" fill="#9c4526" opacity=".5"/>`).join('')
  + `<circle cx="2" cy="3" r=".3" fill="#9c4526" opacity=".5"/><circle cx="7.6" cy="7.2" r=".25" fill="#9c4526" opacity=".5"/><rect x="4.75" y="6" width=".5" height="1.2" fill="#7a9a4a" opacity=".5"/></pattern></defs>`
  + `<rect width="140" height="100" fill="url(#tp-brick)"/>`
  // hiên nhà: mái ngói âm dương, xà gỗ, cột gỗ, đèn lồng, câu đối chữ vàng
  + `<rect width="140" height="${TH}" fill="#4a1d12"/>`
  + `<g>${Array.from({ length: 47 }, (_, k) => `<path d="M${k * 3} 0 h2.6 v${TH - 2.6} q-1.3 1 -2.6 0Z" fill="${k % 2 ? '#8a3a26' : '#7a3121'}"/><line x1="${k * 3 + .5}" y1="0" x2="${k * 3 + .5}" y2="${TH - 2.8}" stroke="#a5523a" stroke-width=".3" opacity=".6"/>`).join('')}</g>`
  + `<rect y="${TH - 1.6}" width="140" height="1.8" fill="#5a2a16"/><rect y="${TH - 1.6}" width="140" height=".4" fill="#8a5030"/>`
  + [8, 60, 80, 132].map((x) => `<rect x="${x - 1}" y="${TH}" width="2" height="4" fill="#6b3a1f"/><rect x="${x - 1.3}" y="${TH + 3.6}" width="2.6" height=".8" fill="#9a6a3a"/>`).join('')
  + [28, 48, 92, 112].map((x) => `<rect x="${x - 1.4}" y="${TH + .2}" width="2.8" height="9" rx=".2" fill="#c62828" stroke="#f2c94c" stroke-width=".2"/><g stroke="#f2c94c" stroke-width=".25" fill="none">${[1.4, 3.6, 5.8, 7.8].map((y) => `<path d="M${x - .6} ${TH + y} q.6 -.6 1.2 0 M${x} ${TH + y - .5} v1"/>`).join('')}</g>`).join('')
  + [18, 38, 70, 102, 122].map((x) => lantern2(x, TH + 3.2, .9)).join('')
  // cành đào (sườn trái): cành xù xì, hoa nở, nụ, lá non
  + `<g fill="none" stroke-linecap="round"><path d="M-3 20 Q6 22 12 30 Q16 36 22 40 Q28 46 30 54" stroke="#3e2416" stroke-width="1.6"/><path d="M-3 20 Q6 22 12 30 Q16 36 22 40 Q28 46 30 54" stroke="#6b4a32" stroke-width=".5" transform="translate(-.3 -.3)"/>`
  + `<path d="M8 25 Q13 20 20 21" stroke="#3e2416" stroke-width=".8"/><path d="M13 32 Q6 37 4 46" stroke="#3e2416" stroke-width=".8"/><path d="M22 40 Q28 37 32 38" stroke="#3e2416" stroke-width=".7"/><path d="M4 46 Q3 50 5 53" stroke="#3e2416" stroke-width=".5"/></g>`
  + leaf(19, 21, 1, -20) + leaf(6, 40, 1, 110) + leaf(29, 37, .9, -10) + leaf(26, 50, .9, 60)
  + [[3, 21, 1.8, 0], [9, 23.6, 1.6, 20], [15, 21.4, 1.5, 40], [20, 21.4, 1.3, 10], [14, 29.6, 1.7, 30], [9, 35.4, 1.5, 5], [5, 42, 1.6, 50], [19, 37.6, 1.6, 15], [24, 43.4, 1.5, 70], [30, 38.6, 1.3, 25], [28, 50, 1.6, 45], [4.6, 51, 1.2, 10]].map((f) => peach(...f)).join('')
  + [[12, 19.6, .5], [23, 22.4, .45], [6.8, 31, .5], [3.4, 47.6, .45], [32.6, 37.8, .45], [29.6, 55, .5], [17, 34, .45]].map(([x, y, r]) => bud(x, y, r, '#f06292')).join('')
  // chậu mai vàng (sườn phải): chậu sứ men lam, cành, hoa, nụ, lì xì treo
  + `<g transform="translate(126 46)"><ellipse cx=".6" cy="6.2" rx="6" ry="1.4" fill="#3a170f" opacity=".3"/><path d="M-4.4 1 h8.8 l-1.2 5 h-6.4Z" fill="#2f5fa8"/><path d="M-4.6 .6 h9.2 v.8 h-9.2Z" fill="#e8eef7"/>`
  + `<path d="M-3.2 3.4 q.8 -1 1.6 0 t1.6 0 t1.6 0 t1.6 0" fill="none" stroke="#e8eef7" stroke-width=".3"/><circle cx="0" cy="4.6" r=".5" fill="none" stroke="#e8eef7" stroke-width=".25"/>`
  + `<ellipse cx="0" cy=".9" rx="4.2" ry=".5" fill="#5a3a22"/>`
  + `<g fill="none" stroke="#3e2416" stroke-linecap="round"><path d="M0 1 Q-1 -4 -5 -8.5" stroke-width=".8"/><path d="M0 1 Q1 -5 4 -11" stroke-width=".8"/><path d="M0 0 Q3 -2 7.5 -4.4" stroke-width=".6"/><path d="M-1 -3 Q-5 -3 -8.4 -1" stroke-width=".6"/><path d="M2.6 -7 Q5 -8 6.6 -10" stroke-width=".45"/></g>`
  + [[-5, -8.5, 1.3, 0], [-3, -6, 1.1, 30], [4, -11, 1.3, 10], [2, -7.4, 1.2, 50], [7.5, -4.4, 1.2, 20], [5, -2.8, 1.1, 0], [-8.4, -1, 1.2, 40], [-6, -2.6, 1.1, 15], [.2, -4.4, 1.1, 60], [6.6, -10, 1.1, 30], [-7, -9.4, 1, 5]].map((f) => apricot(...f)).join('')
  + [[-4, -10, .35], [5.6, -12.2, .35], [8.8, -5, .35], [-9.4, -2, .35], [1.6, -9.6, .3]].map(([x, y, r]) => bud(x, y, r, '#f2c230')).join('')
  + lixi(-2.2, -4.4, -8) + lixi(4.6, -5.8, 10) + `</g>`
  // mâm ngũ quả (mép dưới, cạnh góc bàn)
  + `<g transform="translate(100 93)"><ellipse cx=".6" cy="1.6" rx="6.4" ry="2" fill="#3a170f" opacity=".3"/><ellipse rx="6" ry="2.4" fill="#b8860b"/><ellipse rx="5.2" ry="1.9" fill="#d4a017"/>`
  + `<path d="M-4.6 -.4 Q-3 -3.6 -.6 -1.2 M-3.8 .2 Q-2 -3 .2 -.6" stroke="#f2d23c" stroke-width="1" fill="none" stroke-linecap="round"/>`
  + fruit(1.6, -.8, 1.8, '#9bc53d', '#d4ec8a') + fruit(-1.6, .4, 1, '#f08c00', '#ffd08a') + fruit(3.8, .6, .9, '#f08c00', '#ffd08a') + fruit(.4, 1, .8, '#e03131', '#ff8a8a')
  + `<path d="M1.6 -2.6 l.2 -.7" stroke="#5a3a22" stroke-width=".25"/></g>`
  // cánh hoa rơi
  + `<g>${[[6, 60, '#f9b6cf'], [14, 66, '#f9b6cf'], [30, 60, '#f9b6cf'], [36, 24, '#f9b6cf'], [120, 30, '#ffd43b'], [132, 62, '#ffd43b'], [108, 74, '#ffd43b'], [40, 94, '#f9b6cf'], [98, 96, '#ffd43b'], [70, 98, '#f9b6cf'], [22, 70, '#f9b6cf'], [124, 76, '#ffd43b']].map(([x, y, c]) => `<ellipse cx="${x}" cy="${y}" rx=".75" ry=".42" fill="${c}" transform="rotate(${x * 7} ${x} ${y})"/>`).join('')}</g>`
  // dây pháo đỏ (góc dưới trái) và xác pháo
  + `<g transform="translate(8 72) rotate(28)"><line x1="0" y1="-3" x2="0" y2="21" stroke="#6b4a16" stroke-width=".3"/>`
  + Array.from({ length: 11 }, (_, k) => `<g transform="translate(0 ${k * 1.9}) rotate(${k % 2 ? 18 : -18})"><rect x="${k % 2 ? .2 : -2.6}" y="-.5" width="2.4" height="1" rx=".4" fill="#e53935"/><rect x="${k % 2 ? .2 : -2.6}" y="-.5" width="2.4" height=".3" fill="#ff8a80" opacity=".6"/><rect x="${k % 2 ? 2.4 : -2.8}" y="-.5" width=".3" height="1" fill="#f2c94c"/></g>`).join('')
  + `<path d="M0 -3 Q-1 -5 1 -6" fill="none" stroke="#f2c94c" stroke-width=".4"/></g>`
  + `<g fill="#e53935">${[[20, 92, 20], [24, 96, -30], [28, 90, 60], [17, 97, 10], [31, 95, -50]].map(([x, y, a]) => `<rect x="${x}" y="${y}" width=".9" height=".5" transform="rotate(${a} ${x} ${y})"/>`).join('')}</g>`
  // bánh chưng (góc dưới phải): lá dong xanh có gân, lạt giang buộc 4 sợi, chồng 2 cái
  + [[131, 84, 8], [125, 90, 14]].map(([x, y, rot]) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(.8)"><rect x="-4.2" y="-3.4" width="9" height="9" fill="#000" opacity=".22"/>`
    + `<rect x="-4.6" y="-4.6" width="9.2" height="9.2" rx=".5" fill="#2f6b2a"/><rect x="-4" y="-4" width="8" height="8" fill="#3f8a36"/><g stroke="#5fae4a" stroke-width=".18">${[-3, -2, -1, 1, 2, 3].map((v) => `<line x1="${v}" y1="-4" x2="${v * .6}" y2="0"/><line x1="${v}" y1="4" x2="${v * .6}" y2="0"/>`).join('')}</g>`
    + `<g stroke="#e9dca8" stroke-width=".55">${[-1.8, 1.8].map((v) => `<line x1="${v}" y1="-4.8" x2="${v}" y2="4.8"/><line x1="-4.8" y1="${v}" x2="4.8" y2="${v}"/>`).join('')}</g><path d="M1.8 1.8 l1 1.4 M1.8 1.8 l1.5 .5" stroke="#e9dca8" stroke-width=".4"/></g>`).join('')
  + `</svg>`;

// Chân bàn nền Tết: chiếu cói hoa trải dưới bàn: mặt chiếu đan nong mốt, 3 dải viền đỏ / xanh / vàng, hoa văn góc, tua chiếu ở hai mép trước.
const matBase = () => { const M = dia(BC + 1.4, BX + 4.6, BY + 3.2);
  return `<defs><pattern id="tp-mat" width="1.6" height="1.6" patternUnits="userSpaceOnUse"><rect width="1.6" height="1.6" fill="#ecd29a"/><path d="M0 .4 H.8 M.8 1.2 H1.6" stroke="#d2b06a" stroke-width=".35"/><path d="M1.2 0 V.8 M.4 .8 V1.6" stroke="#f6e2b4" stroke-width=".35"/></pattern>`
    + `<clipPath id="tp-matc"><path d="${M}"/></clipPath></defs>`
    + `<path d="${M}" fill="url(#tp-mat)"/>`
    + `<g clip-path="url(#tp-matc)" fill="none">${[[1.2, '#c62828', 1.1], [2.5, '#2f9e44', .5], [3.3, '#f2c94c', .45]].map(([o, c, w]) => `<path d="${dia(BC + 1.4, BX + 4.6 - o * 1.7, BY + 3.2 - o)}" stroke="${c}" stroke-width="${w}"/>`).join('')}</g>`
    + `<path d="${M}" fill="none" stroke="#a8843a" stroke-width=".35"/>`; };
const matFront = () => { const ML = [-(BX + 4.6), BC + 1.4], MB = [0, BC + 1.4 + BY + 3.2], MR = [BX + 4.6, BC + 1.4];
  const fringe = (P, Q) => Array.from({ length: 22 }, (_, k) => { const [x, y] = along(P, Q, (k + .5) / 22); return `<line x1="${x.toFixed(2)}" y1="${y.toFixed(2)}" x2="${(x + .15).toFixed(2)}" y2="${(y + 1).toFixed(2)}"/>`; }).join('');
  return `<g stroke="#c9a55a" stroke-width=".22" stroke-linecap="round">${fringe(ML, MB)}${fringe(MB, MR)}</g>`
    + [ML, MB, MR].map(([x, y], k) => flower(x + [3.6, 0, -3.6][k], y + [0, -2.4, 0][k], 1.1, '#c62828', '#8e1b1b', '#f2c94c')).join(''); };

// ---------- Nền giữa bàn: nối tiếp cảnh của từng bộ nền (ANam chốt), trống đồng in hoà vào chất liệu ----------
// Khung 100×100 nằm phẳng trên mặt bàn (xoay / nghiêng cùng bàn). Pattern / gradient tp-rw, tp-mat, tp-glow lấy từ tranh cảnh / chân bàn cùng nền đang hiện.
const CV = (body) => `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${body}</svg>`;
const fish = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})" fill="#0b5a6e" opacity=".28"><ellipse rx="2.6" ry="1"/><path d="M2.4 0 L4.2 -1.2 L4.2 1.2Z"/></g>`;
const starfish = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})">${ring(5, (a) => `<ellipse cx="0" cy="-1.3" rx=".55" ry="1.4" fill="${c}" transform="rotate(${a})"/>`)}<circle r=".6" fill="${c}"/></g>`;
const CENTER = {
  // Phá nước xanh ngọc giữa bãi cát: viền cát, bọt sóng, vệt nắng loang dưới nước, cá bơi; trống đồng như hoa văn khắc trên cát dưới đáy.
  bien: CV(`<defs><radialGradient id="tp-lagoon" cx=".5" cy=".48" r=".6"><stop offset="0" stop-color="#a8f2ec"/><stop offset=".55" stop-color="#4cc9d3"/><stop offset="1" stop-color="#1f9bb5"/></radialGradient></defs>`
    + `<rect width="100" height="100" fill="#f2dca6"/><g fill="#e2c486" opacity=".7">${[[8, 12], [90, 20], [14, 88], [86, 90], [50, 4], [4, 50], [96, 56], [52, 96]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".7"/>`).join('')}</g>`
    + `<rect x="6" y="6" width="88" height="88" rx="16" fill="#cfeee6"/><rect x="8" y="8" width="84" height="84" rx="14" fill="url(#tp-lagoon)"/>`
    + `<rect x="7" y="7" width="86" height="86" rx="15" fill="none" stroke="#fff" stroke-width="1.1" stroke-dasharray="3 2" opacity=".85"/>`
    + drum('#effffb', .42)
    + `<g fill="none" stroke="#fff" stroke-width=".5" opacity=".35">${[[18, 22], [62, 16], [78, 40], [20, 64], [70, 78], [40, 84], [84, 66], [30, 40]].map(([x, y]) => `<path d="M${x} ${y} q3 -2 6 0 t6 0 q-2 3 -6 2"/>`).join('')}</g>`
    + fish(26, 30, 20) + fish(72, 30, 160) + fish(68, 72, -30)
    + starfish(4, 4, 1.4, '#ff8c42') + starfish(96, 95, 1.2, '#ff6b6b') + `<g fill="#fff4e0" stroke="#d9a45a" stroke-width=".25"><path d="M95 4 q2 3 0 5 q-2 -2 0 -5Z"/><path d="M3 95 q3 1 2 3 q-3 0 -2 -3Z"/></g>`),
  // Mặt sông đêm giữa kè đá: ánh đèn vàng in xuống nước, hoa đăng trôi; trống đồng là ánh vàng phản chiếu.
  pho: CV(`<defs><radialGradient id="tp-nightwater" cx=".5" cy=".5" r=".65"><stop offset="0" stop-color="#245d80"/><stop offset="1" stop-color="#071c32"/></radialGradient></defs>`
    + `<rect width="100" height="100" fill="#6b7580"/><g stroke="#4b545d" stroke-width=".4">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => `<line x1="${k * 11}" y1="0" x2="${k * 11}" y2="5"/><line x1="${k * 11 + 5}" y1="95" x2="${k * 11 + 5}" y2="100"/><line x1="0" y1="${k * 11 + 3}" x2="5" y2="${k * 11 + 3}"/><line x1="95" y1="${k * 11 + 7}" x2="100" y2="${k * 11 + 7}"/>`).join('')}</g>`
    + `<rect x="5" y="5" width="90" height="90" rx="3" fill="url(#tp-nightwater)"/><rect x="5" y="5" width="90" height="90" rx="3" fill="none" stroke="#3a4148" stroke-width="1"/>`
    + drum('#ffd27a', .3)
    + `<g stroke="#ffd27a" stroke-linecap="round" opacity=".35">${[[14, 20, 8], [70, 14, 10], [82, 50, 7], [12, 70, 9], [60, 86, 8], [36, 30, 6]].map(([x, y, w]) => `<line x1="${x}" y1="${y}" x2="${x + w}" y2="${y}" stroke-width=".7"/><line x1="${x + 1.5}" y1="${y + 1.8}" x2="${x + w - 2}" y2="${y + 1.8}" stroke-width=".5"/>`).join('')}</g>`
    + [[20, 14, 1.3], [80, 24, 1.1], [88, 70, 1.2], [16, 84, 1.2], [56, 90, 1], [12, 46, 1], [70, 60, .9], [34, 66, .9]].map((p) => hoaDang(...p)).join('')),
  // Thửa ruộng nước vừa cấy: mặt nước in trời mây, mạ cấy thành hàng, bờ đất cỏ quanh; trống đồng như được cấy bằng mạ đậm.
  ruong: CV(`<defs><linearGradient id="tp-skyref" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".6" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`
    + `<rect width="100" height="100" fill="#8a6538"/><rect x="1.2" y="1.2" width="97.6" height="97.6" fill="#7aa83f"/>`
    + `<rect x="4" y="4" width="92" height="92" rx="4" fill="#9a7446"/><rect x="5.5" y="5.5" width="89" height="89" rx="3" fill="url(#tp-rw)"/><rect x="5.5" y="5.5" width="89" height="89" rx="3" fill="url(#tp-skyref)"/>`
    + `<g fill="#fff" opacity=".45"><ellipse cx="30" cy="24" rx="12" ry="3.4"/><ellipse cx="38" cy="22" rx="7" ry="2.6"/><ellipse cx="72" cy="66" rx="11" ry="3"/><ellipse cx="64" cy="64" rx="6" ry="2.2"/></g>`
    + drum('#2f6b22', .5)
    + egret(18, 80, 1.6) + egret(84, 18, 1.4) + farmer(80, 82) + farmer(86, 78)
    + `<g stroke="#5f8a2a" stroke-width=".35" stroke-linecap="round">${[[6, 30], [6, 62], [94, 40], [94, 76], [40, 6], [70, 94]].map(([x, y]) => `<path d="M${x - .8} ${y} l-.3 -1.4 M${x} ${y} l0 -1.8 M${x + .8} ${y} l.3 -1.4"/>`).join('')}</g>`),
  // Chiếu cói hoa trải giữa sân: mặt chiếu đan, viền đỏ / xanh / vàng, trống đồng in đỏ như hoa văn chiếu, cánh đào mai rơi, phong lì xì.
  tet: CV(`<rect width="100" height="100" fill="url(#tp-mat)"/>`
    + `<g fill="none"><rect x="2" y="2" width="96" height="96" stroke="#c62828" stroke-width="2.4"/><rect x="5" y="5" width="90" height="90" stroke="#2f9e44" stroke-width="1"/><rect x="6.8" y="6.8" width="86.4" height="86.4" stroke="#f2c94c" stroke-width=".8"/></g>`
    + [[3.5, 3.5], [96.5, 3.5], [3.5, 96.5], [96.5, 96.5]].map(([x, y]) => flower(x, y, 2.2, '#c62828', '#8e1b1b', '#f2c94c')).join('')
    + drum('#c62828', .55)
    + `<g>${[[18, 22, '#f9b6cf'], [80, 16, '#ffd43b'], [86, 64, '#f9b6cf'], [14, 74, '#ffd43b'], [60, 88, '#f9b6cf'], [30, 52, '#f9b6cf'], [72, 40, '#ffd43b'], [44, 14, '#ffd43b'], [24, 90, '#f9b6cf']].map(([x, y, c]) => `<ellipse cx="${x}" cy="${y}" rx="1.4" ry=".8" fill="${c}" transform="rotate(${x * 9} ${x} ${y})"/>`).join('')}</g>`
    + peach(84, 84, 2.6, 20) + apricot(16, 14, 2.4, 10) + lixi(88, 30, -18) + lixi(12, 60, 14)),
};

// Bộ nền chủ phòng chọn ở sảnh chờ: cảnh quanh bàn + nền chân bàn (cát / bến gỗ / bờ ruộng / chiếu hoa); base / front: phần vẽ thêm dưới và trước thành bàn. Màu giữa bàn đặt trong CSS main.js (.th-<id> .field).
export const THEMES = {
  bien: { name: 'Biển đảo', center: CENTER.bien, scene: SEA, ground: { fill: '#f2dca6', stroke: '#fff', ring: '#fff' } },
  pho: { name: 'Phố cổ đêm đèn lồng', center: CENTER.pho, scene: pho, ground: { fill: '#98a1a8', stroke: '#454c53', ring: '#ffd27a', base: () => dockBase, front: () => dockFront } },
  ruong: { name: 'Ruộng bậc thang', center: CENTER.ruong, scene: ruong, ground: { fill: '#a7d3d3', stroke: '#5f8a2a', ring: '#e8f5c8', base: terraceBase, front: terraceFront } },
  tet: { name: 'Tết hoa đào', center: CENTER.tet, scene: tet, ground: { fill: 'none', stroke: 'none', ring: '#c62828', base: matBase, front: matFront } },
};

// ---------- Khối bàn cờ: thành gỗ 2 mặt, nền chân bàn theo bộ nền, bóng đổ ----------
// Đơn vị cqw, gốc = tâm bàn. Bàn 66cqw xoay 45° rồi nghiêng 55° thành hình thoi nửa rộng D = 33·√2, nửa cao Hh = D·cos55° (khớp screenOf ở main.js).
const D = 33 * Math.SQRT2, Hh = D * Math.cos((55 * Math.PI) / 180), T = 2.4;
const dia = (cy, dx, dy) => `M${-dx} ${cy} L0 ${cy + dy} L${dx} ${cy} L0 ${cy - dy}Z`;
// Bến gỗ phố cổ (nền Phố cổ): ván gỗ xám bạc phơi sương cho khác màu thành bàn nâu; mép bến dày, cọc buộc thuyền nối dây thừng,
// đèn lồng đứng ở 3 góc nhìn thấy, quầng sáng in trên ván và mặt sông, gợn nước quanh cọc, một chiếc xuồng buộc ở mép phải.
const BX = D + 3.4, BY = Hh + 2.4, BC = T + 1.6, BT = 1.5; // nửa rộng, nửa cao, tâm y, bề dày của bến
const L = [-BX, BC], B = [0, BC + BY], R = [BX, BC];
const along = (P, Q, f) => [P[0] + f * (Q[0] - P[0]), P[1] + f * (Q[1] - P[1])];
const DOCK = dia(BC, BX, BY);
const planks = (() => { const len = Math.hypot(BX, BY), ux = BX / len, uy = BY / len, out = [];
  for (let k = -24; k <= 24; k++) { const cx = k * 1.25 * ux, cy = BC - k * 1.25 * uy; // dải ván song song cạnh trái-dưới, xếp lần theo cạnh dưới-phải
    out.push(`<line x1="${(cx - 60 * ux).toFixed(2)}" y1="${(cy - 60 * uy).toFixed(2)}" x2="${(cx + 60 * ux).toFixed(2)}" y2="${(cy + 60 * uy).toFixed(2)}" stroke="${k % 3 ? '#6f777e' : '#5d646b'}" stroke-width="${k % 3 ? .18 : .28}"/>`);
    if (k % 2 === 0) out.push(`<rect x="${(cx - 1.2).toFixed(2)}" y="${(cy + (k % 4 ? 8 : -12)).toFixed(2)}" width="2.4" height=".9" fill="#a9b2b9" opacity=".55" transform="rotate(30.2 ${cx.toFixed(2)} ${cy.toFixed(2)})"/>`); }
  return out.join(''); })();
const post = ([x, y]) => `<ellipse cx="${x.toFixed(2)}" cy="${(y + BT + .9).toFixed(2)}" rx="1.2" ry=".35" fill="none" stroke="#9cc6e0" stroke-width=".18" opacity=".5"/>`
  + `<rect x="${(x - .38).toFixed(2)}" y="${(y - 1.1).toFixed(2)}" width=".76" height="${(BT + 2).toFixed(2)}" fill="#2f3439"/><rect x="${(x - .38).toFixed(2)}" y="${(y - 1.1).toFixed(2)}" width=".25" height="${(BT + 2).toFixed(2)}" fill="#5a6168"/>`
  + `<ellipse cx="${x.toFixed(2)}" cy="${(y - 1.1).toFixed(2)}" rx=".38" ry=".18" fill="#7b848b"/>`;
const rope = (P, Q) => `<path d="M${P[0].toFixed(2)} ${(P[1] - .7).toFixed(2)} Q${((P[0] + Q[0]) / 2).toFixed(2)} ${((P[1] + Q[1]) / 2 + .9).toFixed(2)} ${Q[0].toFixed(2)} ${(Q[1] - .7).toFixed(2)}" fill="none" stroke="#c8a66a" stroke-width=".2"/>`;
const POSTS = [.15, .35, .55, .75].map((f) => along(L, B, f)).concat([.25, .45, .65, .85].map((f) => along(B, R, f)));
const standLamp = ([x, y]) => `<ellipse cx="${x}" cy="${y + .3}" rx="4.5" ry="2.2" fill="url(#tp-glow)" opacity=".8"/><line x1="${x}" y1="${y}" x2="${x}" y2="${y - 4}" stroke="#2b2118" stroke-width=".35"/>`
  + `<line x1="${x - .8}" y1="${y}" x2="${x + .8}" y2="${y}" stroke="#2b2118" stroke-width=".35"/><line x1="${x}" y1="${y - 4}" x2="${x + 1.1}" y2="${y - 4}" stroke="#2b2118" stroke-width=".3"/>${lantern(x + 1.1, y - 2.2, .62)}`;
const dockBase = `<defs><clipPath id="tp-dock"><path d="${DOCK}"/></clipPath><linearGradient id="tp-dk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a7b0b7"/><stop offset="1" stop-color="#858e95"/></linearGradient></defs>`
  // mép bến dày (2 mặt) + quầng đèn in xuống sông
  + `<path d="M${L[0]} ${L[1]} L${B[0]} ${B[1]} L${B[0]} ${B[1] + BT} L${L[0]} ${L[1] + BT}Z" fill="#5b636a"/><path d="M${B[0]} ${B[1]} L${R[0]} ${R[1]} L${R[0]} ${R[1] + BT} L${B[0]} ${B[1] + BT}Z" fill="#454c53"/>`
  + [L, B, R].map(([x, y]) => `<ellipse cx="${x}" cy="${y + BT + 2.4}" rx="3" ry="1" fill="url(#tp-glow)" opacity=".7"/>`).join('')
  + `<path d="${DOCK}" fill="url(#tp-dk)"/><g clip-path="url(#tp-dock)">${planks}</g>`
  + `<path d="${DOCK}" fill="none" stroke="#454c53" stroke-width=".5"/><path d="M${L[0]} ${L[1]} L${B[0]} ${B[1]} L${R[0]} ${R[1]}" fill="none" stroke="#c3cbd1" stroke-width=".25"/>`
  // quầng đèn ấm trên mặt ván
  + [[-BX + 6, BC + 1.5], [0, BC + BY - 3], [BX - 6, BC + 1.5]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="3" fill="url(#tp-glow)" opacity=".55"/>`).join('');
const dockFront = POSTS.map(post).join('') + POSTS.slice(0, 3).map((P, k) => rope(P, POSTS[k + 1])).join('') + POSTS.slice(4, 7).map((P, k) => rope(P, POSTS[k + 5])).join('')
  // xuồng nhỏ buộc ở mép phải, dây thừng nối vào cọc
  + `<g transform="translate(37 ${(BC + 13.5).toFixed(2)}) rotate(-30)"><path d="M-5 0 Q0 2.4 5 0 Q0 .8 -5 0Z" fill="#6b4a2a"/><path d="M-5 0 Q0 .8 5 0" fill="none" stroke="#3a2614" stroke-width=".3"/>`
  + `<line x1="-2" y1=".5" x2="2" y2=".5" stroke="#3a2614" stroke-width=".25"/><ellipse cx="0" cy="1.6" rx="5.6" ry=".6" fill="none" stroke="#9cc6e0" stroke-width=".18" opacity=".5"/></g>`
  + `<path d="M${POSTS[6][0].toFixed(2)} ${(POSTS[6][1] - .5).toFixed(2)} Q36 ${(BC + 10).toFixed(2)} 33 ${(BC + 15.2).toFixed(2)}" fill="none" stroke="#c8a66a" stroke-width=".18"/>`
  + standLamp([-BX + 3.2, BC + .4]) + standLamp([0, BC + BY - 1.6]) + standLamp([BX - 3.2, BC + .4]);

export const slab = ({ fill, stroke, ring: rc, base, front }) => `<svg viewBox="-50 -35 100 70" aria-hidden="true"><defs>`
  + `<filter id="tp-blur" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.2"/></filter>`
  + `<linearGradient id="tp-wl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c99f5f"/><stop offset="1" stop-color="#9c733c"/></linearGradient>`
  + `<linearGradient id="tp-wr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6232"/><stop offset="1" stop-color="#634320"/></linearGradient></defs>`
  + `<path d="${dia(T + 2.6, D + 5, Hh + 3.6)}" fill="none" stroke="${rc}" stroke-width=".4" stroke-dasharray="2 1.4" opacity=".55"/>`
  + `<path d="${dia(T + 1.6, D + 3.4, Hh + 2.4)}" fill="${fill}" stroke="${stroke}" stroke-width=".7"/>`
  // bến gỗ: đường ván ngang
  + (base ? base() : '')
  + `<path d="${dia(T + 2.2, D + 1.2, Hh + .9)}" fill="#3a2a12" opacity=".45" filter="url(#tp-blur)"/>`
  + `<path d="M${-D} 0 L0 ${Hh} L0 ${Hh + T} L${-D} ${T}Z" fill="url(#tp-wl)"/>`
  + `<path d="M0 ${Hh} L${D} 0 L${D} ${T} L0 ${Hh + T}Z" fill="url(#tp-wr)"/>`
  + `<path d="M${-D} ${T / 2} L0 ${Hh + T / 2} L${D} ${T / 2}" fill="none" stroke="#3e2a12" stroke-width=".15" opacity=".5"/>`
  + `<path d="M${-D} 0 L0 ${Hh} L${D} 0" fill="none" stroke="#f3e2bf" stroke-width=".25"/>`
  + (front ? front() : '')
  + `</svg>`;
