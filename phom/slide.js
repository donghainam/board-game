// Lá được chuyển (moved trong view) trượt từ chỗ cũ sang chỗ mới. Gọi mỗi lần vẽ, lúc bàn mới chưa nằm trong trang.
import { startRun, playRun } from '../shared/motion.js';

let slid = null; // lần chuyển đã cho trượt rồi: vẽ lại không trượt nữa

export function slideMoved(table, moved) {
  const key = moved && Object.values(moved).join(), at = () => document.querySelector(`.spot [data-m="${moved.card}"]`)?.getBoundingClientRect();
  const old = key && key !== slid ? at() : null;
  slid = key;
  queueMicrotask(() => {
    // Đo trên trang, không đo ở table: máy chủ bàn bấm Ăn thì bàn vẽ 2 lần liền, bàn vẽ trước đã bị thay ra nên đo được toàn số 0,
    // lá sẽ bay từ ngoài bàn vào như bốc lá khác.
    const now = old && at();
    if (now) startRun([{ id: moved.card, ms: 700, delay: 250, frames: [{ transform: `translate(${old.left - now.left}px, ${old.top - now.top}px)` }, { transform: 'none' }] }]);
    playRun(table);
  });
}
