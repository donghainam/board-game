// Vẽ bàn cờ tướng (SVG) + bấm chọn ô; dùng chung cho bàn chơi (main.js) và trang Học thế cờ (hoc.js).
// v cần: board, myColor, last; hint (tuỳ chọn): ô được gợi ý.
import { el } from '../shared/lobby.js';
import { legalMoves } from './engine.js';
import { slideBoard, playRun } from '../shared/motion.js'; // quân trượt sang ô mới

export const ui = { selected: null }; // ô đang chọn

const GLYPH = {
  rK: '帥', rA: '仕', rB: '相', rN: '傌', rR: '俥', rC: '炮', rP: '兵',
  bK: '將', bA: '士', bB: '象', bN: '馬', bR: '車', bC: '砲', bP: '卒',
};
const S = 44, F = 9, M = 27 + F; // khoảng cách ô, bề rộng khung gỗ, lề (gồm khung)
const W = 8 * S + 2 * M, H = 9 * S + 2 * M;
// Bàn gỗ và quân có khối, cùng chất liệu với cờ vua (covua/board.js). Màu ghi thẳng trong SVG để không lệ thuộc bản board.css trong cache.
const DEFS = `<defs>
  <linearGradient id="xb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3d9a4"/><stop offset="1" stop-color="#dfb673"/></linearGradient>
  <linearGradient id="xf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a4d2a"/><stop offset="1" stop-color="#4a2b15"/></linearGradient>
  <radialGradient id="xp" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#fffaf0"/><stop offset=".6" stop-color="#f7e3b8"/><stop offset="1" stop-color="#d9b578"/></radialGradient>
  <filter id="xg" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.35" numOctaves="2" seed="4"/>
    <feColorMatrix values="0 0 0 0 .35  0 0 0 0 .2  0 0 0 0 .08  0 0 0 .8 -.28"/></filter>
</defs>`;
// Dấu hoa ở chỗ đứng của pháo và tốt: 4 góc vuông nhỏ quanh giao điểm, mép bàn chỉ vẽ nửa trong.
const STARS = [[2, 1], [2, 7], [7, 1], [7, 7], ...[3, 6].flatMap((r) => [0, 2, 4, 6, 8].map((c) => [r, c]))].flatMap(([r, c]) => [-1, 1].flatMap((dx) =>
  (c + dx < 0 || c + dx > 8 ? [] : [-1, 1].map((dy) => { const x = M + c * S + 4 * dx, y = M + r * S + 4 * dy; return `M${x + 7 * dx} ${y}H${x}V${y + 7 * dy}`; })))).join('');


export function boardSvg(v, flip, canMove, send, rerender) {
  const pos = (i) => {
    let r = Math.floor(i / 9), c = i % 9;
    if (flip) { r = 9 - r; c = 8 - c; }
    return [M + c * S, M + r * S];
  };
  const lines = [];
  for (let r = 0; r < 10; r++) lines.push(`<line x1="${M}" y1="${M + r * S}" x2="${M + 8 * S}" y2="${M + r * S}"/>`);
  for (let c = 0; c < 9; c++) {
    if (c === 0 || c === 8) lines.push(`<line x1="${M + c * S}" y1="${M}" x2="${M + c * S}" y2="${M + 9 * S}"/>`);
    else lines.push(`<line x1="${M + c * S}" y1="${M}" x2="${M + c * S}" y2="${M + 4 * S}"/>`,
      `<line x1="${M + c * S}" y1="${M + 5 * S}" x2="${M + c * S}" y2="${M + 9 * S}"/>`);
  }
  for (const r0 of [0, 7]) lines.push(
    `<line x1="${M + 3 * S}" y1="${M + r0 * S}" x2="${M + 5 * S}" y2="${M + (r0 + 2) * S}"/>`,
    `<line x1="${M + 5 * S}" y1="${M + r0 * S}" x2="${M + 3 * S}" y2="${M + (r0 + 2) * S}"/>`);
  const targets = ui.selected === null ? [] : legalMoves(v.board, v.myColor).filter((m) => m.from === ui.selected).map((m) => m.to);
  const marks = [];
  if (v.last) for (const i of [v.last.from, v.last.to]) { const [x, y] = pos(i); marks.push(`<rect class="last" x="${x - S / 2}" y="${y - S / 2}" width="${S}" height="${S}" rx="6"/>`); }
  if (v.hint != null) { const [x, y] = pos(v.hint); marks.push(`<rect class="hint" x="${x - S / 2}" y="${y - S / 2}" width="${S}" height="${S}" rx="6"/>`); }
  const pieces = v.board.map((p, i) => {
    if (!GLYPH[p]) return ''; // chỉ vẽ mã quân hợp lệ (dữ liệu từ host)
    const [x, y] = pos(i);
    return `<g data-m="${i}" class="pc ${p[0]}${i === ui.selected ? ' sel' : ''}">`
      + `<ellipse class="sh" cx="${x}" cy="${y + 4}" rx="${S * 0.44}" ry="${S * 0.43}" fill="#3b2208" fill-opacity=".45"/><circle class="disc" cx="${x}" cy="${y}" r="${S * 0.44}" fill="url(#xp)"/>`
      + `<circle class="ring" cx="${x}" cy="${y}" r="${S * 0.35}" fill="none"/><text x="${x}" y="${y}">${GLYPH[p]}</text></g>`;
  });
  const dots = targets.map((i) => { const [x, y] = pos(i); return `<circle class="dot" cx="${x}" cy="${y}" r="7"/>`; });
  const svg = el('div');
  svg.innerHTML = `<svg class="board" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bàn cờ tướng">
${DEFS}
    <rect width="${W}" height="${H}" rx="10" fill="url(#xf)"/><rect x="${F}" y="${F}" width="${W - 2 * F}" height="${H - 2 * F}" rx="3" fill="url(#xb)" stroke="#2a170a" stroke-width="2"/>
    <rect x="${F}" y="${F}" width="${W - 2 * F}" height="${H - 2 * F}" filter="url(#xg)" pointer-events="none"/>
    <rect class="grid" x="${M - 5}" y="${M - 5}" width="${8 * S + 10}" height="${9 * S + 10}" style="stroke-width:2.4"/>${marks.join('')}${lines.join('')}<path class="grid" d="${STARS}"/>
    <text class="river" x="${M + 2 * S}" y="${M + 4.5 * S}" text-anchor="middle" dominant-baseline="central">楚 河</text>
    <text class="river" x="${M + 6 * S}" y="${M + 4.5 * S}" text-anchor="middle" dominant-baseline="central">漢 界</text>
    ${pieces.join('')}${dots.join('')}</svg>`;
  const node = svg.firstElementChild;
  slideBoard(ui, v, pos);
  playRun(node);
  if (canMove) node.addEventListener('click', (e) => {
    const box = node.getBoundingClientRect();
    let c = Math.round(((e.clientX - box.left) * W / box.width - M) / S);
    let r = Math.round(((e.clientY - box.top) * H / box.height - M) / S);
    if (r < 0 || r > 9 || c < 0 || c > 8) return;
    if (flip) { r = 9 - r; c = 8 - c; }
    const i = r * 9 + c;
    if (ui.selected !== null && targets.includes(i)) { const from = ui.selected; ui.selected = null; send({ type: 'move', from, to: i }); return; }
    ui.selected = v.board[i]?.[0] === v.myColor ? (ui.selected === i ? null : i) : null;
    rerender();
  });
  return node;
}

