// Minh hoạ SVG chibi tự vẽ cho bộ bài BANG! (viewBox 64×64, nét mực nâu) + ý nghĩa từng lá.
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
  bangbo: `<rect x="16" y="18" width="24" height="34" rx="3" fill="#f0b429" ${S}/><path d="M16 22c0-8 24-8 24 0" fill="#fff" ${S}/><path d="M40 26h6a5 5 0 0 1 0 14h-6" fill="none" ${S}/><path d="M22 28v18M28 28v18M34 28v18" stroke="#c98a12" stroke-width="2"/>`,
  ruou: `<path d="M8 20V8h48v12" fill="#c0392b" ${S}/><rect x="6" y="18" width="52" height="40" fill="#c98a4b" ${S}/><text x="32" y="15" font-size="9" font-weight="800" text-anchor="middle" fill="#fff3c4" font-family="system-ui">SALOON</text><rect x="19" y="26" width="26" height="32" fill="#3b2a17"/><path d="M19 32q8-3 12 2v14q-6-3-12 0zM45 32q-8-3-12 2v14q6-3 12 0z" fill="#e0a15e" ${S}/><path d="M22 38h6M22 42h6M36 38h6M36 42h6" stroke="#8a5a2b" stroke-width="2"/><rect x="9" y="26" width="7" height="9" fill="#ffe08a" ${S}/><rect x="48" y="26" width="7" height="9" fill="#ffe08a" ${S}/>`,
  cuop: chibi(32, 38, { hair: '#2b2118' }) + `<path d="M17 42q15-5 30 0 0 12-15 18-15-6-15-18z" fill="#e8383d" ${S}/><path d="M23 48h2M31 47h2M39 48h2M28 53h2M36 53h2" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>${hat(32, 24, '#3b3550')}`,
  pha: `<path d="M16 40Q12 16 32 14T48 40l4 12H12z" fill="#c0562c" ${S}/>` + chibi(32, 34, { hair: '#c0562c', r: 14 }) + hat(32, 23, '#7a3b2a') + `<path d="M20 60q0-12 12-12t12 12z" fill="#2b8ae6" ${S}/><path d="M27 48l5 6 5-6" fill="#e8383d" ${S}/><path d="M44 58Q60 54 56 40T46 30" fill="none" stroke="#3b2a17" stroke-width="5" stroke-linecap="round"/><path d="M44 58Q60 54 56 40T46 30" fill="none" stroke="#e0b070" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="54" cy="10" rx="8" ry="5" fill="none" stroke="#3b2a17" stroke-width="5"/><ellipse cx="54" cy="10" rx="8" ry="5" fill="none" stroke="#e0b070" stroke-width="2.2"/>`,
  duel: `<g transform="rotate(-28 32 34) scale(.86) translate(-4 0)">${revolver(0, 6)}</g><g transform="translate(64 0) scale(-1 1) rotate(-28 32 34) scale(.86) translate(-4 0)">${revolver(0, 6)}</g>`,
  loat: `<path d="M18 42l-9 17M30 42l8 17M24 42v17" ${S}/>${[17, 24, 31].map((y) => `<rect x="26" y="${y}" width="34" height="6" rx="2" fill="#8a94a6" ${S}/>`).join('')}<rect x="44" y="14" width="5" height="26" rx="2" fill="#ffc933" ${S}/><rect x="8" y="13" width="22" height="28" rx="5" fill="#5b6473" ${S}/><circle cx="19" cy="27" r="6" fill="#ffc933" ${S}/><path d="M8 27H2" ${S}/>`,
  phuckich: `<path d="M6 54q-5-12 6-16-2-14 11-14 5-10 15-6 11-2 11 9 12 2 9 14 5 7 0 13z" fill="#51a351" ${S}/><ellipse cx="25" cy="39" rx="5.4" ry="6.4" fill="#fff" ${S}/><ellipse cx="40" cy="39" rx="5.4" ry="6.4" fill="#fff" ${S}/><circle cx="26.5" cy="40" r="2.6" fill="#111"/><circle cx="41.5" cy="40" r="2.6" fill="#111"/><path d="M18 31l10 3M47 31l-10 3" ${S}/><path d="M14 47q3-4 6 0M46 48q3-4 6 0" fill="none" stroke="#2f7a2f" stroke-width="2.4" stroke-linecap="round"/>`,
  tiepte: `<path d="M10 16h40q4 0 4 5v19q-6 6-22 6T10 40z" fill="#c0392b" ${S}/><path d="M8 16h46" stroke="#3b2a17" stroke-width="5" stroke-linecap="round"/><rect x="16" y="22" width="11" height="10" rx="2" fill="#ffe08a" ${S}/><rect x="37" y="22" width="11" height="10" rx="2" fill="#ffe08a" ${S}/><path d="M32 18v26M10 37h44" stroke="#ffc933" stroke-width="2.5"/><rect x="18" y="7" width="16" height="8" rx="2" fill="#a8713a" ${S}/><circle cx="18" cy="49" r="8" fill="#e0a15e" ${S}/><circle cx="46" cy="49" r="8" fill="#e0a15e" ${S}/><path d="M18 41v16M10 49h16M46 41v16M38 49h16" stroke="#3b2a17" stroke-width="2"/>`,
  tieptelon: `<rect x="8" y="10" width="40" height="42" rx="4" fill="#5b6473" ${S}/><rect x="13" y="15" width="30" height="32" rx="2" fill="#8a94a6" ${S}/><circle cx="28" cy="31" r="8.5" fill="#c3cad6" ${S}/><path d="M28 20v22M17 31h22" ${S}/><circle cx="28" cy="31" r="3" fill="#ffc933" ${S}/><path d="M13 53v4M43 53v4" stroke="#3b2a17" stroke-width="5" stroke-linecap="round"/><path d="M36 58l4-9h9l4 9z" fill="#ffc933" ${S}/><path d="M46 58l4-9h7l4 9z" fill="#ffc933" ${S}/><path d="M43 49l3-8h8l3 8z" fill="#ffe08a" ${S}/>`,
  chophien: `<path d="M8 24h48l-4-10H12z" fill="#e8590c" ${S}/><path d="M12 24v28h40V24" fill="#f4e6c8" ${S}/><rect x="18" y="34" width="10" height="18" fill="#a1683a" ${S}/><rect x="34" y="32" width="12" height="10" fill="#90caf9" ${S}/>`,
  dam: `<path d="M50 8l2 8 8-3-4 7 7 4-8 2 2 8-7-5" fill="#ffc933" ${S}/><path d="M12 32c0-8 5-11 10-11h17c8 0 12 5 12 12v7c0 10-7 14-16 14H24c-7 0-12-5-12-12z" fill="#ffd8b5" ${S}/><path d="M22 21v12M32 21v12M42 22v11M14 40h22q5 0 5-5" fill="none" ${S}/><rect x="3" y="30" width="11" height="22" rx="3" fill="#2b8ae6" ${S}/>`,
  lach: `<path d="M22 14h18v20q14 3 16 10v8H22z" fill="#a8713a" ${S}/><path d="M20 52h38v5H20z" fill="#5c3317" ${S}/><path d="M22 21h18" stroke="#ffc933" stroke-width="4"/><path d="M24 40Q6 42 4 24q6 3 8 2-3-4-1-9 9 9 14 9z" fill="#fff" ${S}/><path d="M44 14h12M46 22h12" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>`,
  ruoumanh: `<path d="M18 6h10v11q8 4 8 13v27H10V30q0-9 8-13z" fill="#f3d27a" ${S}/><rect x="17" y="3" width="12" height="6" rx="2" fill="#a8713a" ${S}/><rect x="10" y="32" width="26" height="17" fill="#fffaf0" ${S}/><path d="M23 47V36M23 43h-5v-4M23 41h5v-4" fill="none" stroke="#3f8f3f" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 40h18l-3 17H43z" fill="#fff" fill-opacity=".75" ${S}/><path d="M41.5 47h15l-2 9H43.5z" fill="#f3d27a"/><circle cx="56" cy="37" r="7" fill="#8fd14f" ${S}/><path d="M56 32v10M51 37h10" stroke="#fff" stroke-width="1.8"/>`,
  bantia: rifle({ scope: true, y: 8 }) + `<circle cx="44" cy="15" r="10" fill="#fff" fill-opacity=".6" stroke="#e8383d" stroke-width="3"/><path d="M44 1v28M30 15h28" stroke="#e8383d" stroke-width="2.4" stroke-linecap="round"/>`,
  taydai: `<path d="M8 14h48v18H8z" fill="#7a3b2a" ${S}/><path d="M14 19h36v8H14z" fill="#a8713a" ${S}/><path d="M4 32h56v15H4z" fill="#fffaf0" ${S}/><path d="M12 32v15M20 32v15M28 32v15M36 32v15M44 32v15M52 32v15" stroke="#3b2a17" stroke-width="1.6"/><path d="M12 32v8M20 32v8M36 32v8M44 32v8M52 32v8" stroke="#2b2118" stroke-width="4.6"/><path d="M6 47h52v5H6z" fill="#7a3b2a" ${S}/><path d="M10 52v8M54 52v8" stroke="#3b2a17" stroke-width="5" stroke-linecap="round"/><path d="M25 12V3l11-2v9" fill="none" ${S}/><ellipse cx="22.5" cy="12" rx="3.5" ry="2.6" fill="#3b2a17"/><ellipse cx="33.5" cy="10" rx="3.5" ry="2.6" fill="#3b2a17"/>`,
  ruounong: `<path d="M10 14h18v6l4 6v31H6V26l4-6z" fill="#a8481a" ${S}/><rect x="12" y="5" width="14" height="10" rx="2" fill="#3b2a17" ${S}/><path d="M6 32h26v16H6z" fill="#ffe9b8" ${S}/><path d="M19 34l1.8 4 4.2.4-3.2 2.8 1 4.2-3.8-2.2-3.8 2.2 1-4.2-3.2-2.8 4.2-.4z" fill="#e8383d"/><path d="M37 34h22l-2 23H39z" fill="#fff" fill-opacity=".75" ${S}/><path d="M38.5 44h19l-1.2 12H39.7z" fill="#d9822b"/><rect x="41" y="40" width="8" height="8" rx="1.5" fill="#e7f5ff" ${S} transform="rotate(-12 45 44)"/><rect x="49" y="45" width="7" height="7" rx="1.5" fill="#e7f5ff" ${S} transform="rotate(14 52 48)"/>`,
  audai: `<path d="M10 46q-8-6 0-13-3-12 9-12 4-11 15-7 12-3 14 8 12 1 8 13 6 9-4 14-6 8-16 4-10 6-17-1-7 1-9-6z" fill="#fffaf0" ${S}/><path d="M20 30l7 7M27 30l-7 7M38 30l7 7M45 30l-7 7" ${S}/><path d="M26 46q3-4 6 0t6 0" fill="none" ${S}/><path d="M50 6l2 5 5 0-4 4 2 5-5-3-5 3 2-5-4-4 5 0z" fill="#ffc933" ${S}/><path d="M9 8l1.6 4 4 0-3 3 1 4-3.6-2-3.6 2 1-4-3-3 4 0z" fill="#ffc933" stroke="#3b2a17" stroke-width="1.6"/>`,
  sunggiau: `<g transform="rotate(-58 32 32) translate(2 -4) scale(.9)">${revolver(0, 6)}</g><path d="M10 32h44v14q0 14-22 15-22-1-22-15z" fill="#a8713a" ${S}/><path d="M10 32h44v7H10z" fill="#8a5a2b" ${S}/><path d="M16 46q2 9 16 10 14-1 16-10" fill="none" stroke="#ffe0a6" stroke-width="2" stroke-dasharray="3 3"/>`,
  binhnuoc: `<ellipse cx="32" cy="38" rx="18" ry="16" fill="#8d6e63" ${S}/><rect x="28" y="12" width="8" height="10" fill="#c9b48f" ${S}/><path d="M16 34h32" ${S}/><path d="M22 18l-8 6M42 18l8 6" ${S}/>`,
  mu: `<path d="M2 44Q6 32 14 38 32 46 50 38 58 32 62 44 56 58 32 58T2 44Z" fill="#e0a83c" ${S}/><path d="M18 40Q20 8 32 8T46 40Q32 47 18 40Z" fill="#f2c14e" ${S}/><path d="M18.5 34q13.5 7 27 0" fill="none" stroke="#e8383d" stroke-width="5"/><path d="M19 29q13 6 26 0" fill="none" stroke="#3f8f3f" stroke-width="2.6"/><path d="M8 46l5 4 5-3 5 5 5-3 4 4 4-4 5 3 5-5 5 3 5-4" fill="none" stroke="#e8383d" stroke-width="2.6" stroke-linejoin="round"/>`,
  xetho: `<path d="M8 22c8-10 40-10 48 0v18H8z" fill="#f4e6c8" ${S}/><path d="M8 40h48" ${S}/><circle cx="18" cy="48" r="7" fill="#a1683a" ${S}/><circle cx="46" cy="48" r="7" fill="#a1683a" ${S}/>`,
  dao: `<path d="M10 54l26-26 6 6-26 26z" fill="#6d4c41" ${S}/><path d="M36 28l18-20 2 2-14 24z" fill="#cfd8dc" ${S}/>`,
  kinhvien: `<path d="M12 14h14v10l4 6v22H6V30l6-6z" fill="#5b6473" ${S}/><path d="M38 14h14v10l6 6v22H34V30l4-6z" fill="#5b6473" ${S}/><rect x="26" y="26" width="12" height="10" fill="#8a94a6" ${S}/><rect x="11" y="8" width="16" height="8" rx="3" fill="#3b3f4a" ${S}/><rect x="37" y="8" width="16" height="8" rx="3" fill="#3b3f4a" ${S}/><ellipse cx="18" cy="50" rx="12" ry="7" fill="#a5d8ff" ${S}/><ellipse cx="46" cy="50" rx="12" ry="7" fill="#a5d8ff" ${S}/><path d="M12 49q4-4 8-3M40 49q4-4 8-3" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`,
  chonap: chibi(32, 27, { hair: '#5c3317', r: 14 }) + hat(32, 16, '#a8713a') + `<path d="M4 60q-2-12 8-14 3-9 13-7 8-6 15 0 9-2 12 7 10 3 8 14z" fill="#adb5bd" ${S}/><path d="M14 53q4-4 8 0M36 48q5-4 9 1" fill="none" stroke="#6c757d" stroke-width="2.4" stroke-linecap="round"/>`,
  mucao: `<ellipse cx="32" cy="46" rx="26" ry="7" fill="#6d4c41" ${S}/><path d="M20 46V14c0-4 24-4 24 0v32" fill="#5d4037" ${S}/><path d="M20 38h24" stroke="#c9a227" stroke-width="4"/>`,
  tamthep: `<path d="M14 8h36v30c0 10-8 16-18 20-10-4-18-10-18-20z" fill="#b0bec5" ${S}/><circle cx="22" cy="16" r="2" fill="#3b2a17"/><circle cx="42" cy="16" r="2" fill="#3b2a17"/><circle cx="32" cy="44" r="2" fill="#3b2a17"/>`,
  bua: `<path d="M12 12q0-5 5-5h33v42H17q-5 0-5 5z" fill="#7a3b2a" ${S}/><path d="M12 54q0-5 5-5h33v8H17q-5 0-5-3z" fill="#fffaf0" ${S}/><path d="M32 14v24M24 21h16" stroke="#ffc933" stroke-width="4.5" stroke-linecap="round"/><path d="M42 49v11l-4-3-4 3V49" fill="#e8383d" ${S}/>`,
  sungbo: `<path d="M17 24Q3 24 4 8q6 9 17 8zM47 24q14 0 13-16-6 9-17 8z" fill="#fffaf0" ${S}/><path d="M32 12q19 0 18 20-2 12-6 20-4 8-12 8t-12-8q-4-8-6-20-1-20 18-20z" fill="#8a5a2b" ${S}/><path d="M20 15q12-10 24 0-2 10-12 11-10-1-12-11z" fill="#5c3317" ${S}/><circle cx="24" cy="34" r="2.8" fill="#111"/><circle cx="40" cy="34" r="2.8" fill="#111"/><path d="M20 28l7 3M44 28l-7 3" ${S}/><ellipse cx="32" cy="49" rx="11" ry="8" fill="#ffd8b5" ${S}/><circle cx="28" cy="48" r="1.8" fill="#3b2a17"/><circle cx="36" cy="48" r="1.8" fill="#3b2a17"/><circle cx="32" cy="56" r="3" fill="none" stroke="#ffc933" stroke-width="2"/>`,
  oquay: `<circle cx="32" cy="32" r="24" fill="#8a94a6" ${S}/><circle cx="32" cy="32" r="19" fill="#c3cad6"/>${[0, 60, 120, 180, 240, 300].map((a, i) => `<circle cx="32" cy="20" r="5" fill="${i % 2 ? '#3b3f4a' : '#ffc933'}" ${S} transform="rotate(${a} 32 32)"/>`).join('')}<circle cx="32" cy="32" r="3.4" fill="#5b6473" ${S}/>`,
  daibac: `<g transform="rotate(-20 30 30)"><path d="M10 20h38v20H10q-7-3-7-10t7-10z" fill="#4a5160" ${S}/><rect x="46" y="17" width="8" height="26" rx="3" fill="#5b6473" ${S}/><path d="M14 25h26" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/></g><circle cx="24" cy="47" r="12" fill="#a8713a" ${S}/><path d="M24 35v24M12 47h24M15.5 38.5l17 17M32.5 38.5l-17 17" stroke="#3b2a17" stroke-width="2"/><circle cx="24" cy="47" r="3.4" fill="#ffc933" ${S}/><circle cx="52" cy="51" r="7" fill="#343a40" ${S}/>`,
  vucong: `<path d="M24 34h16l16 22q-24 8-48 0z" fill="#e64980" ${S}/><path d="M13 50q5 5 10 0 5 5 9 0 5 5 9 0 5 5 10 0" fill="none" stroke="#ffd6e7" stroke-width="3" stroke-linecap="round"/>` + chibi(32, 21, { hair: '#a8432a', r: 13 }) + `<circle cx="44" cy="11" r="4.6" fill="#ff6b6b" ${S}/><circle cx="44" cy="11" r="1.6" fill="#ffc933"/>`,
  ngutram: `<svg x="0" y="2" width="48" height="54" viewBox="0 0 100 100" style="--h:#a8713a">${HORSE}</svg><rect x="30" y="34" width="31" height="22" rx="3" fill="#fffaf0" ${S}/><path d="M30 36l15.5 12L61 36" fill="none" ${S}/><circle cx="45.5" cy="49" r="4.5" fill="#e8383d" ${S}/><path d="M48 10h12M52 18h9" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>`,
  treo: `<path d="M10 5h44v54l-6-3-6 3-5-3-5 3-5-3-6 3-5-3-6 3z" fill="#f3dfb0" ${S}/><text x="32" y="15" font-size="9.5" font-weight="800" text-anchor="middle" fill="#7a3b2a" font-family="system-ui">WANTED</text>` + chibi(32, 35, { hair: '#2b2118', r: 9 }) + `<g transform="translate(32 29) scale(.52)">${hat(0, 0, '#3b3550')}</g><text x="32" y="54" font-size="10" font-weight="800" text-anchor="middle" fill="#c0392b" font-family="system-ui">$$$</text><circle cx="32" cy="4" r="2.6" fill="#e8383d" ${S}/>`,
  daudoc: `<path d="M12 52q-6-12 8-13h22q9-1 8-8t-10-6H28" fill="none" stroke="#3b2a17" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 52q-6-12 8-13h22q9-1 8-8t-10-6H28" fill="none" stroke="#6fae4a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 39h22q8-1 8-8" fill="none" stroke="#c9e6a5" stroke-width="3" stroke-dasharray="3 5"/><path d="M9 24q0-10 13-10 11 0 11 10t-12 10Q9 34 9 24z" fill="#6fae4a" ${S}/><circle cx="17" cy="21" r="2.6" fill="#111"/><circle cx="25" cy="21" r="2.6" fill="#111"/><path d="M20 33v7l-3 4M20 40l3 4" stroke="#e8383d" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M12 50l-3 7M12 50l5 7" stroke="#3b2a17" stroke-width="3"/><circle cx="13" cy="56" r="5" fill="#ffc933" ${S}/><path d="M50 46l5-3M52 51h6" ${S}/>`,
  sung2: revolver(0, 2) + badge(2),
  sung3: rifle({ y: 0 }) + badge(3),
  sung4: rifle({ y: 0, double: true }) + badge(4),
  sung5: rifle({ y: 4, scope: true }) + badge(5),
  lienthanh: revolver(-2, 8) + `<path d="M48 14h9M47 20h12M48 26h9" stroke="#e8590c" stroke-width="3" stroke-linecap="round"/><circle cx="48" cy="50" r="10.5" fill="#e8383d" stroke="#fff" stroke-width="2.5"/><path d="M48 50q-4-5-6 0t6 0q4-5 6 0t-6 0" fill="none" stroke="#fff" stroke-width="2.4"/>`,
  ngua: `<svg x="4" y="3" width="56" height="60" viewBox="0 0 100 100" style="--h:#c08552">${HORSE}</svg>`,
  ongnhom: `<rect x="8" y="26" width="40" height="12" rx="3" fill="#c9a227" ${S} transform="rotate(-20 28 32)"/><circle cx="50" cy="22" r="7" fill="#90caf9" ${S}/><path d="M18 46l-4 10M26 44l2 12" ${S}/>`,
  thung: `<ellipse cx="32" cy="14" rx="16" ry="5" fill="#a1683a" ${S}/><path d="M16 14v36c0 3 7 5 16 5s16-2 16-5V14" fill="#8d5a2b" ${S}/><path d="M16 26c0 3 7 5 16 5s16-2 16-5M16 40c0 3 7 5 16 5s16-2 16-5" fill="none" ${S}/>`,
  tu: chibi(32, 35, { hair: '#5c3317', mouth: 'sad', r: 19 }) + `${[8, 24, 40, 56].map((x) => `<path d="M${x} 8v50" stroke="#3b2a17" stroke-width="7"/><path d="M${x} 8v50" stroke="#aeb7c4" stroke-width="3"/>`).join('')}<rect x="3" y="4" width="58" height="7" rx="2" fill="#8a94a6" ${S}/><rect x="3" y="54" width="58" height="7" rx="2" fill="#8a94a6" ${S}/>`,
  no: `<rect x="14" y="26" width="10" height="26" rx="2" fill="#c0392b" ${S}/><rect x="27" y="26" width="10" height="26" rx="2" fill="#c0392b" ${S}/><rect x="40" y="26" width="10" height="26" rx="2" fill="#c0392b" ${S}/><path d="M32 26c0-8 6-10 10-16" ${S} fill="none"/><path d="M42 10l4-4M42 10l5 1M42 10l-1-5" stroke="#f08c00" stroke-width="2.5" stroke-linecap="round"/>`,
};

export const CARD = {
  ban: ['Bang!', 'Bắn 1 người trong tầm. Họ phải đánh Missed! hoặc mất 1 máu. Mỗi lượt 1 lần.'],
  ne: ['Missed!', 'Chỉ đánh khi bị bắn / bắn loạt: tránh được 1 phát.'],
  bangbo: ['Beer', 'Trong lượt mình: hồi 1 máu. Sắp gục mà còn lá này thì tự dùng để sống, kể cả lượt người khác. Chỉ còn 2 người thì không có tác dụng.'],
  ruou: ['Saloon', 'Mọi người còn sống, cả bạn, hồi 1 máu.'],
  cuop: ['Panic!', 'Lấy 1 lá của người ở khoảng cách 1 (trên tay hoặc trang bị).'],
  pha: ['Cat Balou', 'Bỏ 1 lá của bất kỳ ai (trên tay hoặc trang bị).'],
  duel: ['Duel', 'Thách 1 người: hai bên lần lượt đánh Bang!, ai hết thì mất 1 máu.'],
  loat: ['Gatling', 'Mọi người khác phải đánh Missed! hoặc mất 1 máu.'],
  phuckich: ['Indians!', 'Mọi người khác phải đánh Bang! hoặc mất 1 máu.'],
  tiepte: ['Stagecoach', 'Bốc thêm 2 lá.'],
  tieptelon: ['Wells Fargo', 'Bốc thêm 3 lá.'],
  chophien: ['General Store', 'Lật số lá bằng số người còn sống; lần lượt từ bạn, mỗi người lấy 1 lá.'],
  dam: ['Punch', 'Đánh 1 người ở khoảng cách 1: họ phải đánh Missed! hoặc mất 1 máu. Không tính vào lượt Bang!'],
  lach: ['Dodge', 'Dùng như Missed!, rồi bốc thêm 1 lá.'],
  ruoumanh: ['Tequila', 'Bỏ kèm 1 lá trên tay: 1 người tự chọn (cả bạn) hồi 1 máu.'],
  bantia: ['Springfield', 'Bỏ kèm 1 lá trên tay: bắn 1 người ở bất kỳ khoảng cách nào (phải đánh Missed! hoặc mất 1 máu). Không tính vào lượt Bang!'],
  taydai: ['Rag Time', 'Bỏ kèm 1 lá trên tay: lấy 1 lá của bất kỳ ai (trên tay hoặc trang bị), không kể khoảng cách.'],
  ruounong: ['Whisky', 'Bỏ kèm 1 lá trên tay: bạn hồi 2 máu.'],
  audai: ['Brawl', 'Bỏ kèm 1 lá trên tay: mỗi người khác mất ngẫu nhiên 1 lá trên tay.'],
  sung2: ['Schofield', 'Trang bị: tầm bắn 2.'], sung3: ['Remington', 'Trang bị: tầm bắn 3.'],
  sung4: ['Rev. Carabine', 'Trang bị: tầm bắn 4.'], sung5: ['Winchester', 'Trang bị: tầm bắn 5.'],
  lienthanh: ['Volcanic', 'Trang bị: tầm 1, bắn không giới hạn mỗi lượt.'],
  ngua: ['Mustang', 'Trang bị: người khác nhìn bạn xa thêm 1.'],
  ongnhom: ['Scope', 'Trang bị: bạn nhìn người khác gần lại 1.'],
  thung: ['Barrel', 'Trang bị: bị bắn thì lật bài, ra ♥ là né được.'],
  tu: ['Jail', 'Đặt lên người khác (trừ Sheriff): đầu lượt lật ra ♥ mới thoát, không thì mất lượt.'],
  sunggiau: ['Derringer', 'Trang bị 1 lần, dùng được từ lượt sau: bỏ đi để bắn 1 người ở khoảng cách 1 và bốc 1 lá.'],
  binhnuoc: ['Canteen', 'Trang bị 1 lần, dùng được từ lượt sau: bỏ đi để hồi 1 máu (trong lượt mình).'],
  mu: ['Sombrero', 'Trang bị 1 lần, dùng được từ lượt sau: bị bắn thì bỏ đi để né 1 phát.'],
  xetho: ['Conestoga', 'Trang bị 1 lần, dùng được từ lượt sau: bỏ đi để lấy 1 lá của bất kỳ ai, không kể khoảng cách.'],
  dao: ['Knife', 'Trang bị 1 lần, dùng được từ lượt sau: bỏ đi để đánh 1 người ở khoảng cách 1 (phải đánh Missed! hoặc mất 1 máu). Không tính vào lượt Bang!'],
  kinhvien: ['Binocular', 'Trang bị: như Scope, bạn nhìn người khác gần lại 1 (không đặt cùng Scope).'],
  chonap: ['Hideout', 'Trang bị: như Mustang, người khác nhìn bạn xa thêm 1 (không đặt cùng Mustang).'],
  mucao: ['Ten Gallon Hat', 'Trang bị 1 lần, dùng được từ lượt sau: bị bắn thì bỏ đi để né 1 phát.'],
  tamthep: ['Iron Plate', 'Trang bị 1 lần, dùng được từ lượt sau: bị bắn thì bỏ đi để né 1 phát.'],
  bua: ['Bible', 'Trang bị 1 lần, dùng được từ lượt sau: bị bắn thì bỏ đi để né 1 phát, rồi bốc 1 lá.'],
  sungbo: ['Buffalo Rifle', 'Trang bị 1 lần, dùng được từ lượt sau: bỏ đi để bắn 1 người ở bất kỳ khoảng cách nào. Không tính vào lượt Bang!'],
  oquay: ['Pepperbox', 'Trang bị 1 lần, dùng được từ lượt sau: bỏ đi để bắn 1 người trong tầm súng. Không tính vào lượt Bang!'],
  daibac: ['Howitzer', 'Trang bị 1 lần, dùng được từ lượt sau: bỏ đi để bắn loạt, mọi người khác phải đánh Missed! hoặc mất 1 máu.'],
  vucong: ['Can Can', 'Trang bị 1 lần, dùng được từ lượt sau: bỏ đi để phá 1 lá của bất kỳ ai (trên tay hoặc trang bị).'],
  ngutram: ['Pony Express', 'Trang bị 1 lần, dùng được từ lượt sau: bỏ đi để bốc 3 lá.'],
  treo: ['Bounty', 'Đặt trước mặt 1 người khác: ai làm người đó mất máu thì được bốc 1 lá.'],
  daudoc: ['Rattlesnake', 'Đặt trước mặt 1 người khác: đầu lượt người đó lật bài, ra ♠ thì mất 1 máu (lá vẫn nằm đó).'],
  no: ['Dynamite', 'Đặt trước mặt: đầu lượt lật ra ♠ từ 2 đến 9 thì nổ mất 3 máu, không thì chuyền sang người kế.'],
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
