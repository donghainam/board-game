// Vẽ bàn cờ vua (SVG) + bấm chọn ô; dùng chung cho bàn chơi (main.js) và trang Học thế cờ (hoc.js).
// v cần: board, myColor, castling, ep, last, check, turn, white; hint (tuỳ chọn): ô được gợi ý.
import { el } from '../shared/lobby.js';
import { legalMoves } from './engine.js';
import { slideBoard, playRun } from '../shared/motion.js'; // quân trượt sang ô mới

export const ui = { selected: null, promoAt: null }; // ô đang chọn; { from, to } đang chờ chọn quân phong cấp

const S = 50, M = 18, W = 8 * S + 2 * M; // cạnh ô, bề rộng khung gỗ (chứa toạ độ), cạnh cả bàn
export const NAME = { Q: 'Hậu', R: 'Xe', B: 'Tượng', N: 'Mã' };
// Quân là ảnh dựng 3D xuất sẵn trong hinh/ (nguồn: ve/quan.py), dùng chung cho bàn cờ và nút phong cấp.
const url = (p) => new URL(`./hinh/${p}.webp?v=1`, import.meta.url).href;
export const pics = [...'wb'].flatMap((c) => [...'KQRBNP'].map((t) => { const i = new Image(); i.src = url(c + t); return i; })); // tải trước từ phòng chờ
export const pieceSvg = (p, x, y, size) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 100 100"><image href="${url(p)}" width="100" height="100" pointer-events="none"/></svg>`; // không nhận chạm: giữ lâu trên điện thoại khỏi bật menu lưu ảnh
// Gradient cho ô, vân gỗ (feTurbulence kéo dài theo chiều ngang) phủ mờ lên cả mặt bàn.
const DEFS = `<defs>
  <linearGradient id="glt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e6c4"/><stop offset="1" stop-color="#e8cf9e"/></linearGradient>
  <linearGradient id="gdk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bb8857"/><stop offset="1" stop-color="#99683c"/></linearGradient>
  <linearGradient id="gfr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a4d2a"/><stop offset="1" stop-color="#4a2b15"/></linearGradient>
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.35" numOctaves="2" seed="7"/>
    <feColorMatrix values="0 0 0 0 .35  0 0 0 0 .2  0 0 0 0 .08  0 0 0 .9 -.25"/></filter>
</defs>`;


export function boardSvg(v, flip, canMove, send, rerender) {
  const pos = (i) => {
    let r = Math.floor(i / 8), c = i % 8;
    if (flip) { r = 7 - r; c = 7 - c; }
    return [M + c * S, M + r * S];
  };
  const moves = ui.selected === null ? [] : legalMoves(v.board, v.myColor, v.castling, v.ep).filter((m) => m.from === ui.selected);
  const targets = [...new Set(moves.map((m) => m.to))];
  const out = [];
  for (let i = 0; i < 64; i++) {
    const [x, y] = pos(i);
    const dark = (Math.floor(i / 8) + i) % 2 === 1;
    out.push(`<rect class="${dark ? 'dk' : 'lt'}" x="${x}" y="${y}" width="${S}" height="${S}"/>`);
  }
  out.push(`<rect x="${M}" y="${M}" width="${8 * S}" height="${8 * S}" filter="url(#grain)" pointer-events="none"/>`);
  if (v.last) for (const i of [v.last.from, v.last.to]) { const [x, y] = pos(i); out.push(`<rect class="last" x="${x}" y="${y}" width="${S}" height="${S}"/>`); }
  if (v.check) { const [x, y] = pos(v.board.indexOf((v.turn === v.white ? 'w' : 'b') + 'K')); out.push(`<rect class="chk" x="${x}" y="${y}" width="${S}" height="${S}"/>`); }
  if (v.hint != null) { const [x, y] = pos(v.hint); out.push(`<rect class="hint" x="${x}" y="${y}" width="${S}" height="${S}"/>`); }
  if (ui.selected !== null) { const [x, y] = pos(ui.selected); out.push(`<rect class="sel" x="${x}" y="${y}" width="${S}" height="${S}"/>`); }
  // Toạ độ a–h dưới bàn, 1–8 bên trái, nằm trên khung gỗ; theo góc nhìn đang lật hay không.
  for (let k = 0; k < 8; k++) {
    const file = String.fromCharCode(97 + (flip ? 7 - k : k)), rank = flip ? k + 1 : 8 - k;
    out.push(`<text class="co" x="${M + k * S + S / 2}" y="${W - 5}" text-anchor="middle">${file}</text>`,
      `<text class="co" x="${M / 2}" y="${M + k * S + S / 2 + 4}" text-anchor="middle">${rank}</text>`);
  }
  v.board.forEach((p, i) => {
    if (!p || !/^[wb][KQRBNP]$/.test(p)) return; // chỉ vẽ mã quân hợp lệ (dữ liệu từ host)
    const [x, y] = pos(i);
    out.push(`<g data-m="${i}">${pieceSvg(p, x, y - 1, S)}</g>`);
  });
  targets.forEach((i) => {
    const [x, y] = pos(i);
    out.push(v.board[i] ? `<circle class="ring" cx="${x + S / 2}" cy="${y + S / 2}" r="${S / 2 - 3}"/>` : `<circle class="dot" cx="${x + S / 2}" cy="${y + S / 2}" r="7"/>`);
  });
  const wrap = el('div');
  const frame = `<rect class="frame" width="${W}" height="${W}" rx="10"/><rect class="bevel" x="${M - 2}" y="${M - 2}" width="${8 * S + 4}" height="${8 * S + 4}" rx="2"/>`;
  wrap.innerHTML = `<svg class="board" viewBox="0 0 ${W} ${W}" role="img" aria-label="Bàn cờ vua">${DEFS}${frame}${out.join('')}</svg>`;
  const node = wrap.firstElementChild;
  slideBoard(ui, v, pos);
  playRun(node);
  if (canMove) node.addEventListener('click', (e) => {
    const box = node.getBoundingClientRect();
    let c = Math.floor(((e.clientX - box.left) * W / box.width - M) / S);
    let r = Math.floor(((e.clientY - box.top) * W / box.height - M) / S);
    if (r < 0 || r > 7 || c < 0 || c > 7) return;
    if (flip) { r = 7 - r; c = 7 - c; }
    const i = r * 8 + c;
    if (ui.selected !== null && targets.includes(i)) {
      const from = ui.selected;
      ui.selected = null;
      if (moves.some((m) => m.to === i && m.promo)) { ui.promoAt = { from, to: i }; rerender(); } else send({ type: 'move', from, to: i });
      return;
    }
    ui.selected = v.board[i]?.[0] === v.myColor ? (ui.selected === i ? null : i) : null;
    ui.promoAt = null;
    rerender();
  });
  return node;
}

