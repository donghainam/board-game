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

// Hiệu ứng khi kéo (ANam yêu cầu): lá được nhấc lên thành "lá bay" (ghost) to hơn, nghiêng, có bóng, đi theo tay;
// chỗ lá sẽ rơi xuống trên tay hiện lá mờ; các lá khác trượt nhường chỗ; thả tay thì lá bay trượt về đúng chỗ.
// Lá bay gắn vào body nên bàn vẽ lại (bot đánh) cũng không mất.
const GHOST = 'position:fixed;margin:0;z-index:1000;pointer-events:none;transition:none;'
  + 'transform:scale(1.15) rotate(-5deg);box-shadow:0 14px 28px rgb(0 0 0 / .5);outline:2px solid var(--accent, #e8590c);';
const slot = () => { const fan = document.querySelector('.fan'); return fan && fan.children[order.indexOf(drag?.c)]; };

// Vẽ lại rồi cho các lá đổi chỗ trượt từ vị trí cũ sang vị trí mới (kiểu FLIP), thay vì nhảy cóc.
function reorder(next, rerender) {
  const fan = document.querySelector('.fan');
  const before = new Map(fan ? [...fan.children].map((n, i) => [order[i], n.getBoundingClientRect().left]) : []);
  order = next;
  rerender();
  const fan2 = document.querySelector('.fan');
  if (!fan2) return;
  [...fan2.children].forEach((n, i) => {
    const dx = (before.get(order[i]) ?? NaN) - n.getBoundingClientRect().left;
    if (order[i] !== drag?.c && Math.abs(dx) > 1) n.animate?.([{ translate: `${dx}px 0` }, { translate: '0 0' }], { duration: 160, easing: 'ease-out' });
  });
}

// Thuộc tính gắn vào lá c trên tay. Chạm rồi thả tại chỗ vẫn là chọn lá như cũ; kéo ngang quá 8px mới là xếp bài.
export function dragAttrs(c, rerender) {
  const lifted = drag?.moved && drag.c === c;
  return {
    // touch-action: điện thoại không cuộn trang khi kéo lá; lá đang được nhấc lên chỉ còn bóng mờ giữ chỗ
    style: 'touch-action:none' + (lifted ? ';opacity:.3;filter:grayscale(.6)' : ''),
    onpointerdown: (e) => {
      if (e.button) return;
      const r = e.currentTarget.getBoundingClientRect();
      drag = { c, x: e.clientX, y: e.clientY, moved: false, src: e.currentTarget, ox: e.clientX - r.left, oy: e.clientY - r.top, ghost: null };
      const move = (ev) => {
        if (!drag.moved && Math.abs(ev.clientX - drag.x) < 8) return;
        if (!drag.moved) { // bắt đầu kéo: nhấc lá lên
          drag.moved = true;
          const g = drag.src.cloneNode(true);
          g.removeAttribute('id');
          g.style.cssText = GHOST;
          document.body.append(g);
          drag.ghost = g;
          if (navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate(15);
          rerender(); // hiện bóng mờ giữ chỗ
        }
        drag.ghost.style.left = `${ev.clientX - drag.ox}px`;
        drag.ghost.style.top = `${ev.clientY - drag.oy}px`;
        const fan = document.querySelector('.fan');
        if (!fan) return;
        const centers = [...fan.children].map((n) => { const b = n.getBoundingClientRect(); return b.left + b.width / 2; });
        const next = moveTo(order, c, centers, ev.clientX);
        if (next.join() !== order.join()) reorder(next, rerender);
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        if (drag?.moved) { // nuốt cú click ngay sau khi thả, để kéo xong không bị tính là chọn lá
          const eat = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
          window.addEventListener('click', eat, { capture: true, once: true });
          setTimeout(() => window.removeEventListener('click', eat, { capture: true }), 0);
          const g = drag.ghost, to = slot()?.getBoundingClientRect();
          drag = null;
          rerender(); // lá thật hiện lại ở chỗ mới
          // lá bay trượt về chỗ mới rồi biến mất
          if (to) g.animate?.([{}, { left: `${to.left}px`, top: `${to.top}px`, transform: 'scale(1) rotate(0deg)', opacity: 0.6 }], { duration: 140, easing: 'ease-in', fill: 'forwards' });
          setTimeout(() => g.remove(), to ? 150 : 0); // hẹn giờ thay vì onfinish: tab chạy nền có thể không chạy xong animation
          return;
        }
        drag = null;
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    },
  };
}
