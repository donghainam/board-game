// Dòng trạng thái khi tới lượt ở Tiến Lên miền Nam / miền Bắc / Sâm Lốc (ANam chốt): nói rõ đang đi trước hay đang chặn bộ gì,
// để người chơi khỏi tưởng mình đi trước khi trên bàn đang có bộ của người khác.
// File mới (không thêm export vào shared/*.js cũ) để máy còn file cũ trong cache không bị trắng trang.
const NAME = { single: 'lá', pair: 'đôi', triple: 'sám', quad: 'tứ quý', straight: 'sảnh', pairseq: 'đôi thông' };

// trick: bộ trên bàn ({ cards }) hoặc null; type: loại bộ theo classify của engine; label(c): tên lá, vd "3♠".
export const turnText = (trick, type, label) => (trick
  ? `Lượt bạn · chặn ${NAME[type] || 'bộ'} ${trick.cards.map(label).join(' ')}`
  : 'Lượt bạn · bạn đi trước');
