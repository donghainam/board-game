// Bài cho trang Học thế cờ vua (covua/hoc.html). Thế cờ tự soạn từ các đòn chiếu hết kinh điển; test kiểm mọi lời giải
// (tests/covua-lessons.test.js). Bàn viết từ hàng 8 xuống hàng 1; chữ hoa = Trắng, chữ thường = Đen, '.' = ô trống.
// line: lời giải xen kẽ người giải / máy đỡ (e2e4, phong cấp thêm chữ quân: a7a8q).
import { OPENINGS } from './bot.js';
import { start, apply, viewFor, legalMoves } from './engine.js';

export const LEVELS = ['Chiếu hết 1 nước', 'Chiếu hết 2 nước', 'Chiếu hết 3 nước'];

export const PUZZLES = [
  { id: 'v1', level: 0, title: 'Chiếu hết hàng cuối', side: 'w', mate: 1, line: ['a1a8'],
    rows: ['......k.', '.....ppp', '........', '........', '........', '........', '........', 'R.....K.'] },
  { id: 'v2', level: 0, title: 'Mã ngạt thở', side: 'w', mate: 1, line: ['g5f7'],
    rows: ['......rk', '......pp', '........', '......N.', '........', '........', '........', '......K.'] },
  { id: 'v3', level: 0, title: 'Đòn học trò (Scholar)', side: 'w', mate: 1, line: ['h5f7'],
    rows: ['r.bqkb.r', 'pppp.ppp', '..n..n..', '....p..Q', '..B.P...', '........', 'PPPP.PPP', 'RNB.K.NR'] },
  { id: 'v4', level: 0, title: 'Thế cờ nhanh nhất (Fool\'s mate)', side: 'b', mate: 1, line: ['d8h4'],
    rows: ['rnbqkbnr', 'pppp.ppp', '........', '....p...', '......P.', '.....P..', 'PPPPP..P', 'RNBQKBNR'] },
  { id: 'v5', level: 0, title: 'Hai xe thay nhau', side: 'w', mate: 1, line: ['b1b8'],
    rows: ['.......k', 'R.......', '........', '........', '........', '........', '........', '.R....K.'] },
  { id: 'v6', level: 0, title: 'Xe mã kiểu Ả Rập', side: 'w', mate: 1, line: ['b7h7'],
    rows: ['.......k', '.R......', '.....N..', '........', '........', '........', '........', '......K.'] },
  { id: 'v7', level: 0, title: 'Hậu và vua dồn góc', side: 'w', mate: 1, line: ['c1c8'],
    rows: ['k.......', '........', '.K......', '........', '........', '........', '........', '..Q.....'] },
  { id: 'v8', level: 0, title: 'Tốt phong Hậu chiếu hết', side: 'w', mate: 1, line: ['a7a8q'],
    rows: ['.......k', 'P.......', '......K.', '........', '........', '........', '........', '........'] },
  { id: 'v12', level: 0, title: 'Hai tượng chéo nhau (Boden)', side: 'w', mate: 1, line: ['e2a6'],
    rows: ['..kr....', '...p....', '........', '........', '.....B..', '........', '....B...', '......K.'] },
  { id: 'v13', level: 0, title: 'Xe mã sát biên (Anastasia)', side: 'w', mate: 1, line: ['a3h3'],
    rows: ['........', '....N.pk', '........', '........', '........', 'R.......', '........', '......K.'] },
  { id: 'v14', level: 0, title: 'Hậu dựa tốt g6 (Damiano)', side: 'w', mate: 1, line: ['h5h7'],
    rows: ['.....rk.', '......p.', '......P.', '.......Q', '........', '........', '........', '......K.'] },
  { id: 'v15', level: 0, title: 'Hậu dựa tốt f6 (Lolli)', side: 'w', mate: 1, line: ['h6g7'],
    rows: ['.....rk.', '.....p.p', '.....PpQ', '........', '........', '........', '........', '......K.'] },
  { id: 'v16', level: 0, title: 'Vua kẹt giữa hai xe', side: 'w', mate: 1, line: ['b3e6'],
    rows: ['...rkr..', '........', '........', '........', '........', '.Q......', '........', '......K.'] },
  { id: 'v17', level: 0, title: 'Bên Đen: mã ngạt thở', side: 'b', mate: 1, line: ['e4f2'],
    rows: ['......k.', '........', '........', '........', '....n...', '........', '......PP', '......RK'] },
  { id: 'v9', level: 1, title: 'Hai xe đè hàng cuối', side: 'w', mate: 2, line: ['e2e8', 'd8e8', 'e1e8'],
    rows: ['...r..k.', '.....ppp', '........', '........', '........', '........', '....R...', '....R.K.'] },
  { id: 'v10', level: 1, title: 'Thí Hậu, mã ngạt thở', side: 'w', mate: 2, line: ['e6g8', 'f8g8', 'h6f7'],
    rows: ['.....r.k', '......pp', '....Q..N', '........', '........', '........', '........', '......K.'] },
  { id: 'v11', level: 1, title: 'Xe cắt đường, xe chiếu', side: 'w', mate: 2, line: ['b2b7', 'e8f8', 'a1a8'],
    rows: ['....k...', '........', '........', '........', '........', '........', '.R......', 'R.....K.'] },
  { id: 'v18', level: 1, title: 'Ván cờ nhà hát (Morphy)', side: 'w', mate: 2, line: ['b3b8', 'd7b8', 'd1d8'],
    rows: ['....kb.r', 'p..n.ppp', '....q...', '....p.B.', '....P...', '.Q......', 'PPP..PPP', '..KR....'] },
  { id: 'v19', level: 1, title: 'Bẫy Légal', side: 'w', mate: 2, line: ['c4f7', 'e8e7', 'c3d5'],
    rows: ['rn.qkbnr', 'ppp..p.p', '...p..p.', '....N...', '..B.P...', '..N.....', 'PPPP.PPP', 'R.BbK..R'] },
  { id: 'v20', level: 1, title: 'Thí Hậu mở đường chéo (Boden)', side: 'w', mate: 2, line: ['f3c6', 'b7c6', 'e2a6'],
    rows: ['..kr....', 'pp.n....', '..p.....', '........', '.....B..', '.....Q..', '....B...', '......K.'] },
  { id: 'v21', level: 1, title: 'Thí Hậu mở cột h (Anastasia)', side: 'w', mate: 2, line: ['h5h7', 'h8h7', 'a3h3'],
    rows: ['.....r.k', '....N.pp', '........', '.......Q', '........', 'R.......', '........', '......K.'] },
  { id: 'v22', level: 1, title: 'Xe mã dồn góc', side: 'w', mate: 2, line: ['a1a7', 'h7h6', 'a7h7'],
    rows: ['.......k', '.......p', '.....N..', '........', '........', '........', '........', 'R.....K.'] },
  { id: 'v23', level: 1, title: 'Bên Đen: thí Hậu hàng cuối', side: 'b', mate: 2, line: ['d5d1', 'a1d1', 'd8d1'],
    rows: ['...r..k.', '.....ppp', '........', '...q....', '........', '........', '.....PPP', 'R.....K.'] },
  { id: 'v24', level: 2, title: 'Mã ngạt thở đủ đòn', side: 'w', mate: 3, line: ['f7h6', 'g8h8', 'b3g8', 'd8g8', 'h6f7'],
    rows: ['...r..k.', 'p....Npp', '........', '........', '........', '.Q......', '........', '......K.'] },
  { id: 'v25', level: 2, title: 'Thí Xe, Hậu chốt (Damiano)', side: 'w', mate: 3, line: ['h1h8', 'g8h8', 'd1h5', 'h8g8', 'h5h7'],
    rows: ['.....rk.', '......p.', '....p.P.', '........', '........', '........', '........', '...Q..KR'] },
  { id: 'v26', level: 2, title: 'Thí Hậu, chiếu đôi (Réti – Tartakower 1910)', side: 'w', mate: 3, line: ['d3d8', 'e8d8', 'd2g5', 'd8e8', 'd1d8'],
    rows: ['rnb.kb.r', 'pp...ppp', '..p.....', '....q...', '....n...', '...Q....', 'PPPB.PPP', '..KR.BNR'] },
  { id: 'v27', level: 2, title: 'Mã dọn đường, thí Hậu (Anastasia)', side: 'w', mate: 3, line: ['d5e7', 'g8h8', 'h5h7', 'h8h7', 'a3h3'],
    rows: ['.....rk.', '.....ppp', '........', '...N...Q', '........', 'R.......', '........', '......K.'] },
  { id: 'v28', level: 2, title: 'Bên Đen: mã ngạt thở đủ đòn', side: 'b', mate: 3, line: ['f2h3', 'g1h1', 'b6g1', 'd1g1', 'h3f2'],
    rows: ['......k.', '........', '.q......', '........', '........', '........', 'P....nPP', '...R..K.'] },
];

// Giải thích từng nước của sổ khai cuộc (cùng thứ tự với OPENINGS trong bot.js).
const NOTES = {
  'Khai cuộc Ý': ['Tốt e4 chiếm trung tâm, mở đường cho Hậu và Tượng.', 'Đen đáp lại cũng chiếm trung tâm.', 'Mã ra f3, doạ ăn Tốt e5.', 'Mã c6 giữ Tốt e5.', 'Tượng c4 nhắm vào ô f7, điểm yếu của Đen.', 'Đen cũng đưa Tượng ra c5 nhắm f2.', 'Tốt c3 chuẩn bị đẩy d4 giành trung tâm.', 'Mã f6 phát triển và tấn công Tốt e4.', 'Tốt d3 giữ chắc Tốt e4.', 'Tốt d6 giữ Tốt e5, mở đường cho Tượng c8.'],
  'Tây Ban Nha': ['Tốt e4 chiếm trung tâm.', 'Đen đáp e5.', 'Mã f3 doạ Tốt e5.', 'Mã c6 giữ Tốt e5.', 'Tượng b5 ghim Mã c6, mã giữ Tốt e5 bị gây áp lực.', 'a6 hỏi Tượng: lui hay đổi?', 'Tượng lui a4, giữ ghim.', 'Mã f6 phát triển, tấn công e4.', 'Nhập thành cho Vua an toàn, Xe ra giữa.', 'Tượng e7 chuẩn bị nhập thành.'],
  'Scotch': ['Tốt e4 chiếm trung tâm.', 'Đen đáp e5.', 'Mã f3 doạ e5.', 'Mã c6 giữ e5.', 'd4 mở trung tâm ngay.', 'Đen ăn Tốt d4.', 'Mã ăn lại, đứng giữa bàn.', 'Mã f6 phát triển, doạ e4.', 'Mã c3 giữ Tốt e4 và phát triển thêm quân.'],
  'Sicilian': ['Tốt e4 chiếm trung tâm.', 'c5: Đen tranh ô d4 từ cánh, thế cờ lệch, nhiều cơ hội phản công.', 'Mã f3 chuẩn bị d4.', 'd6 giữ ô e5, mở đường Tượng c8.', 'd4 mở trung tâm.', 'Đen đổi Tốt: mở cột c cho Xe sau này.', 'Mã ăn lại, đứng giữa bàn.', 'Mã f6 tấn công e4.', 'Mã c3 giữ e4.', 'a6 (biến Najdorf) giữ ô b5, chuẩn bị b5 phản công.'],
  'Phòng thủ Pháp': ['Tốt e4 chiếm trung tâm.', 'e6 chuẩn bị d5, thế phòng thủ vững.', 'd4: Trắng có cặp Tốt trung tâm.', 'd5 tấn công ngay Tốt e4.', 'Mã c3 giữ e4.', 'Mã f6 tăng áp lực lên e4.', 'Tượng g5 ghim Mã f6.', 'Tượng e7 gỡ ghim.'],
  'Caro-Kann': ['Tốt e4 chiếm trung tâm.', 'c6 chuẩn bị d5, giữ Tượng c8 không bị kẹt.', 'd4 chiếm trung tâm.', 'd5 tấn công e4.', 'Mã c3 giữ e4.', 'Đen đổi Tốt ở e4.', 'Mã ăn lại, đứng mạnh ở e4.', 'Tượng f5 đuổi Mã và phát triển Tượng ra ngoài chuỗi Tốt.'],
  'Gambit Hậu từ chối': ['Tốt d4 chiếm trung tâm.', 'd5 đáp lại.', 'c4 "thí" Tốt để kéo Tốt d5 khỏi trung tâm.', 'e6 giữ chắc d5, từ chối ăn Tốt.', 'Mã c3 tăng áp lực lên d5.', 'Mã f6 giữ d5.', 'Tượng g5 ghim Mã f6.', 'Tượng e7 gỡ ghim, chuẩn bị nhập thành.'],
  'Gambit Hậu chấp nhận': ['Tốt d4 chiếm trung tâm.', 'd5 đáp lại.', 'c4 thí Tốt.', 'Đen ăn Tốt c4.', 'Mã f3 phát triển, giữ ô e5.', 'Mã f6 phát triển.', 'e3 mở đường Tượng f1 để ăn lại Tốt c4.', 'e6 mở đường Tượng f8.'],
  'Ấn Độ của Vua': ['Tốt d4 chiếm trung tâm.', 'Mã f6 kiểm soát e4 từ xa.', 'c4 chiếm thêm không gian.', 'g6 chuẩn bị đưa Tượng lên đường chéo dài.', 'Mã c3 phát triển.', 'Tượng g7 nhắm thẳng trung tâm.', 'e4: Trắng dựng trung tâm Tốt lớn.', 'd6 giữ ô e5, chờ phản công.', 'Mã f3 phát triển, chuẩn bị nhập thành.', 'Nhập thành: Vua Đen an toàn sau Tượng g7.'],
  'Khai cuộc Anh': ['c4 kiểm soát ô d5 từ cánh.', 'e5: Đen chiếm trung tâm.', 'Mã c3 giữ d5.', 'Mã f6 phát triển.', 'Mã f3 tấn công e5.', 'Mã c6 giữ e5.', 'g3 chuẩn bị đưa Tượng lên g2 nhắm đường chéo dài.'],
};
export const LESSON_OPENINGS = OPENINGS.map((o) => ({ ...o, notes: NOTES[o.name] }));

// Phần thuần logic của trang học (shared/learn.js); hoc.js thêm phần vẽ và bot.
const sq = (n) => (8 - Number(n[1])) * 8 + (n.charCodeAt(0) - 97);
export const learnGame = {
  key: 'covua', colors: { w: 'Trắng', b: 'Đen' }, first: 'w',
  start, apply, viewFor,
  moves: (s) => legalMoves(s.board, s.turn, s.castling, s.ep).filter((m) => !m.promo || m.promo === 'Q'),
  puzzleState(order, rows, side) {
    const board = rows.join('').split('').map((ch) => (ch === '.' ? null : (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase()));
    return { ...start(order), board, turn: side, castling: '', ep: null, keys: [] };
  },
  move: (t) => ({ from: sq(t.slice(0, 2)), to: sq(t.slice(2, 4)), ...(t[4] ? { promo: t[4].toUpperCase() } : {}) }),
  puzzles: PUZZLES, levels: LEVELS, openings: LESSON_OPENINGS, mateWord: 'chiếu hết',
};
