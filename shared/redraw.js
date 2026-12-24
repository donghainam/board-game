// Khi nào máy này được vẽ lại bàn vì có tin mới từ chủ bàn. Không import gì để test được bằng Node.
// Vẽ lại là thay hết nút trên bàn: trúng lúc đang bấm chuột thì nút cũ biến mất, cú bấm bị mất. Phòng càng đông càng hay gặp.
const HOLD = 300; // ms. Giữ lâu hơn (chạm giữ xem nghĩa lá, kéo mảnh ghép) thì vẫn vẽ, bàn không đứng hình
const CLICK = 50; // ms sau khi nhấc tay: trên điện thoại cú bấm tới sau lúc nhấc

export function gentleDraw(render) {
  let until = 0, timer = null;
  const done = () => { clearTimeout(timer); timer = null; };
  const go = () => { done(); render(); };
  return {
    press() { until = Date.now() + HOLD; },
    release() { until = Date.now() + CLICK; if (timer) { done(); timer = setTimeout(go, CLICK); } },
    click() { until = 0; }, // cú bấm đã tới nơi: kết quả của chính nó hiện ngay
    draw() { const wait = until - Date.now(); if (wait <= 0) go(); else timer ??= setTimeout(go, wait); },
    done, // vừa vẽ vì việc khác: khỏi vẽ thêm lần đang hoãn
  };
}
