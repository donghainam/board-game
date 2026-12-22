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
const S = 44, M = 26; // khoảng cách ô, lề
const W = 8 * S + 2 * M, H = 9 * S + 2 * M;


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
    return `<g data-m="${i}" class="pc ${p[0]}${i === ui.selected ? ' sel' : ''}"><circle cx="${x}" cy="${y}" r="${S * 0.44}"/><text x="${x}" y="${y}">${GLYPH[p]}</text></g>`;
  });
  const dots = targets.map((i) => { const [x, y] = pos(i); return `<circle class="dot" cx="${x}" cy="${y}" r="7"/>`; });
  const svg = el('div');
  svg.innerHTML = `<svg class="board" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bàn cờ tướng">
    <rect class="bg" x="0" y="0" width="${W}" height="${H}" rx="10"/>${marks.join('')}${lines.join('')}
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

