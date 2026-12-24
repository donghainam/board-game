// Vẽ bàn cờ tướng (SVG) + bấm chọn ô; dùng chung cho bàn chơi (main.js) và trang Học thế cờ (hoc.js).
// v cần: board, myColor, last; hint (tuỳ chọn): ô được gợi ý.
import { el } from '../shared/lobby.js';
import { legalMoves } from './engine.js';
import { slideBoard, playRun } from '../shared/motion.js'; // quân trượt sang ô mới

export const ui = { selected: null }; // ô đang chọn

// Bàn và 14 quân là ảnh dựng 3D xuất sẵn trong hinh/ (nguồn: shared/ve/do3d.py); kẻ ô, chữ Sở hà Hán giới nằm sẵn trong ảnh bàn.
const url = (name) => new URL(`./hinh/${name}.webp?v=1`, import.meta.url).href;
const PIECES = [...'rb'].flatMap((c) => [...'KABNRCP'].map((t) => c + t));
export const pics = ['ban', ...PIECES].map((name) => { const i = new Image(); i.src = url(name); return i; }); // tải trước từ phòng chờ
const S = 44, F = 9, M = 27 + F; // khoảng cách ô, bề rộng khung gỗ, lề (gồm khung); đổi thì xuất lại ảnh bàn
const W = 8 * S + 2 * M, H = 9 * S + 2 * M;
export function boardSvg(v, flip, canMove, send, rerender) {
  const pos = (i) => {
    let r = Math.floor(i / 9), c = i % 9;
    if (flip) { r = 9 - r; c = 8 - c; }
    return [M + c * S, M + r * S];
  };
  const targets = ui.selected === null ? [] : legalMoves(v.board, v.myColor).filter((m) => m.from === ui.selected).map((m) => m.to);
  const marks = [];
  if (v.last) for (const i of [v.last.from, v.last.to]) { const [x, y] = pos(i); marks.push(`<rect class="last" x="${x - S / 2}" y="${y - S / 2}" width="${S}" height="${S}" rx="6"/>`); }
  if (v.hint != null) { const [x, y] = pos(v.hint); marks.push(`<rect class="hint" x="${x - S / 2}" y="${y - S / 2}" width="${S}" height="${S}" rx="6"/>`); }
  const pieces = v.board.map((p, i) => {
    if (!PIECES.includes(p)) return ''; // chỉ vẽ mã quân hợp lệ (dữ liệu từ host)
    const [x, y] = pos(i);
    return `<g data-m="${i}"><image href="${url(p)}" x="${x - 24}" y="${y - 23}" width="52" height="52"/>${i === ui.selected ? `<circle cx="${x}" cy="${y}" r="20.5" fill="none" stroke="#2f9e44" stroke-width="3.6"/>` : ''}</g>`;
  });
  const dots = targets.map((i) => { const [x, y] = pos(i); return `<circle class="dot" cx="${x}" cy="${y}" r="7"/>`; });
  const svg = el('div');
  svg.innerHTML = `<svg class="board" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bàn cờ tướng">
    <image href="${url('ban')}" width="${W}" height="${H}"/>${marks.join('')}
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

