// Luật Xếp khối — thuần logic. ANam chốt: chơi một mình, không cần phòng; lưới 8×8, mỗi lượt 3 khối, đặt hết mới có 3 khối mới, không xoay;
// đầy hàng hoặc cột thì xoá; chơi vô tận lấy kỷ lục, không còn chỗ đặt là thua.

export const SIZE = 8;
export const EASY = 50; // tới hết lượt này, khối phát ra luôn có cách đặt hết; sau đó ngẫu nhiên hoàn toàn (ANam chốt)

// Chỉ thêm vào cuối: ván lưu trên máy ghi số thứ tự của hình, đổi hay chèn vào giữa là lệch khối trong khay.
const KINDS = ['#', '##', '###', '####', '#####', '##/##', '###/###/###', '###/###', '#./##', '#../#../###', '#../###', '..#/###', '.#./###', '.##/##.', '##./.##'];
const turned = (rows) => [...rows[0]].map((_, x) => rows.map((r) => r[x]).reverse().join(''));
// 37 hình, mỗi chiều xoay là một hình riêng. cells: các ô [x, y] tính từ góc trên trái; color: màu gỗ 1–6, chỉ để trang trí.
export const SHAPES = KINDS.flatMap((kind, k) => {
  const seen = new Map();
  for (let i = 0, r = kind.split('/'); i < 4; i++, r = turned(r)) seen.set(r.join('/'), r);
  return [...seen.values()].map((r) => ({ color: (k % 6) + 1, w: r[0].length, h: r.length, cells: r.flatMap((row, y) => [...row].flatMap((c, x) => (c === '#' ? [[x, y]] : []))) }));
});

const range = [...Array(SIZE).keys()], LINES = range.flatMap((a) => [range.map((b) => a * SIZE + b), range.map((b) => b * SIZE + a)]); // 8 hàng, 8 cột
const spots = range.flatMap((y) => range.map((x) => [x, y]));

// cells: 64 ô, 0 là trống, 1–6 là màu gỗ.
export function fits(cells, id, x, y) {
  const s = SHAPES[id];
  return x >= 0 && y >= 0 && x + s.w <= SIZE && y + s.h <= SIZE && s.cells.every(([i, j]) => !cells[(y + j) * SIZE + x + i]);
}
export const hasRoom = (cells, id) => spots.some(([x, y]) => fits(cells, id, x, y));

// Bàn sau khi đặt khối và xoá. gone: các ô vừa xoá; lines: số hàng và cột vừa xoá.
export function land(cells, id, x, y) {
  const next = [...cells];
  for (const [i, j] of SHAPES[id].cells) next[(y + j) * SIZE + x + i] = SHAPES[id].color;
  const full = LINES.filter((l) => l.every((c) => next[c])), gone = new Set(full.flat());
  for (const c of gone) next[c] = 0;
  return { cells: next, gone, lines: full.length };
}

// Có thứ tự và chỗ nào đặt hết được các khối này không.
export const solvable = (cells, ids) => !ids.length || ids.some((id, k) => ids.indexOf(id) === k
  && spots.some(([x, y]) => fits(cells, id, x, y) && solvable(land(cells, id, x, y).cells, ids.toSpliced(k, 1))));

export function deal(cells, turn, rand = Math.random) {
  const three = () => [0, 0, 0].map(() => Math.floor(rand() * SHAPES.length));
  if (turn > EASY) return three();
  for (let k = 0; k < 60; k++) { const ids = three(); if (solvable(cells, ids)) return ids; }
  return [0, 0, 0]; // ba khối 1 ô: hàng nào cũng còn ít nhất một ô trống nên chắc chắn đặt được
}

// tray: số thứ tự 3 hình, null là đã đặt; turn: lượt phát thứ mấy; run: số khối liên tiếp có xoá.
export function start(rand = Math.random) {
  const cells = Array(SIZE * SIZE).fill(0);
  return { cells, tray: deal(cells, 1, rand), turn: 1, score: 0, run: 0, over: false };
}

const stuck = (cells, tray) => !tray.some((id) => id !== null && hasRoom(cells, id));

// Trả ván mới, không đặt được thì trả lại đúng ván cũ.
export function put(s, slot, x, y, rand = Math.random) {
  const id = s.tray[slot] ?? null;
  if (s.over || id === null || !fits(s.cells, id, x, y)) return s;
  const { cells, lines } = land(s.cells, id, x, y), run = lines ? s.run + 1 : 0;
  let tray = s.tray.with(slot, null), { turn } = s;
  if (tray.every((i) => i === null)) tray = deal(cells, ++turn, rand);
  return { cells, tray, turn, score: s.score + SHAPES[id].cells.length + 10 * lines * lines * run, run, over: stuck(cells, tray) };
}

// Ván lưu trên máy: hỏng hoặc đã hết thì null.
export function restore(o) {
  try {
    const { cells, tray, turn, score, run, over } = o, int = (n, min, max = Infinity) => Number.isInteger(n) && n >= min && n <= max;
    const ok = !over && cells.length === SIZE * SIZE && cells.every((c) => int(c, 0, 6)) && tray.length === 3 && tray.every((i) => i === null || int(i, 0, SHAPES.length - 1))
      && int(turn, 1) && int(score, 0) && int(run, 0) && !stuck(cells, tray);
    return ok ? { cells, tray, turn, score, run, over: false } : null;
  } catch { return null; }
}
