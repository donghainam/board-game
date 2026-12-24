// Chồng bài giữa bàn + hiệu ứng chia bài / bốc bài cho các game bài (ANam chốt).
// - deckPile(n): chồng lá úp, càng ít lá càng mỏng, số lá ghi trên mặt; under: lá nằm ngang ló ra dưới chồng (lá chủ Tấn).
// - dealFx(...): gọi trong renderTable mỗi lần vẽ. So với lần vẽ trước: ai có thêm lá thì cho lá úp bay từ chồng bài
//   (hoặc giữa bàn nếu không phải bốc từ chồng) tới ghế người đó, hoặc tới bài trên tay nếu là mình.
//   Đầu ván (nhật ký vừa bắt đầu lại) thì chia lần lượt theo vòng như chia bài thật.
// Hiệu ứng chỉ để nhìn: lá bay gắn vào body, không chặn bấm, không làm chậm lượt chơi hay bot.
// File mới (không sửa shared/*.js cũ) nên không vướng chuyện cache GitHub Pages trộn file cũ / mới.

const CSS = `
.deck-pile { position:relative; isolation:isolate; width:clamp(30px, 9cqw, 46px); aspect-ratio:5/7; flex:none; }
.deck-pile .db { position:absolute; inset:0; border-radius:6px; border:2px solid #fff; box-shadow:0 1px 2px #0006;
  background:var(--card-back, repeating-linear-gradient(45deg,#6b4a1f 0 5px,#8a6431 5px 10px)) center / 100% 100%; }
.deck-pile .dn { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; z-index:9;
  font:800 clamp(11px, 3.4cqw, 16px)/1 system-ui, sans-serif; color:#fff; text-shadow:0 1px 3px #000;
  background:radial-gradient(circle, rgb(90 12 20 / .88) 0 11px, transparent 12px); }
.deck-pile.empty .dn { background:none; }
.deck-pile.empty .db { background:none; border:2px dashed rgb(255 255 255 / .35); box-shadow:none; }
.deck-pile .under { position:absolute; left:38%; top:14%; z-index:-1; transform:rotate(90deg); }
.deck-pile:has(.under) { margin-right:clamp(16px, 6cqw, 30px); } /* chừa chỗ cho lá nằm ngang ló ra bên phải */
.fly-card { position:fixed; z-index:900; pointer-events:none; width:30px; aspect-ratio:5/7; border-radius:5px; border:2px solid #fff;
  background:var(--card-back, repeating-linear-gradient(45deg,#6b4a1f 0 5px,#8a6431 5px 10px)) center / 100% 100%; box-shadow:0 4px 10px #0008; }
`;
if (typeof document !== 'undefined' && !document.getElementById('deal-css')) {
  const st = document.createElement('style');
  st.id = 'deal-css';
  st.textContent = CSS;
  document.head.append(st);
}

const div = (cls, text) => { const d = document.createElement('div'); d.className = cls; if (text != null) d.textContent = text; return d; };

export function deckPile(n, under = null) {
  const p = div('deck-pile' + (n ? '' : ' empty'));
  p.title = `Chồng bài: ${n} lá`;
  p.setAttribute('aria-label', `Chồng bài còn ${n} lá`);
  const layers = n ? Math.min(5, Math.ceil(n / 8)) : 1; // độ dày: tối đa 5 lớp
  for (let i = layers - 1; i >= 0; i--) {
    const d = div('db');
    d.style.transform = `translate(${-i * 1.5}px, ${-i * 1.5}px)`;
    p.append(d);
  }
  if (under) { under.classList.add('under'); p.append(under); }
  p.append(div('dn', String(n)));
  return p;
}

// Lá úp bay từ src (DOMRect) tới dst (DOMRect), bắt đầu sau delay ms.
function fly(src, dst, delay, ms) {
  const c = div('fly-card');
  const x0 = src.left + src.width / 2 - 15, y0 = src.top + src.height / 2 - 21;
  const x1 = dst.left + dst.width / 2 - 15, y1 = dst.top + dst.height / 2 - 21;
  c.style.left = `${x0}px`;
  c.style.top = `${y0}px`;
  c.style.opacity = '0';
  document.body.append(c);
  const a = c.animate?.([
    { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 },
    { transform: `translate(${x1 - x0}px, ${y1 - y0}px) rotate(${(Math.random() * 30 - 15).toFixed(0)}deg) scale(.85)`, opacity: 1, offset: 0.85 },
    { transform: `translate(${x1 - x0}px, ${y1 - y0}px) scale(.8)`, opacity: 0 },
  ], { duration: ms, delay, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'both' });
  setTimeout(() => c.remove(), delay + ms + 50); // hẹn giờ thay vì onfinish: tab chạy nền có thể không chạy xong animation
  if (!a) c.remove();
}

// Lá úp mỗi người được thêm, chia theo vòng (người 1 lá 1, người 2 lá 1, …) như chia bài thật.
export function dealPlan(order, before, after) {
  const inc = order.map((id) => Math.max(0, (after[id] || 0) - (before[id] || 0)));
  const plan = [];
  for (let k = 0; k < Math.max(0, ...inc); k++) order.forEach((id, i) => { if (k < inc[i]) plan.push(id); });
  return plan;
}

let prev = null; // { key, counts, deck, logs }
export function dealFx({ order, me, counts, deck = null, logs = [] }) {
  const key = order.join();
  const fresh = prev ? logs.length < prev.logs : logs.length <= 2; // nhật ký bắt đầu lại = ván mới
  const old = fresh || !prev || prev.key !== key ? (fresh ? { counts: {}, deck: null } : null) : prev;
  prev = { key, counts: { ...counts }, deck, logs: logs.length };
  // tab đang ẩn (tắt màn hình, chuyển app) thì bỏ qua: khỏi dồn cả loạt lá bay lúc quay lại
  if (!old || typeof window === 'undefined' || document.hidden || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const plan = dealPlan(order, old.counts, counts);
  if (!plan.length) return;
  const fromDeck = old.deck == null ? plan.length : Math.max(0, old.deck - (deck ?? 0)); // còn lại là lá từ giữa bàn (vd Tấn bốc bài trên bàn)
  setTimeout(() => { // chờ bàn mới vẽ xong vào DOM (table.js gắn ngay sau renderTable) rồi mới đo vị trí
    const pile = document.querySelector('.deck-pile');
    const center = document.querySelector('.rt-center');
    const seats = [...document.querySelectorAll('.rt-seat')];
    const k = Math.max(0, order.indexOf(me));
    const ring = [...order.slice(k), ...order.slice(0, k)]; // cùng thứ tự ghế với roundTable (mình ở đầu)
    const target = (id) => (id === me && document.querySelector('.fan')) || seats[ring.indexOf(id)];
    const deal = fresh && plan.length > order.length;
    const step = deal ? Math.min(70, 1300 / plan.length) : 90; // chia cả bàn ~1,5 giây; bốc ~0,4 giây mỗi lá
    // Đo hết chỗ rồi mới gắn lá: vừa đo vừa gắn thì trình duyệt phải tính lại bố cục cho từng lá.
    plan.map((id, i) => {
      const src = (i < fromDeck && pile) || center, dst = target(id);
      return src && dst && [src.getBoundingClientRect(), dst.getBoundingClientRect(), i * step, deal ? 380 : 420];
    }).forEach((a) => a && fly(...a));
  }, 0);
}
