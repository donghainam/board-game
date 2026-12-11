// Bài cho trang Học thế cờ tướng (cotuong/hoc.html). Thế sát cục tự soạn theo các đòn quen thuộc (song xe, pháo trùng,
// mã ngọa tào, mã hậu pháo…); test kiểm mọi lời giải (tests/cotuong-lessons.test.js).
// Bàn viết từ hàng 0 (phía Đen) xuống hàng 9 (phía Đỏ); chữ hoa = Đỏ, chữ thường = Đen: K tướng, A sĩ, B tượng, N mã, R xe, C pháo, P tốt.
// line: lời giải xen kẽ người giải / máy đỡ, mỗi nước "hàng cột hàng cột" theo chỉ số bàn (như sổ khai cuộc trong bot.js).
import { OPENINGS } from './bot.js';
import { start, apply, viewFor, legalMoves } from './engine.js';

export const LEVELS = ['Sát cục 1 nước', 'Sát cục 2 nước'];

const E = '.........';
const board = (rows) => { const b = Array(10).fill(E); Object.entries(rows).forEach(([r, s]) => { b[r] = s; }); return b; };

export const PUZZLES = [
  { id: 't1', level: 0, title: 'Song xe: một xe khoá, một xe chiếu', side: 'r', mate: 1, line: ['5808'],
    rows: board({ 0: '...k.....', 1: 'R........', 5: '........R', 9: '....K....' }) },
  { id: 't2', level: 0, title: 'Pháo trùng', side: 'r', mate: 1, line: ['7074'],
    rows: board({ 0: '...aka...', 5: '....C....', 7: 'C........', 9: '...K.....' }) },
  { id: 't3', level: 0, title: 'Mã ngọa tào', side: 'r', mate: 1, line: ['4223'],
    rows: board({ 0: '...aka...', 1: '........R', 4: '..N......', 9: '...K.....' }) },
  { id: 't4', level: 0, title: 'Xe chiếu, tướng đối mặt', side: 'r', mate: 1, line: ['5000'],
    rows: board({ 0: '...k.....', 1: '........R', 5: 'R........', 9: '....K....' }) },
  { id: 't5', level: 0, title: 'Mã hậu pháo', side: 'r', mate: 1, line: ['7074'],
    rows: board({ 0: '....k....', 2: '....N....', 7: 'C........', 9: '...K.....' }) },
  { id: 't6', level: 0, title: 'Mã bên sườn', side: 'r', mate: 1, line: ['3112'],
    rows: board({ 0: '...aka...', 1: '........R', 3: '.N.......', 9: '...K.....' }) },
  { id: 't7', level: 0, title: 'Bên Đen: song xe', side: 'b', mate: 1, line: ['4090'],
    rows: board({ 0: '.....k...', 4: 'r........', 8: '........r', 9: '...K.....' }) },
  { id: 't8', level: 1, title: 'Xe đuổi tướng lên, xe thứ hai chốt', side: 'r', mate: 2, line: ['5808', '0414', '6010'],
    rows: board({ 0: '....k....', 3: '....P....', 5: '........R', 6: 'R........', 9: '....K....' }) },
  { id: 't9', level: 1, title: 'Pháo ép sĩ, xe chiếu bí', side: 'r', mate: 2, line: ['7074', '0514', '5808'],
    rows: board({ 0: '...aka...', 3: '....P....', 5: 'R.......R', 7: 'C........', 9: '...K.....' }) },
];

// Giải thích từng nước của sổ khai cuộc (cùng thứ tự với OPENINGS trong bot.js), gọi nước theo cách quen của người chơi Việt.
const NOTES = {
  'Pháo đầu đối Bình phong mã': ['Pháo 2 bình 5: đưa Pháo về giữa nhắm Tốt đầu của Đen.', 'Mã 8 tiến 7: Đen lên Mã giữ Tốt đầu.', 'Mã 2 tiến 3: Đỏ lên Mã, che Tốt đầu và giữ Tốt 3.', 'Mã 2 tiến 3: Đen lên Mã thứ hai, hai Mã như tấm bình phong che giữa.', 'Xe 1 bình 2: Xe ra cột trống, sẵn sàng tiến lên.', 'Xe 9 bình 8: Đen cũng ra Xe.'],
  'Pháo đầu đối Thuận pháo': ['Pháo 2 bình 5: Pháo đầu nhắm Tốt giữa.', 'Pháo 8 bình 5: Đen cũng đặt Pháo giữa, cùng phía với Pháo Đỏ (Thuận pháo), đối công ngay.', 'Mã 2 tiến 3: che Tốt đầu.', 'Mã 8 tiến 7: Đen che Tốt đầu.', 'Xe 1 bình 2: Xe ra cột trống.', 'Xe 9 bình 8: Đen ra Xe.'],
  'Pháo đầu đối Nghịch pháo': ['Pháo 2 bình 5: Pháo đầu nhắm Tốt giữa.', 'Pháo 2 bình 5: Đen đặt Pháo giữa bằng Pháo phía ngược lại (Nghịch pháo), thế cờ đánh nhau quyết liệt.', 'Mã 2 tiến 3: che Tốt đầu.', 'Mã 2 tiến 3: Đen che Tốt đầu.', 'Xe 1 bình 2: Xe ra cột trống.', 'Xe 1 bình 2: Đen ra Xe.'],
  'Phi tượng cuộc': ['Tượng 3 tiến 5: lên Tượng giữ chắc trung tâm, lối chơi phòng thủ vững.', 'Mã 8 tiến 7: Đen lên Mã.', 'Mã 2 tiến 3: Đỏ lên Mã.', 'Tốt 7 tiến 1: Đen mở đường cho Mã.', 'Xe 1 bình 2: Xe ra cột trống.', 'Xe 9 bình 8: Đen ra Xe.'],
  'Tiến tốt cuộc': ['Tốt 3 tiến 1: mở đường cho Mã, thăm dò ý đồ của Đen.', 'Tốt 7 tiến 1: Đen đáp lại cùng cách.', 'Mã 2 tiến 3: Mã ra theo đường Tốt vừa mở.', 'Mã 8 tiến 7: Đen lên Mã.', 'Xe 1 bình 2: Xe ra cột trống.', 'Xe 9 bình 8: Đen ra Xe.'],
  'Khởi mã cuộc': ['Mã 2 tiến 3: mở cuộc bằng Mã, linh hoạt chuyển sang nhiều thế.', 'Tốt 7 tiến 1: Đen mở đường cho Mã.', 'Tốt 3 tiến 1: Đỏ mở đường thêm cho Mã.', 'Mã 8 tiến 7: Đen lên Mã.'],
};
export const LESSON_OPENINGS = OPENINGS.map((o) => ({ ...o, notes: NOTES[o.name] }));

// Phần thuần logic của trang học (shared/learn.js); hoc.js thêm phần vẽ và bot.
export const learnGame = {
  key: 'cotuong', colors: { r: 'Đỏ', b: 'Đen' }, first: 'r',
  start, apply, viewFor,
  moves: (s) => legalMoves(s.board, s.turn),
  puzzleState(order, rows, side) {
    const b = rows.join('').split('').map((ch) => (ch === '.' ? null : (ch === ch.toUpperCase() ? 'r' : 'b') + ch.toUpperCase()));
    return { ...start(order), board: b, turn: side };
  },
  move: (t) => ({ from: +t[0] * 9 + +t[1], to: +t[2] * 9 + +t[3] }),
  puzzles: PUZZLES, levels: LEVELS, openings: LESSON_OPENINGS, mateWord: 'chiếu bí',
};
