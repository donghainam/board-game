// Kiểm thế cờ "chiếu bí trong n nước" cho trang Học thế cờ (shared/learn.js) và test bài thế cờ. Thuần logic, không DOM.
// g: { apply, viewFor, moves(s) } của game. Bên tới lượt chiếu bí trong n nước dù đối phương đỡ thế nào → trả nước đầu, không có thì null.
export function mateIn(g, s, n) {
  const turn = (x) => g.viewFor(x, '').turn;
  const me = turn(s);
  for (const m of g.moves(s)) {
    const r = g.apply(s, me, { type: 'move', ...m });
    if (!r.ok) continue;
    if (r.state.winner === me) return m;
    if (n <= 1 || r.state.winner) continue;
    const replies = g.moves(r.state);
    if (replies.length && replies.every((x) => { const t = g.apply(r.state, turn(r.state), { type: 'move', ...x }); return t.ok && mateIn(g, t.state, n - 1); })) return m;
  }
  return null;
}
