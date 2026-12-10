// Kéo thả để tự xếp bài trên tay (ANam chốt), dùng cho các game bài tây.
// Thứ tự chỉ nằm trên máy người chơi, không gửi lên chủ bàn. Lá mới về (bốc, ăn, bốc bài trên bàn) nằm cuối.
// Kéo dùng listener trên window và vẽ lại sau mỗi lần đổi chỗ, nên bot đánh làm bàn vẽ lại giữa chừng cũng không đứt kéo.

let order = [];
let drag = null; // { c, x, y, moved }

// Bài trên tay theo thứ tự người chơi đã xếp.
export function handOrder(hand) {
  order = order.filter((c) => hand.includes(c));
  for (const c of hand) if (!order.includes(c)) order.push(c);
  return [...order];
}

// Vị trí mới của lá đang kéo: số lá khác có tâm nằm bên trái điểm chạm.
export function moveTo(list, c, centers, x) {
  const rest = list.filter((d) => d !== c);
  const at = centers.filter((cx, i) => list[i] !== c && cx < x).length;
  return [...rest.slice(0, at), c, ...rest.slice(at)];
}

// Thuộc tính gắn vào lá c trên tay. Chạm rồi thả tại chỗ vẫn là chọn lá như cũ; kéo ngang quá 8px mới là xếp bài.
export function dragAttrs(c, rerender) {
  return {
    style: 'touch-action:none', // điện thoại: không để trình duyệt cuộn khi kéo lá
    onpointerdown: (e) => {
      if (e.button) return;
      drag = { c, x: e.clientX, y: e.clientY, moved: false };
      const move = (ev) => {
        if (!drag.moved && Math.abs(ev.clientX - drag.x) < 8) return;
        drag.moved = true;
        const fan = document.querySelector('.fan');
        if (!fan) return;
        const centers = [...fan.children].map((n) => { const r = n.getBoundingClientRect(); return r.left + r.width / 2; });
        const next = moveTo(order, c, centers, ev.clientX);
        if (next.join() !== order.join()) { order = next; rerender(); }
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        if (drag?.moved) { // nuốt cú click ngay sau khi thả, để kéo xong không bị tính là chọn lá
          const eat = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
          window.addEventListener('click', eat, { capture: true, once: true });
          setTimeout(() => window.removeEventListener('click', eat, { capture: true }), 0);
        }
        drag = null;
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    },
  };
}
