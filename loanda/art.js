// Minh hoạ SVG chibi tự vẽ cho bộ bài Loạn Đả Viễn Tây (viewBox 64×64, nét mực nâu) + ý nghĩa từng lá.
import { HORSE } from '../cangua/board.js';
const S = 'stroke="#3b2a17" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"';
// Khối dùng lại: súng ngắn, súng dài, số tầm bắn, mặt chibi, mũ cao bồi.
const revolver = (x, y) => `<g transform="translate(${x} ${y})"><path d="M22 32q0 9 9 7l2-7" fill="none" ${S}/><path d="M12 29L5 46a3 3 0 0 0 2 4l8 3a3 3 0 0 0 4-2l7-20z" fill="#a8713a" ${S}/><path d="M9 17h41a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H34l-3 5H12q-5-7-3-16z" fill="#8a94a6" ${S}/><rect x="21" y="15" width="13" height="14" rx="3" fill="#c3cad6" ${S}/><path d="M22 22h11" stroke="#5b6473" stroke-width="2"/><path d="M38 21h10" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/><path d="M10 17l-3-5" ${S}/></g>`;
const rifle = ({ y = 0, scope = false, double = false }) => `<g transform="translate(0 ${y}) rotate(-14 32 30)"><path d="M2 32L18 24h10v9H20L5 44q-3-6-3-12z" fill="#a8713a" ${S}/><path d="M26 33q1 7 7 5l1-5" fill="none" ${S}/><rect x="24" y="22" width="38" height="6" rx="2" fill="#5b6473" ${S}/>${double ? `<rect x="24" y="16" width="38" height="6" rx="2" fill="#8a94a6" ${S}/>` : ''}<path d="M24 28h22v4a2 2 0 0 1-2 2H24z" fill="#c98a4b" ${S}/>${scope ? `<rect x="28" y="12" width="20" height="7" rx="3" fill="#3b3f4a" ${S}/><path d="M33 19v3M43 19v3" ${S}/>` : ''}</g>`;
const badge = (n) => `<circle cx="51" cy="51" r="10.5" fill="#e8383d" stroke="#fff" stroke-width="2.5"/><text x="51" y="52" font-size="15" font-weight="800" fill="#fff" text-anchor="middle" dominant-baseline="central" font-family="system-ui">${n}</text>`;
const chibi = (x, y, { hair, r = 17, mouth = '' }) => `<g transform="translate(${x} ${y}) scale(${r / 17})"><circle r="17" fill="#ffd8b5" ${S}/><path d="M-17 0Q-19-18 0-18 19-18 17 0 10-9 0-8-11-9-17 0Z" fill="${hair}" ${S}/><ellipse cx="-6" cy="2" rx="2.2" ry="3" fill="#2b2118"/><ellipse cx="6" cy="2" rx="2.2" ry="3" fill="#2b2118"/><ellipse cx="-11" cy="7" rx="2.8" ry="1.8" fill="#ff8fa3"/><ellipse cx="11" cy="7" rx="2.8" ry="1.8" fill="#ff8fa3"/>${mouth === 'o' ? '<ellipse cy="10" rx="2.4" ry="3.2" fill="#a61e1e"/>' : `<path d="${mouth === 'sad' ? 'M-4 11Q0 7 4 11' : 'M-4 8Q0 12 4 8'}" fill="none" stroke="#3b2a17" stroke-width="2" stroke-linecap="round"/>`}</g>`;
const hat = (x, y, fill) => `<g transform="translate(${x} ${y})"><path d="M-12 0Q-13-17-5-16 0-13 5-16 13-17 12 0Z" fill="${fill}" ${S}/><path d="M-25-3Q-14 3 0 2 14 3 25-3 22 7 0 7-22 7-25-3Z" fill="${fill}" ${S}/><path d="M-12-2Q0 2 12-2" fill="none" stroke="#ffc933" stroke-width="2.6"/></g>`;
const ART = {
  ban: revolver(-3, 6) + '<path d="M50 15l3 6 7-3-3 6 6 4-7 1 1 7-6-4-5 4 1-7-5-3 6-2z" fill="#ffc933" stroke="#e8590c" stroke-width="1.8" stroke-linejoin="round"/>',
  ne: chibi(25, 36, { hair: '#5c3317', mouth: 'o' }) + `<path d="M42 10h9a6 6 0 0 1 0 12h-9z" fill="#ffc933" ${S}/><path d="M27 12h10M31 19h6" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><path d="M46 40q6 6 0 14M53 38q8 8 0 18" fill="none" ${S}/>`,
  bangbo: `<rect x="10" y="24" width="44" height="16" rx="8" fill="#f2d6b3" ${S} transform="rotate(-30 32 32)"/><path d="M27 32h10M32 27v10" stroke="#c0392b" stroke-width="4" stroke-linecap="round" transform="rotate(-30 32 32)"/>`,
  ruou: `<rect x="16" y="18" width="24" height="34" rx="3" fill="#f0b429" ${S}/><path d="M16 22c0-8 24-8 24 0" fill="#fff" ${S}/><path d="M40 26h6a5 5 0 0 1 0 14h-6" fill="none" ${S}/><path d="M22 28v18M28 28v18M34 28v18" stroke="#c98a12" stroke-width="2"/>`,
  cuop: chibi(32, 38, { hair: '#2b2118' }) + `<path d="M17 42q15-5 30 0 0 12-15 18-15-6-15-18z" fill="#e8383d" ${S}/><path d="M23 48h2M31 47h2M39 48h2M28 53h2M36 53h2" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>${hat(32, 24, '#3b3550')}`,
  pha: `<path d="M32 6l5 14 14-6-6 14 14 5-14 5 6 14-14-6-5 14-5-14-14 6 6-14-14-5 14-5-6-14 14 6z" fill="#f08c00" ${S}/><circle cx="32" cy="32" r="7" fill="#ffd43b" ${S}/>`,
  duel: `<g transform="rotate(-28 32 34) scale(.86) translate(-4 0)">${revolver(0, 6)}</g><g transform="translate(64 0) scale(-1 1) rotate(-28 32 34) scale(.86) translate(-4 0)">${revolver(0, 6)}</g>`,
  loat: [8, 25, 42].map((y, i) => `<path d="M${26 - 5 * (i % 2)} ${y}h17q13 1 15 6-2 6-15 6h-17z" fill="#ffc933" ${S}/><path d="M${26 - 5 * (i % 2)} ${y}h7v12h-7z" fill="#c98a12" ${S}/><path d="M6 ${y + 4}h9M4 ${y + 10}h9" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`).join(''),
  phuckich: `<path d="M6 54q-5-12 6-16-2-14 11-14 5-10 15-6 11-2 11 9 12 2 9 14 5 7 0 13z" fill="#51a351" ${S}/><ellipse cx="25" cy="39" rx="5.4" ry="6.4" fill="#fff" ${S}/><ellipse cx="40" cy="39" rx="5.4" ry="6.4" fill="#fff" ${S}/><circle cx="26.5" cy="40" r="2.6" fill="#111"/><circle cx="41.5" cy="40" r="2.6" fill="#111"/><path d="M18 31l10 3M47 31l-10 3" ${S}/><path d="M14 47q3-4 6 0M46 48q3-4 6 0" fill="none" stroke="#2f7a2f" stroke-width="2.4" stroke-linecap="round"/>`,
  tiepte: `<rect x="10" y="22" width="44" height="30" rx="2" fill="#c98a4b" ${S}/><path d="M10 32h44M32 22v30M18 22l6-8h16l6 8" fill="none" ${S}/>`,
  tieptelon: `<rect x="8" y="24" width="34" height="20" rx="3" fill="#6d4c41" ${S}/><rect x="42" y="18" width="14" height="26" rx="2" fill="#6d4c41" ${S}/><circle cx="18" cy="48" r="5" fill="#3b2a17"/><circle cx="34" cy="48" r="5" fill="#3b2a17"/><circle cx="50" cy="48" r="5" fill="#3b2a17"/><path d="M14 24v-8h6v8" fill="#3b2a17"/>`,
  chophien: `<path d="M8 24h48l-4-10H12z" fill="#e8590c" ${S}/><path d="M12 24v28h40V24" fill="#f4e6c8" ${S}/><rect x="18" y="34" width="10" height="18" fill="#a1683a" ${S}/><rect x="34" y="32" width="12" height="10" fill="#90caf9" ${S}/>`,
  dam: `<path d="M50 8l2 8 8-3-4 7 7 4-8 2 2 8-7-5" fill="#ffc933" ${S}/><path d="M12 32c0-8 5-11 10-11h17c8 0 12 5 12 12v7c0 10-7 14-16 14H24c-7 0-12-5-12-12z" fill="#ffd8b5" ${S}/><path d="M22 21v12M32 21v12M42 22v11M14 40h22q5 0 5-5" fill="none" ${S}/><rect x="3" y="30" width="11" height="22" rx="3" fill="#2b8ae6" ${S}/>`,
  lach: `<path d="M22 14h18v20q14 3 16 10v8H22z" fill="#a8713a" ${S}/><path d="M20 52h38v5H20z" fill="#5c3317" ${S}/><path d="M22 21h18" stroke="#ffc933" stroke-width="4"/><path d="M24 40Q6 42 4 24q6 3 8 2-3-4-1-9 9 9 14 9z" fill="#fff" ${S}/><path d="M44 14h12M46 22h12" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>`,
  ruoumanh: `<path d="M26 8h12v10l6 8v28H20V26l6-8z" fill="#7b4b2a" ${S}/><rect x="22" y="32" width="20" height="12" fill="#f4e6c8" ${S}/><path d="M28 38h8" ${S}/>`,
  bantia: rifle({ scope: true, y: 8 }) + `<circle cx="44" cy="15" r="10" fill="#fff" fill-opacity=".6" stroke="#e8383d" stroke-width="3"/><path d="M44 1v28M30 15h28" stroke="#e8383d" stroke-width="2.4" stroke-linecap="round"/>`,
  taydai: `<rect x="3" y="22" width="9" height="22" rx="3" fill="#8a94a6" ${S}/><path d="M12 33l4-9 5 18 5-18 5 18 4-9" fill="none" stroke="#3b2a17" stroke-width="5" stroke-linejoin="round"/><path d="M12 33l4-9 5 18 5-18 5 18 4-9" fill="none" stroke="#dfe6ec" stroke-width="2" stroke-linejoin="round"/><path d="M36 26q2-9 12-9 13 0 13 14 0 17-14 17-10 0-11-8z" fill="#e8383d" ${S}/><path d="M37 38q8 2 9-6" fill="none" ${S}/><ellipse cx="51" cy="23" rx="4" ry="2.6" fill="#fff" fill-opacity=".5"/>`,
  ruounong: `<path d="M26 6h12v12l6 8v30H20V26l6-8z" fill="#9c3d1a" ${S}/><path d="M32 44c-6-6 2-10 0-16 6 4 8 10 0 16z" fill="#ffb347" ${S}/>`,
  audai: `<path d="M10 46q-8-6 0-13-3-12 9-12 4-11 15-7 12-3 14 8 12 1 8 13 6 9-4 14-6 8-16 4-10 6-17-1-7 1-9-6z" fill="#fffaf0" ${S}/><path d="M20 30l7 7M27 30l-7 7M38 30l7 7M45 30l-7 7" ${S}/><path d="M26 46q3-4 6 0t6 0" fill="none" ${S}/><path d="M50 6l2 5 5 0-4 4 2 5-5-3-5 3 2-5-4-4 5 0z" fill="#ffc933" ${S}/><path d="M9 8l1.6 4 4 0-3 3 1 4-3.6-2-3.6 2 1-4-3-3 4 0z" fill="#ffc933" stroke="#3b2a17" stroke-width="1.6"/>`,
  sunggiau: `<g transform="rotate(-58 32 32) translate(2 -4) scale(.9)">${revolver(0, 6)}</g><path d="M10 32h44v14q0 14-22 15-22-1-22-15z" fill="#a8713a" ${S}/><path d="M10 32h44v7H10z" fill="#8a5a2b" ${S}/><path d="M16 46q2 9 16 10 14-1 16-10" fill="none" stroke="#ffe0a6" stroke-width="2" stroke-dasharray="3 3"/>`,
  binhnuoc: `<ellipse cx="32" cy="38" rx="18" ry="16" fill="#8d6e63" ${S}/><rect x="28" y="12" width="8" height="10" fill="#c9b48f" ${S}/><path d="M16 34h32" ${S}/><path d="M22 18l-8 6M42 18l8 6" ${S}/>`,
  mu: `<ellipse cx="32" cy="42" rx="28" ry="8" fill="#a1683a" ${S}/><path d="M18 42c0-14 4-24 14-24s14 10 14 24" fill="#8d5a2b" ${S}/><path d="M19 36h26" stroke="#3b2a17" stroke-width="4"/>`,
  xetho: `<path d="M8 22c8-10 40-10 48 0v18H8z" fill="#f4e6c8" ${S}/><path d="M8 40h48" ${S}/><circle cx="18" cy="48" r="7" fill="#a1683a" ${S}/><circle cx="46" cy="48" r="7" fill="#a1683a" ${S}/>`,
  dao: `<path d="M10 54l26-26 6 6-26 26z" fill="#6d4c41" ${S}/><path d="M36 28l18-20 2 2-14 24z" fill="#cfd8dc" ${S}/>`,
  kinhvien: `<rect x="6" y="26" width="34" height="12" rx="2" fill="#a1683a" ${S} transform="rotate(-18 23 32)"/><rect x="36" y="16" width="20" height="16" rx="3" fill="#8d6e63" ${S} transform="rotate(-18 46 24)"/><path d="M18 42l-6 14M26 40l4 16" ${S}/>`,
  chonap: chibi(32, 27, { hair: '#5c3317', r: 14 }) + hat(32, 16, '#a8713a') + `<path d="M4 60q-2-12 8-14 3-9 13-7 8-6 15 0 9-2 12 7 10 3 8 14z" fill="#adb5bd" ${S}/><path d="M14 53q4-4 8 0M36 48q5-4 9 1" fill="none" stroke="#6c757d" stroke-width="2.4" stroke-linecap="round"/>`,
  mucao: `<ellipse cx="32" cy="46" rx="26" ry="7" fill="#6d4c41" ${S}/><path d="M20 46V14c0-4 24-4 24 0v32" fill="#5d4037" ${S}/><path d="M20 38h24" stroke="#c9a227" stroke-width="4"/>`,
  tamthep: `<path d="M14 8h36v30c0 10-8 16-18 20-10-4-18-10-18-20z" fill="#b0bec5" ${S}/><circle cx="22" cy="16" r="2" fill="#3b2a17"/><circle cx="42" cy="16" r="2" fill="#3b2a17"/><circle cx="32" cy="44" r="2" fill="#3b2a17"/>`,
  bua: `<path d="M20 6c4 10 20 10 24 0" fill="none" ${S}/><circle cx="32" cy="36" r="16" fill="#f0b429" ${S}/><path d="M32 26l3 7h7l-6 4 2 7-6-4-6 4 2-7-6-4h7z" fill="#fff" ${S}/>`,
  sungbo: `<path d="M17 24Q3 24 4 8q6 9 17 8zM47 24q14 0 13-16-6 9-17 8z" fill="#fffaf0" ${S}/><path d="M32 12q19 0 18 20-2 12-6 20-4 8-12 8t-12-8q-4-8-6-20-1-20 18-20z" fill="#8a5a2b" ${S}/><path d="M20 15q12-10 24 0-2 10-12 11-10-1-12-11z" fill="#5c3317" ${S}/><circle cx="24" cy="34" r="2.8" fill="#111"/><circle cx="40" cy="34" r="2.8" fill="#111"/><path d="M20 28l7 3M44 28l-7 3" ${S}/><ellipse cx="32" cy="49" rx="11" ry="8" fill="#ffd8b5" ${S}/><circle cx="28" cy="48" r="1.8" fill="#3b2a17"/><circle cx="36" cy="48" r="1.8" fill="#3b2a17"/><circle cx="32" cy="56" r="3" fill="none" stroke="#ffc933" stroke-width="2"/>`,
  oquay: `<circle cx="32" cy="32" r="24" fill="#8a94a6" ${S}/><circle cx="32" cy="32" r="19" fill="#c3cad6"/>${[0, 60, 120, 180, 240, 300].map((a, i) => `<circle cx="32" cy="20" r="5" fill="${i % 2 ? '#3b3f4a' : '#ffc933'}" ${S} transform="rotate(${a} 32 32)"/>`).join('')}<circle cx="32" cy="32" r="3.4" fill="#5b6473" ${S}/>`,
  daibac: `<g transform="rotate(-20 30 30)"><path d="M10 20h38v20H10q-7-3-7-10t7-10z" fill="#4a5160" ${S}/><rect x="46" y="17" width="8" height="26" rx="3" fill="#5b6473" ${S}/><path d="M14 25h26" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/></g><circle cx="24" cy="47" r="12" fill="#a8713a" ${S}/><path d="M24 35v24M12 47h24M15.5 38.5l17 17M32.5 38.5l-17 17" stroke="#3b2a17" stroke-width="2"/><circle cx="24" cy="47" r="3.4" fill="#ffc933" ${S}/><circle cx="52" cy="51" r="7" fill="#343a40" ${S}/>`,
  vucong: `<path d="M24 34h16l16 22q-24 8-48 0z" fill="#e64980" ${S}/><path d="M13 50q5 5 10 0 5 5 9 0 5 5 9 0 5 5 10 0" fill="none" stroke="#ffd6e7" stroke-width="3" stroke-linecap="round"/>` + chibi(32, 21, { hair: '#a8432a', r: 13 }) + `<circle cx="44" cy="11" r="4.6" fill="#ff6b6b" ${S}/><circle cx="44" cy="11" r="1.6" fill="#ffc933"/>`,
  ngutram: `<rect x="8" y="18" width="48" height="32" rx="3" fill="#f4e6c8" ${S}/><path d="M8 20l24 16 24-16" fill="none" ${S}/><path d="M44 8l8 4-8 4" fill="none" ${S}/>`,
  treo: `<rect x="12" y="6" width="40" height="52" rx="2" fill="#f4e6c8" ${S}/><circle cx="32" cy="26" r="9" fill="#e9c49a" ${S}/><path d="M20 44h24M24 50h16" ${S}/><text x="32" y="17" font-size="9" font-weight="800" text-anchor="middle" fill="#9c3d1a" font-family="system-ui">$$$</text>`,
  daudoc: `<path d="M26 6h12v10l8 10v30H18V26l8-10z" fill="#5c940d" ${S}/><circle cx="32" cy="36" r="7" fill="#f4e6c8" ${S}/><path d="M28 35h1M35 35h1M29 40h6" ${S}/><path d="M24 50l16-4M24 46l16 4" ${S}/>`,
  sung2: revolver(0, 2) + badge(2),
  sung3: rifle({ y: 0 }) + badge(3),
  sung4: rifle({ y: 0, double: true }) + badge(4),
  sung5: rifle({ y: 4, scope: true }) + badge(5),
  lienthanh: `<path d="M18 42l-9 17M30 42l8 17M24 42v17" ${S}/>${[17, 24, 31].map((y) => `<rect x="26" y="${y}" width="34" height="6" rx="2" fill="#8a94a6" ${S}/>`).join('')}<rect x="44" y="14" width="5" height="26" rx="2" fill="#ffc933" ${S}/><rect x="8" y="13" width="22" height="28" rx="5" fill="#5b6473" ${S}/><circle cx="19" cy="27" r="6" fill="#ffc933" ${S}/><path d="M8 27H2" ${S}/>`,
  ngua: `<svg x="4" y="3" width="56" height="60" viewBox="0 0 100 100" style="--h:#c08552">${HORSE}</svg>`,
  ongnhom: `<rect x="8" y="26" width="40" height="12" rx="3" fill="#c9a227" ${S} transform="rotate(-20 28 32)"/><circle cx="50" cy="22" r="7" fill="#90caf9" ${S}/><path d="M18 46l-4 10M26 44l2 12" ${S}/>`,
  thung: `<ellipse cx="32" cy="14" rx="16" ry="5" fill="#a1683a" ${S}/><path d="M16 14v36c0 3 7 5 16 5s16-2 16-5V14" fill="#8d5a2b" ${S}/><path d="M16 26c0 3 7 5 16 5s16-2 16-5M16 40c0 3 7 5 16 5s16-2 16-5" fill="none" ${S}/>`,
  tu: chibi(32, 35, { hair: '#5c3317', mouth: 'sad', r: 19 }) + `${[8, 24, 40, 56].map((x) => `<path d="M${x} 8v50" stroke="#3b2a17" stroke-width="7"/><path d="M${x} 8v50" stroke="#aeb7c4" stroke-width="3"/>`).join('')}<rect x="3" y="4" width="58" height="7" rx="2" fill="#8a94a6" ${S}/><rect x="3" y="54" width="58" height="7" rx="2" fill="#8a94a6" ${S}/>`,
  no: `<rect x="14" y="26" width="10" height="26" rx="2" fill="#c0392b" ${S}/><rect x="27" y="26" width="10" height="26" rx="2" fill="#c0392b" ${S}/><rect x="40" y="26" width="10" height="26" rx="2" fill="#c0392b" ${S}/><path d="M32 26c0-8 6-10 10-16" ${S} fill="none"/><path d="M42 10l4-4M42 10l5 1M42 10l-1-5" stroke="#f08c00" stroke-width="2.5" stroke-linecap="round"/>`,
};

export const CARD = {
  ban: ['Bắn', 'Bắn 1 người trong tầm. Họ phải Né hoặc mất 1 máu. Mỗi lượt 1 lần.'],
  ne: ['Né', 'Chỉ đánh khi bị bắn / bắn loạt: tránh được 1 phát.'],
  bangbo: ['Băng bó', 'Hồi 1 máu, dùng bất kỳ lúc nào (cả lượt người khác). Hết máu mà còn lá này thì tự dùng để sống.'],
  ruou: ['Rượu mừng', 'Trong lượt mình, chọn: mọi người còn sống hồi 1 máu, hoặc riêng mình hồi 1 máu.'],
  cuop: ['Cướp', 'Lấy 1 lá của người ở khoảng cách 1 (trên tay hoặc trang bị).'],
  pha: ['Phá', 'Bỏ 1 lá của bất kỳ ai (trên tay hoặc trang bị).'],
  duel: ['Đấu tay đôi', 'Thách 1 người: hai bên lần lượt đánh Bắn, ai hết thì mất 1 máu.'],
  loat: ['Bắn loạt', 'Mọi người khác phải Né hoặc mất 1 máu.'],
  phuckich: ['Phục kích', 'Mọi người khác phải đánh Bắn hoặc mất 1 máu.'],
  tiepte: ['Tiếp tế', 'Bốc thêm 2 lá.'],
  tieptelon: ['Tiếp tế lớn', 'Bốc thêm 3 lá.'],
  chophien: ['Chợ phiên', 'Lật số lá bằng số người còn sống; lần lượt từ bạn, mỗi người lấy 1 lá.'],
  dam: ['Đấm', 'Đánh 1 người ở khoảng cách 1: họ phải Né hoặc mất 1 máu. Không tính lượt Bắn.'],
  lach: ['Lách người', 'Dùng như Né, rồi bốc thêm 1 lá.'],
  ruoumanh: ['Rượu mạnh', 'Bỏ kèm 1 lá trên tay: 1 người tự chọn (cả bạn) hồi 1 máu.'],
  bantia: ['Bắn tỉa', 'Bỏ kèm 1 lá trên tay: bắn 1 người ở bất kỳ khoảng cách nào (Né hoặc mất 1 máu). Không tính lượt Bắn.'],
  taydai: ['Tay dài', 'Bỏ kèm 1 lá trên tay: lấy 1 lá của bất kỳ ai (trên tay hoặc trang bị), không kể khoảng cách.'],
  ruounong: ['Rượu nồng', 'Bỏ kèm 1 lá trên tay: bạn hồi 2 máu.'],
  audai: ['Ẩu đả', 'Bỏ kèm 1 lá trên tay: mỗi người khác mất ngẫu nhiên 1 lá trên tay.'],
  sung2: ['Súng ngắn', 'Trang bị: tầm bắn 2.'], sung3: ['Súng trường', 'Trang bị: tầm bắn 3.'],
  sung4: ['Súng săn', 'Trang bị: tầm bắn 4.'], sung5: ['Súng xa', 'Trang bị: tầm bắn 5.'],
  lienthanh: ['Liên thanh', 'Trang bị: tầm 1, bắn không giới hạn mỗi lượt.'],
  ngua: ['Ngựa', 'Trang bị: người khác nhìn bạn xa thêm 1.'],
  ongnhom: ['Ống nhòm', 'Trang bị: bạn nhìn người khác gần lại 1.'],
  thung: ['Thùng gỗ', 'Trang bị: bị bắn thì lật bài, ra ♥ là né được.'],
  tu: ['Nhà tù', 'Đặt lên người khác (trừ Cảnh sát trưởng): đầu lượt lật ra ♥ mới thoát, không thì mất lượt.'],
  sunggiau: ['Súng giấu', 'Trang bị 1 lần: bỏ đi để bắn 1 người ở khoảng cách 1 và bốc 1 lá.'],
  binhnuoc: ['Bình nước', 'Trang bị 1 lần: bỏ đi để hồi 1 máu (trong lượt mình).'],
  mu: ['Mũ rộng vành', 'Trang bị 1 lần: bị bắn thì bỏ đi để né 1 phát.'],
  xetho: ['Xe thồ', 'Trang bị 1 lần: bỏ đi để lấy 1 lá của bất kỳ ai, không kể khoảng cách.'],
  dao: ['Dao găm', 'Trang bị 1 lần: bỏ đi để đánh 1 người trong tầm súng (Né hoặc mất 1 máu). Không tính lượt Bắn.'],
  kinhvien: ['Kính viễn vọng', 'Trang bị: như Ống nhòm, bạn nhìn người khác gần lại 1 (không đặt cùng Ống nhòm).'],
  chonap: ['Chỗ nấp', 'Trang bị: như Ngựa, người khác nhìn bạn xa thêm 1 (không đặt cùng Ngựa).'],
  mucao: ['Mũ cao', 'Trang bị 1 lần: bị bắn thì bỏ đi để né 1 phát.'],
  tamthep: ['Tấm thép', 'Trang bị 1 lần: bị bắn thì bỏ đi để né 1 phát.'],
  bua: ['Bùa hộ mệnh', 'Trang bị 1 lần: bị bắn thì bỏ đi để né 1 phát, rồi bốc 1 lá.'],
  sungbo: ['Súng săn bò', 'Trang bị 1 lần: bỏ đi để bắn 1 người ở bất kỳ khoảng cách nào. Không tính lượt Bắn.'],
  oquay: ['Súng ổ quay', 'Trang bị 1 lần: bỏ đi để bắn 1 người trong tầm súng. Không tính lượt Bắn.'],
  daibac: ['Đại bác', 'Trang bị 1 lần: bỏ đi để bắn loạt, mọi người khác phải Né hoặc mất 1 máu.'],
  vucong: ['Vũ công', 'Trang bị 1 lần: bỏ đi để phá 1 lá của bất kỳ ai (trên tay hoặc trang bị).'],
  ngutram: ['Ngựa trạm', 'Trang bị 1 lần: bỏ đi để bốc 3 lá.'],
  treo: ['Treo thưởng', 'Đặt trước mặt 1 người khác: ai đánh lá nhắm vào người đó thì được bốc 1 lá.'],
  daudoc: ['Đầu độc', 'Đặt trước mặt 1 người khác: đầu lượt người đó lật bài, ra ♠ thì mất 1 máu (lá vẫn nằm đó).'],
  no: ['Thuốc nổ', 'Đặt trước mặt: đầu lượt lật ra ♠ từ 2 đến 9 thì nổ mất 3 máu, không thì chuyền sang người kế.'],
};
export const EQUIP = new Set(['sung2', 'sung3', 'sung4', 'sung5', 'lienthanh', 'ngua', 'ongnhom', 'thung', 'tu', 'no', 'sunggiau', 'binhnuoc', 'mu', 'xetho', 'dao',
  'treo', 'daudoc', 'kinhvien', 'chonap', 'mucao', 'tamthep', 'bua', 'sungbo', 'oquay', 'daibac', 'vucong', 'ngutram']);

// Màu nền theo công dụng để liếc là biết: đỏ cam đánh, xanh dương né / che chắn, xanh lá hồi máu, vàng lấy / bốc bài, tím hại người, xám trang bị.
const TONE = [
  ['#ffc2ad', '#f39a7d', 'ban loat phuckich duel dam bantia audai sungbo oquay sunggiau daibac dao'],
  ['#bfe0f7', '#8dc3ea', 'ne lach mu mucao tamthep bua chonap thung ngua'],
  ['#c9edc4', '#98d490', 'bangbo ruou ruoumanh ruounong binhnuoc'],
  ['#ffe49a', '#f3c653', 'cuop pha tiepte tieptelon chophien taydai xetho vucong ngutram treo'],
  ['#dccdf4', '#b8a0e4', 'tu daudoc no'],
  ['#dde3ea', '#b4bfcc', 'sung2 sung3 sung4 sung5 lienthanh ongnhom kinhvien'],
];
const scene = (t) => { const [a, b] = TONE.find(([, , list]) => list.split(' ').includes(t)) || TONE[5]; return `<rect width="64" height="64" fill="${a}"/><circle cx="54" cy="6" r="20" fill="#fff" fill-opacity=".32"/><path d="M0 54Q16 48 32 54T64 54V64H0Z" fill="${b}"/>`; };

// Nút/khung SVG từ chuỗi tĩnh (không chứa dữ liệu người chơi).
export function art(t) {
  const span = document.createElement('span');
  span.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">${scene(t)}${ART[t] || ''}</svg>`;
  return span.firstChild;
}
