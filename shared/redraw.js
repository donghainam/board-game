// Khi nào máy này được vẽ lại bàn vì có tin mới từ chủ bàn. Không import gì để test được bằng Node.
// Vẽ lại là thay hết nút trên bàn: trúng lúc đang bấm chuột thì nút cũ biến mất, cú bấm bị mất. Phòng càng đông càng hay gặp.
const HOLD = 300; // ms. Giữ lâu hơn (chạm giữ xem nghĩa lá, kéo mảnh ghép) thì vẫn vẽ, bàn không đứng hình
const CLICK = 50; // ms sau khi nhấc tay: trên điện thoại cú bấm tới sau lúc nhấc
const PICK = 30000; // ms đang mở ô chọn: vẽ lại là ô chọn đóng mất. Có hạn, kẻo mở ra rồi bỏ đó thì bàn đứng hình

export function gentleDraw(render) {
  let until = 0, picking = 0, timer = null;
  const done = () => { clearTimeout(timer); timer = null; };
  const go = () => { done(); render(); };
  const wait = () => Math.max(0, Math.max(until, picking) - Date.now()); // setTimeout ép số âm lớn về 32 bit, có thể thành chờ nhiều ngày
  const again = () => { if (timer) { done(); timer = setTimeout(go, wait()); } }; // đang hoãn: tính lại lúc vẽ
  return {
    press() { until = Date.now() + HOLD; },
    release() { until = Date.now() + CLICK; again(); },
    pick() { picking = Date.now() + PICK; again(); },
    picked() { picking = 0; again(); },
    click() { until = 0; }, // cú bấm đã tới nơi: kết quả của chính nó hiện ngay
    draw() { const ms = wait(); if (!ms) go(); else timer ??= setTimeout(go, ms); },
    done, // vừa vẽ vì việc khác: khỏi vẽ thêm lần đang hoãn
  };
}
