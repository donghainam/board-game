// Trang "Học thế cờ" dùng chung cho cờ vua, cờ tướng (ANam chốt): chơi một mình ngay trên máy, không cần phòng.
// - Giải thế cờ: bài chia cấp, mở dần (giải được 2/3 cấp trước thì mở cấp sau), lưu bài đã giải trên máy.
//   Đi sai thì báo "chưa đúng" cho thử lại; có Gợi ý (tô ô quân cần đi) và Xem lời giải.
//   Nước khác lời giải mà vẫn chiếu bí kịp số nước thì vẫn tính đúng (kiểm bằng mateIn).
// - Học khai cuộc: chọn khai cuộc + màu quân; máy đi bên kia theo sổ, mỗi nước kèm 1 câu giải thích; đi lệch sổ thì báo,
//   tô nước đúng. Hết sổ thì đánh tiếp với bot Vừa.
//
// g (mỗi game): { key, title, colors: { [màu]: tên }, first: màu đi trước, start(ids), apply, viewFor, moves(s): nước hợp lệ của bên tới lượt,
//   turnOf(s): màu tới lượt, puzzleState(rows, side): state từ hình bàn, move(str): { from, to, promo? }, boardSvg, ui, bot(v, level): Promise,
//   puzzles: [{ id, level, title, rows, side, mate, line }], levels: [tên cấp], openings: [{ name, moves, notes }],
//   mateWord: 'chiếu hết' (cờ vua) / 'chiếu bí' (cờ tướng) }
import { el, store } from './lobby.js';
import { mateIn } from './mate.js';
import { play as playSound, soundButton } from './sound.js';
import { boardSound } from './motion.js';

const ME = 'me', CPU = 'may';
const later = (ms) => new Promise((r) => setTimeout(r, ms));
const idTurn = (g, s) => g.viewFor(s, ME).turn;

export function learnPage(root, g) {
  const SAVE = 'bg.hoc.' + g.key;
  let solved;
  try { solved = new Set(JSON.parse(store.get(SAVE)) || []); } catch { solved = new Set(); }
  const save = () => store.set(SAVE, JSON.stringify([...solved]));
  const same = (a, b) => a.from === b.from && a.to === b.to && (a.promo || 'Q') === (b.promo || 'Q');

  let view = { t: 'menu', tab: 'puzzle' };
  let busy = false;

  const draw = () => root.replaceChildren(...(view.t === 'menu' ? menu() : play()).filter(Boolean));

  // ---------- Danh sách ----------
  function menu() {
    const tabs = el('div', { class: 'actions' },
      ...[['puzzle', '🧩 Giải thế cờ'], ['opening', '📖 Học khai cuộc']].map(([t, label]) =>
        el('button', { class: 'btn' + (view.tab === t ? ' btn-primary' : ''), onclick: () => { view = { t: 'menu', tab: t }; draw(); } }, label)));
    if (view.tab === 'opening') {
      return [tabs, ...g.openings.map((o) => el('div', { class: 'card-tile row', style: 'justify-content:space-between;gap:8px;flex-wrap:wrap' },
        el('b', {}, o.name),
        el('span', { class: 'actions' }, ...Object.entries(g.colors).map(([c, name]) =>
          el('button', { class: 'btn btn-small', onclick: () => openOpening(o, c) }, `Cầm ${name}`)))))];
    }
    const done = g.puzzles.filter((p) => solved.has(p.id)).length;
    // Đã giải bài nào ở cấp này thì cấp vẫn mở: thêm bài mới vào cấp trước không khoá lại người chơi cũ.
    const levelOpen = (lv) => lv === 0 || g.puzzles.some((p) => p.level === lv && solved.has(p.id)) || (() => { const prev = g.puzzles.filter((p) => p.level === lv - 1); return prev.filter((p) => solved.has(p.id)).length >= Math.ceil(prev.length * 2 / 3); })();
    return [tabs, el('p', { class: 'muted', style: 'text-align:center' }, `Đã giải ${done}/${g.puzzles.length} bài`),
      ...g.levels.map((name, lv) => {
        const open = levelOpen(lv);
        return el('div', { class: 'card-tile stack' },
          el('h3', { style: 'margin:0' }, `${open ? '' : '🔒 '}Cấp ${lv + 1}: ${name}`),
          open ? el('div', { class: 'actions', style: 'justify-content:flex-start' }, ...g.puzzles.filter((p) => p.level === lv).map((p, i) =>
            el('button', { class: 'btn btn-small' + (solved.has(p.id) ? ' btn-primary' : ''), title: p.title, onclick: () => openPuzzle(p) }, `${solved.has(p.id) ? '✓ ' : ''}Bài ${i + 1}`)))
            : el('p', { class: 'muted', style: 'margin:0' }, 'Giải được 2/3 số bài của cấp trước để mở.'));
      })];
  }

  // ---------- Bàn chơi ----------
  function play() {
    const v = { ...g.viewFor(view.s, ME), hint: view.hint ?? null };
    const myTurn = v.turn === ME && !v.winner && !busy && !view.over;
    if (!myTurn) { g.ui.selected = null; g.ui.promoAt = null; }
    const back = el('button', { class: 'btn btn-small', onclick: () => { busy = false; view = { t: 'menu', tab: view.kind }; draw(); } }, '← Danh sách');
    const buttons = el('div', { class: 'actions' });
    if (view.kind === 'puzzle' && !view.over) buttons.append(
      el('button', { class: 'btn', disabled: !myTurn, onclick: () => { view.hint = hintMove()?.from; view.msg = 'Ô tô xanh là quân cần đi.'; draw(); } }, '💡 Gợi ý'),
      el('button', { class: 'btn', disabled: busy, onclick: showSolution }, 'Xem lời giải'));
    if (view.kind === 'opening' && view.phase === 'book') buttons.append(
      el('button', { class: 'btn', disabled: !myTurn, onclick: () => { view.hint = view.line[view.k]?.from; view.msg = 'Ô tô xanh là quân cần đi theo sổ.'; draw(); } }, '💡 Gợi ý'));
    if (view.over) buttons.append(el('button', { class: 'btn btn-primary', onclick: () => (view.kind === 'puzzle' ? openPuzzle(view.p) : openOpening(view.o, view.mine)) }, 'Làm lại'));
    if (view.over && view.kind === 'puzzle') {
      const next = g.puzzles[g.puzzles.indexOf(view.p) + 1];
      if (next) buttons.append(el('button', { class: 'btn', onclick: () => openPuzzle(next) }, 'Bài tiếp →'));
    }
    return [
      el('div', { class: 'row', style: 'justify-content:space-between;gap:8px' }, back, el('b', {}, view.title)),
      v.check && !v.winner ? el('div', { class: 'check', role: 'alert' }, 'Chiếu!') : null,
      g.boardSvg(v, view.mine !== g.first, myTurn, onMove, draw),
      g.ui.promoAt ? el('div', { class: 'actions' }, el('span', {}, 'Phong cấp thành Hậu'),
        el('button', { class: 'btn', onclick: () => { const m = g.ui.promoAt; g.ui.promoAt = null; onMove({ type: 'move', ...m, promo: 'Q' }); } }, 'OK')) : null,
      el('div', { class: 'status' + (myTurn ? ' me' : ''), role: 'status' }, view.msg || ''),
      buttons,
    ];
  }

  const step = (m) => { const r = g.apply(view.s, idTurn(g, view.s), { type: 'move', ...m }); if (r.ok) { const p = g.viewFor(view.s, ME); view.s = r.state; playSound(boardSound(p, g.viewFor(view.s, ME))); } return r.ok; };

  // ---------- Giải thế cờ ----------
  function openPuzzle(p) {
    const order = p.side === g.first ? [ME, CPU] : [CPU, ME];
    busy = false;
    view = { t: 'play', kind: 'puzzle', p, title: p.title, mine: p.side, s: g.puzzleState(order, p.rows, p.side), k: 0, left: p.mate, onLine: true,
      msg: `${g.colors[p.side]} đi, ${g.mateWord} trong ${p.mate} nước.` };
    draw();
  }
  // Nước gợi ý: theo lời giải nếu còn đúng đường, không thì tự tìm.
  const hintMove = () => (view.onLine ? g.move(view.p.line[view.k]) : mateIn(g, view.s, view.left));

  async function onMovePuzzle(m) {
    const expect = view.onLine ? g.move(view.p.line[view.k]) : null;
    const ok = (expect && same(m, expect)) || (() => { // nước khác lời giải: vẫn đúng nếu sau nước đó còn chiếu bí kịp
      const r = g.apply(view.s, ME, { type: 'move', ...m });
      if (!r.ok) return false;
      if (r.state.winner === ME) return true;
      return view.left > 1 && g.moves(r.state).every((x) => { const t = g.apply(r.state, CPU, { type: 'move', ...x }); return t.ok && mateIn(g, t.state, view.left - 1); });
    })();
    if (!ok) { view.msg = '❌ Chưa đúng, thử lại nhé.'; view.hint = null; draw(); return; }
    view.onLine = view.onLine && !!expect && same(m, expect);
    step(m);
    view.hint = null;
    if (view.s.winner === ME) return finishPuzzle(true);
    view.msg = '✅ Đúng! Máy đang đỡ…';
    busy = true; draw();
    const cur = view;
    await later(600);
    if (view !== cur) return; // đã rời bài này
    const reply = view.onLine ? g.move(view.p.line[view.k + 1]) : g.moves(view.s)[0];
    step(reply);
    busy = false; view.k += 2; view.left -= 1;
    view.msg = `Tới lượt bạn: ${g.mateWord} trong ${view.left} nước.`;
    draw();
  }

  function finishPuzzle(byMe) {
    view.over = true;
    if (byMe) { solved.add(view.p.id); save(); view.msg = `🎉 ${g.mateWord[0].toUpperCase() + g.mateWord.slice(1)}! Giải xong bài này.`; } else view.msg = 'Đó là lời giải. Thử tự làm lại nhé.';
    draw();
  }

  async function showSolution() {
    if (view.kind !== 'puzzle' || busy) return;
    const p = view.p;
    openPuzzle(p);
    busy = true;
    const cur = view;
    for (const t of p.line) { draw(); await later(700); if (view !== cur) return; step(g.move(t)); }
    busy = false;
    finishPuzzle(false);
  }

  // ---------- Học khai cuộc ----------
  function openOpening(o, mine) {
    const order = mine === g.first ? [ME, CPU] : [CPU, ME];
    busy = false;
    view = { t: 'play', kind: 'opening', o, mine, title: o.name, s: g.start(order), line: o.moves, k: 0, phase: 'book', msg: '' };
    advanceBook();
  }
  async function advanceBook() {
    if (view.k >= view.line.length) {
      view.phase = 'free';
      view.msg = (view.msg ? view.msg + ' ' : '') + 'Hết bài khai cuộc. Đánh tiếp với bot Vừa!';
      draw();
      if (idTurn(g, view.s) === CPU) await botMove();
      return;
    }
    if (idTurn(g, view.s) === ME) { draw(); return; }
    busy = true; draw();
    const cur = view;
    await later(600);
    if (view !== cur) return;
    const note = view.o.notes[view.k];
    step(view.line[view.k]);
    view.k++;
    busy = false;
    view.msg = `Máy: ${note}`;
    advanceBook();
  }
  async function botMove() {
    busy = true; draw();
    const cur = view;
    const a = await g.bot(g.viewFor(view.s, CPU), 'Vừa');
    if (view !== cur) return;
    busy = false;
    step(a);
    view.msg = 'Tới lượt bạn.';
    endCheck() || draw();
  }
  function endCheck() {
    if (!view.s.winner) return false;
    view.over = true;
    view.msg = view.s.winner === ME ? '🎉 Bạn thắng!' : [].concat(view.s.winner).length ? '😅 Máy thắng.' : '🤝 Hoà.';
    draw();
    return true;
  }
  async function onMoveOpening(m) {
    if (view.phase === 'book') {
      const expect = view.line[view.k];
      if (!same(m, expect)) { view.hint = expect.from; view.msg = '❌ Theo sổ khai cuộc nên đi nước khác. Ô tô xanh là quân cần đi.'; draw(); return; }
      const note = view.o.notes[view.k];
      step(m);
      view.k++; view.hint = null;
      view.msg = `✅ ${note}`;
      return advanceBook();
    }
    step(m);
    view.hint = null; view.msg = 'Máy đang nghĩ…';
    if (!endCheck()) await botMove();
  }

  // boardSvg gọi send({ type: 'move', from, to, promo? })
  function onMove(a) {
    if (busy) return;
    const m = { from: a.from, to: a.to, ...(a.promo ? { promo: a.promo } : {}) };
    if (!g.moves(view.s).some((x) => same(x, m))) return;
    (view.kind === 'puzzle' ? onMovePuzzle : onMoveOpening)(m);
  }

  document.querySelector('.top')?.lastElementChild.append(soundButton());
  draw();
}
