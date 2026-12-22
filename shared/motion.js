// Quân cờ trượt từ ô cũ sang ô mới (ANam chốt đợt 1): cờ tướng, cờ vua, ca rô, cá ngựa. Không import gì để test được bằng Node.
// Bàn được vẽ lại từ đầu mỗi lần có gì đổi, nên hiệu ứng nhớ giờ bắt đầu ở đây: vẽ lại giữa chừng thì chạy tiếp, không giật về đầu.

// So 2 bàn cờ (mảng ô, '' / null là trống) với nước vừa đi { from, to }: trả các quân cần trượt [{ from, to }].
// Nhập thành thì có thêm xe. Đi lại, ván mới, bàn không đổi: [].
export function movesBetween(prev, board, last) {
  if (!prev || !last || board[last.from] || !prev[last.from] || prev[last.from][0] !== board[last.to]?.[0]) return [];
  const out = [{ from: last.from, to: last.to }];
  board.forEach((p, to) => {
    if (!p || p === prev[to] || to === last.to) return;
    const from = prev.findIndex((q, i) => q === p && board[i] !== q && i !== last.from);
    if (from >= 0) out.push({ from, to });
  });
  return out;
}

// Tiếng của bàn cờ vua / cờ tướng (tên tiếng trong shared/sound.js); bàn không đổi thì null.
export function boardSound(p, v) {
  if (p.board.join() === v.board.join()) return null;
  const n = (b) => b.filter(Boolean).length;
  return v.check ? 'check' : n(v.board) < n(p.board) ? 'capture' : 'move';
}

let run = { at: 0, list: [] };
// list: [{ id, frames, ms, delay? }]; id khớp thuộc tính data-m của phần tử trong bàn.
export const startRun = (list) => { run = { at: performance.now(), list }; };

// Gọi mỗi lần vẽ bàn. Chờ microtask để bàn mới đã nằm trong trang mà vẫn kịp trước khi màn hình hiện khung hình đầu.
export function playRun(root) {
  const t = performance.now() - run.at;
  const todo = run.list.filter((a) => (a.delay || 0) + a.ms > t);
  if (!todo.length || document.hidden || calm()) return;
  queueMicrotask(() => todo.forEach((a) => root.querySelector(`[data-m="${a.id}"]`)
    ?.animate?.(a.frames, { duration: a.ms, delay: (a.delay || 0) - t, easing: a.easing || 'ease-in-out', fill: 'backwards' })));
}
export const calm = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Bàn cờ ô vuông: gọi mỗi lần vẽ với bàn mới; pos(i) = toạ độ ô i trong SVG. ui giữ bàn của lần vẽ trước.
export function slideBoard(ui, v, pos) {
  const prev = ui.drawn;
  ui.drawn = v.board;
  if (prev && prev.join() === v.board.join()) return;
  startRun(movesBetween(prev, v.board, v.last).map(({ from, to }) => {
    const [x0, y0] = pos(from), [x, y] = pos(to);
    return { id: to, ms: 240, frames: [{ transform: `translate(${x0 - x}px, ${y0 - y}px)` }, { transform: 'translate(0px, 0px)' }] };
  }));
}
