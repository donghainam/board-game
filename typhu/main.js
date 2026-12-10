import { el, toast } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { ANIM, segMs, BOARD, RENT, BEACH_RENT, BEACHES, JAIL_FINE, start, apply, viewFor, forceSkip, nextTimer, onTimer, rentOf, buildCost, buyCost, squareValue, sellValue, FEST_MAX, THEME_IDS, FLY_FEE, HOT_X, TAX_RATE, taxOf } from './engine.js?v=11'; // ?v: main.js mới luôn đi với engine.js mới, không lấy bản cũ trong cache
import { botAction } from './bot.js';
import { DEFS, SCENES, DRUM, THEMES, slab as slabSvg } from './scenes.js?v=11';

// CSS của bàn cờ nằm chung file với code vẽ: GitHub Pages cho trình duyệt giữ mỗi file tới 10 phút, nếu CSS ở index.html
// còn bản cũ mà main.js đã bản mới (hoặc ngược lại) thì nhà / quân cờ bị đặt sai chỗ. Chung một file thì luôn khớp nhau.
const CSS = `
  /* Bộ màu "Trời biển" (ANam chọn): quanh bàn vẽ cảnh trời biển (SEA trong scenes.js), giữa bàn sơn mài đỏ son viền chỉ vàng. Nền cả trang theo giao diện sáng / tối của máy. */
  :root { --p0:#e03131; --p1:#1c7ed6; --p2:#2f9e44; --p3:#f08c00; --p4:#ae3ec9; --p5:#15aabf; --tile:#fbf7f0; --tile-ink:#2a2118; }
  .wrap { max-width: 980px; }
  /* Sân khấu: bàn cờ xoay 45° và nghiêng 55° (isometric); 4 góc trống đặt thẻ người chơi. Đơn vị cqw = % bề rộng sân khấu. */
  .stage { --bt:53%; position:relative; width:100%; aspect-ratio:1.4; container-type:inline-size; border-radius:var(--radius); overflow:hidden; box-shadow:var(--shadow);
           background:#8fd3f4; }
  .sea { position:absolute; inset:0; }
  .sea svg { display:block; width:100%; height:100%; }
  /* Khối bàn (thành gỗ, bãi cát, bóng) vẽ phẳng ngay dưới bàn: SVG 100×70cqw, gốc toạ độ trùng tâm bàn. */
  .slab { position:absolute; left:0; top:calc(var(--bt) - 35cqw); width:100cqw; height:70cqw; pointer-events:none; }
  .slab svg { display:block; width:100%; height:100%; overflow:visible; }
  .board3d { position:absolute; left:50%; top:var(--bt); width:66cqw; aspect-ratio:1; display:grid; grid-template:repeat(9,1fr)/repeat(9,1fr); gap:.3cqw; padding:.4cqw;
             background:#d9cbb4; border-radius:.3cqw; transform:translate(-50%,-50%) rotateX(55deg) rotateZ(45deg); transform-style:preserve-3d; }
  .field svg { display:block; width:92%; height:92%; margin:4%; }
  .field { grid-row:2/9; grid-column:2/9; border-radius:.6cqw; background:radial-gradient(circle at 50% 45%, #c8372a, #9a1f17 60%, #6e130e);
           box-shadow:inset 0 0 0 .3cqw #e0ad4a, inset 0 0 0 .55cqw #7a1611, inset 0 0 0 .7cqw #f0cf7a, inset 0 0 2.5cqw rgb(0 0 0 / .4); }
  /* Màu giữa bàn theo bộ nền (mặc định ở trên = Biển đảo: sơn mài đỏ son). */
  .th-pho .field { background:radial-gradient(circle at 50% 45%, #3a2f28, #1c1612 60%, #0b0806); }
  .th-ruong .field { background:radial-gradient(circle at 50% 45%, #7cb35a, #4d8a34 60%, #2f6224); }
  .th-tet .field { background:radial-gradient(circle, rgb(255 214 102 / .5) 0 .12cqw, transparent .16cqw) 0 0 / 2.2cqw 2.2cqw, radial-gradient(circle, rgb(255 214 102 / .35) 0 .1cqw, transparent .14cqw) 1.1cqw 1.3cqw / 2.6cqw 2.6cqw, radial-gradient(circle at 50% 45%, #d01f2a, #a3121b 60%, #700a10); }
  /* Ô là khối đất: thành ô vẽ bằng box-shadow xếp lớp lệch về (+x,+y) — sau khi xoay 45° và nghiêng 55° chính là hướng xuống màn hình.
     Trên là lớp cỏ, dưới là đất nâu sẫm dần, cuối là bóng đổ. Ô được vẽ từ xa đến gần (renderTable sắp theo r+c) để ô gần che thành ô xa. */
  .sq { box-shadow:.2cqw .2cqw 0 #86c84e, .4cqw .4cqw 0 #6fae3a, .6cqw .6cqw 0 #5a9230, .8cqw .8cqw 0 #9a6c3e, 1cqw 1cqw 0 #8a6038, 1.2cqw 1.2cqw 0 #7d552f,
        1.4cqw 1.4cqw 0 #734d2b, 1.6cqw 1.6cqw 0 #694627, 1.8cqw 1.8cqw 0 #5f3f22, 2cqw 2cqw 0 #55381e, 2.4cqw 2.4cqw 1cqw rgb(0 0 0 / .35); }
  .sq { position:relative; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:.1cqw; min-width:0; min-height:0; overflow:hidden;
        padding:.2cqw; border:0; border-radius:.4cqw; background:var(--tile); color:var(--tile-ink); font:600 clamp(5px,1.15cqw,11px)/1.05 system-ui, sans-serif; text-align:center; cursor:pointer; }
  /* Tranh nền (scenes.js) che nền ô, nên viền chủ / tăng giá / sọc thế chấp vẽ trên lớp ::after phủ lên trên tranh. */
  .sq .scene { position:absolute; inset:0; }
  .sq .scene svg { display:block; width:100%; height:100%; }
  .s2 .scene, .s4 .scene { transform:rotate(-90deg); }
  .sq::after { content:''; position:absolute; inset:0; pointer-events:none; }
  .sq.hot::after { box-shadow:inset 0 0 0 .3cqw #ff922b; }
  .sq[style*="--own"]::after { background:color-mix(in srgb, var(--own) 14%, transparent); box-shadow:inset 0 0 0 .35cqw var(--own); }
  .sq.hot[style*="--own"]::after { box-shadow:inset 0 0 0 .35cqw var(--own), inset 0 0 0 .65cqw #ff922b; }
  .sq.mort::after { background:repeating-linear-gradient(45deg, rgb(255 255 255 / .6) 0 4px, transparent 4px 8px); }
  .sq.scened .nm, .sq.scened .rent { background:rgb(255 255 255 / .85); border-radius:.4cqw; padding:0 .3cqw; }
  .sq.sel { outline:.5cqw solid var(--accent); z-index:1; }
  .sq.corner { font-size:clamp(6px,1.3cqw,12px); }
  /* Thanh màu nhóm nằm ở mép trong của ô (giáp sân cỏ); chữ ở cạnh 2 và 4 xoay để chạy dọc theo cạnh bàn. */
  .sq .bar { position:absolute; }
  .s1 .bar { inset:0 0 auto 0; height:18%; } .s3 .bar { inset:auto 0 0 0; height:18%; }
  .s2 .bar { inset:0 0 0 auto; width:18%; } .s4 .bar { inset:0 auto 0 0; width:18%; }
  .sq .in { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:.15cqw; padding:.3cqw; }
  .s2 .in, .s4 .in { transform:rotate(-90deg); }
  .s1 .in { padding-top:1.3cqw; } .s3 .in { padding-bottom:1.3cqw; }
  /* Tên + tiền thuê nằm sát mép dưới ô (mép gần người xem) để nhà xây trên ô không đè mất chữ. */
  .s1 .in, .s2 .in, .s3 .in, .s4 .in { justify-content:flex-end; }
  .sq.built .nm, .sq.built .rent { visibility:hidden; } /* thay bằng .tlabel nổi trên nhà */
  .labels { position:absolute; inset:0; pointer-events:none; }
  .tlabel { position:absolute; left:calc(50% + var(--x) * 1cqw); top:calc(var(--bt) + var(--y) * 1cqw); transform:translate(-50%,-50%);
            display:flex; flex-direction:column; align-items:center; padding:.1cqw .5cqw; border-radius:.6cqw; background:rgb(255 255 255 / .9);
            border:.2cqw solid var(--own); color:var(--tile-ink); font-size:clamp(6px,1.15cqw,11px); line-height:1.1; white-space:nowrap; box-shadow:0 .2cqw .4cqw rgb(0 0 0 / .3); }
  .tlabel b { font-weight:700; }
  .s2 .in { padding-bottom:1.3cqw; } .s4 .in { padding-top:1.3cqw; }
  .sq .ic { font-size:clamp(7px,1.8cqw,16px); line-height:1; }
  .sq .nm { word-break:break-word; }
  /* Ô Cơ hội: vòng quay nhiều màu */
  .wheel { display:block; width:clamp(9px,2.6cqw,24px); aspect-ratio:1; border-radius:50%; border:.25cqw solid #fff; box-shadow:0 0 0 .1cqw rgb(0 0 0 / .2);
           background:conic-gradient(#e03131 0 60deg,#fab005 0 120deg,#40c057 0 180deg,#15aabf 0 240deg,#7950f2 0 300deg,#f783ac 0); }
  .wheel.big { width:clamp(64px,15cqw,140px); border-width:clamp(3px,.6cqw,6px); box-shadow:0 .8cqw 1.2cqw rgb(0 0 0 / .3); animation:spin 1.2s cubic-bezier(.2,.7,.3,1) both; }
  @keyframes spin { from { transform:rotate(0); } to { transform:rotate(1440deg); } }
  .spinner { position:relative; display:grid; place-items:center; }
  .pointer { position:absolute; top:-1cqw; width:0; height:0; border:clamp(6px,1.2cqw,11px) solid transparent; border-top:clamp(10px,2cqw,18px) solid #2a2118; border-bottom:0; }
  /* 4 ô góc */
  .k-start { background:linear-gradient(90deg, transparent 38%, #222 38% 40%, transparent 40%),
             repeating-conic-gradient(#222 0 25%, #fff 0 50%) 0 0 / 1.1cqw 1.1cqw; }
  /* Bãi biển: nước xanh, sóng trắng, cát vàng */
  .sq.beach { background:radial-gradient(ellipse 70% 30% at 30% 62%, rgb(255 255 255 / .7) 0 30%, transparent 32%),
              linear-gradient(170deg, #22b8cf 0 40%, #99e9f2 40% 47%, #fff3bf 47% 52%, #ffd43b 52%); }
  .sq.beach .nm { background:rgb(255 255 255 / .85); border-radius:.4cqw; padding:0 .3cqw; }
  .k-jail { background:radial-gradient(ellipse 42% 36% at 50% 58%, #f6d98b 0 92%, #e3bf6a 100%, transparent 101%), linear-gradient(135deg,#4dabf7,#1c7ed6); }
  .k-jail .nm, .k-festival .nm, .k-travel .nm { background:rgb(255 255 255 / .85); border-radius:.4cqw; padding:0 .4cqw; margin-top:auto; margin-bottom:.4cqw; }
  .k-festival { background:radial-gradient(circle at 50% 40%, #ffe066 0 18%, transparent 19%), repeating-conic-gradient(from 0deg at 50% 40%, #845ef7 0 15deg, #be4bdb 0 30deg); }
  .k-travel { background:repeating-linear-gradient(0deg, #fff 0 .6cqw, transparent .6cqw 1.3cqw) center / 6% 84% no-repeat, #868e96; } /* đường băng */
  .g1{background:#8d6e63}.g2{background:#4fc3f7}.g3{background:#f06292}.g4{background:#ffb74d}
  .g5{background:#e53935}.g6{background:#fdd835}.g7{background:#43a047}.g8{background:#1e3a8a}
  /* Nhà và quân cờ "đứng" trên ô: lớp phẳng phủ lên bàn, mỗi .stand đặt đúng tâm ô (--x, --y tính trong main.js, đơn vị cqw). */
  .standing { position:absolute; inset:0; pointer-events:none; }
  .stand { position:absolute; left:calc(50% + var(--x) * 1cqw); top:calc(var(--bt) + var(--y) * 1cqw); width:0; height:0; transform:none; place-self:auto; }
  .stand .up { position:absolute; left:0; bottom:0; transform:translateX(-50%); display:flex; flex-direction:column; align-items:center; white-space:nowrap; line-height:1; }
  /* Nhà isometric: tâm ô trong SVG nằm ở 122/154 chiều cao (xem building() trong main.js), đặt đúng vào tâm ô. */
  .bld { position:absolute; left:0; top:0; width:clamp(44px,11cqw,110px); transform:translate(-50%,-79.2%); filter:drop-shadow(.2cqw .3cqw .2cqw rgb(0 0 0 / .3)); }
  .bld svg { display:block; width:100%; height:auto; overflow:visible; }
  .flag { font-size:clamp(8px,2cqw,18px); }
  /* Pháo hoa ở ô Lễ hội: 3 quả bắn lên rồi nở (chấm vẽ bằng box-shadow, nở bằng scale), lặp lệch nhịp nhau. */
  .fw { position:absolute; left:0; top:0; width:0; height:0; pointer-events:none; }
  .fw i { position:absolute; left:0; top:0; width:.6cqw; height:.6cqw; margin:-.3cqw; border-radius:50%; background:#fff; --c:#ffd43b;
          box-shadow:2.6cqw 0 0 .2cqw var(--c), 1.8cqw 1.8cqw 0 .2cqw var(--c), 0 2.6cqw 0 .2cqw var(--c), -1.8cqw 1.8cqw 0 .2cqw var(--c),
                     -2.6cqw 0 0 .2cqw var(--c), -1.8cqw -1.8cqw 0 .2cqw var(--c), 0 -2.6cqw 0 .2cqw var(--c), 1.8cqw -1.8cqw 0 .2cqw var(--c);
          animation:fw 2.4s ease-out infinite; animation-delay:var(--ph24); opacity:0; }
  .fw i:nth-child(2) { left:-3cqw; --c:#ff6b9d; animation-delay:calc(var(--ph24) + .8s); }
  .fw i:nth-child(3) { left:3cqw; --c:#4dabf7; animation-delay:calc(var(--ph24) + 1.6s); }
  @keyframes fw { 0% { transform:translateY(0) scale(.12); opacity:1; } 35% { transform:translateY(-10cqw) scale(.12); opacity:1; }
                  45% { transform:translateY(-10cqw) scale(.7); opacity:1; } 100% { transform:translateY(-8cqw) scale(1.3); opacity:0; } }
  /* Độc quyền nhóm màu: ô nhấp nháy viền vàng, vương miện đứng trên ô. */
  .sq.mono::after { animation:mono 1.2s ease-in-out infinite alternate; animation-delay:var(--ph24); }
  @keyframes mono { to { box-shadow:inset 0 0 0 .35cqw var(--own, #ffd43b), inset 0 0 1.4cqw .5cqw #ffd43b; } }
  .crown { font-size:clamp(9px,2.2cqw,20px); line-height:1; filter:drop-shadow(0 .2cqw .2cqw rgb(0 0 0 / .4)); }
  .art.small { font-size:clamp(11px,2.8cqw,26px); margin-bottom:.4cqw; }
  .art { font-size:clamp(16px,4.6cqw,44px); line-height:1; filter:drop-shadow(0 .4cqw .2cqw rgb(0 0 0 / .3)); margin-bottom:1cqw; }
  /* Ô tăng giá: 2 lá cờ cam treo trên xà ngang, cắm cột */
  .banners { position:relative; display:flex; gap:.35cqw; margin:0 0 .3cqw 1.2cqw; padding:.35cqw .35cqw 0 .55cqw; border-top:.3cqw solid #5c3d1e; }
  .banners::before { content:''; position:absolute; left:0; top:-.3cqw; height:5cqw; border-left:.3cqw solid #5c3d1e; }
  .banners i { display:block; width:1.3cqw; height:3.2cqw; background:linear-gradient(#ffa94d,#f76707); box-shadow:inset 0 .4cqw 0 #ffd8a8;
               clip-path:polygon(0 0,100% 0,100% 100%,50% 78%,0 100%); }
  /* Quân chibi: to hơn hẳn chấm tròn cũ để thấy rõ trên điện thoại; nhiều người cùng ô thì đứng chồng sát nhau. */
  .toks { display:flex; align-items:flex-end; }
  .pawn { display:block; width:auto; height:auto; background:none; border:0; border-radius:0; box-shadow:none; filter:drop-shadow(0 .2cqw .2cqw rgb(0 0 0 / .35)); }
  .pawn + .pawn { margin-left:-2cqw; }
  .pawn svg { display:block; height:clamp(30px,6.5cqw,62px); width:auto; overflow:visible; }
  .pawn.now { animation:hop 1s ease-in-out infinite; animation-delay:var(--ph10); }
  .pawn.walking { animation:hop .25s ease-in-out infinite; }
  @keyframes hop { 50% { transform:translateY(-30%); } }
  /* Thẻ người chơi ở 4 góc; người thứ 5, 6 xếp tầng thứ hai ở góc phải trên / trái dưới */
  .pcard { position:absolute; display:flex; align-items:center; gap:1cqw; max-width:31cqw; padding:.8cqw 1.4cqw .8cqw .8cqw; background:var(--surface); color:var(--text);
           border-radius:1.6cqw; box-shadow:var(--shadow); border-bottom:.6cqw solid var(--c); font-size:clamp(10px,2cqw,16px); line-height:1.15; }
  .pcard.c0 { left:1.5cqw; top:1.5cqw; } .pcard.c1 { right:1.5cqw; top:1.5cqw; }
  .pcard.c2 { right:1.5cqw; bottom:1.5cqw; } .pcard.c3 { left:1.5cqw; bottom:1.5cqw; }
  .pcard.c4 { right:1.5cqw; top:11cqw; } .pcard.c5 { left:1.5cqw; bottom:11cqw; }
  .pcard.turn { outline:.5cqw solid var(--c); }
  .pcard.out { opacity:.45; filter:grayscale(1); }
  .pcard .ava { flex:none; display:grid; place-items:center; width:clamp(22px,5.5cqw,48px); aspect-ratio:1; border-radius:22%; background:var(--c); color:#fff; font-weight:800; font-size:1.3em; }
  .pcard .pinfo { display:flex; flex-direction:column; min-width:0; }
  .pcard .pinfo b { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  /* Xúc xắc + thông báo ở giữa sân cỏ */
  .center { position:absolute; left:50%; top:47%; transform:translate(-50%,-50%); width:34cqw; display:flex; flex-direction:column; align-items:center; gap:1cqw; text-align:center; pointer-events:none; }
  .dice { display:flex; gap:2cqw; }
  .die { width:clamp(26px,6.5cqw,56px); aspect-ratio:1; padding:14%; display:grid; grid-template:repeat(3,1fr)/repeat(3,1fr); background:#e03131; border-radius:20%;
         box-shadow:inset -.5cqw -.5cqw 0 rgb(0 0 0 / .2), 0 .6cqw .8cqw rgb(0 0 0 / .3); }
  .die i { display:block; }
  .die .pip { background:#fff; border-radius:50%; margin:10%; }
  .die.rolling { animation:tumble .8s ease-out; }
  .dice .die.rolling:nth-child(2) { animation-duration:.7s; }
  @keyframes tumble { 0% { transform:translateY(-120%) rotate(0); } 45% { transform:translateY(0) rotate(300deg); } 70% { transform:translateY(-25%) rotate(420deg); } 100% { transform:none; } }
  .who-rolled { font-size:clamp(10px,1.7cqw,14px); font-weight:700; color:#fff4d6; text-shadow:0 1px 2px rgb(60 8 4 / .9); }
  .whose { font-size:clamp(11px,2.2cqw,18px); color:#fff4d6; text-shadow:0 1px 2px rgb(60 8 4 / .9), 0 0 6px rgb(60 8 4 / .6); }
  .bubble { background:#fff; color:#2a2118; border-radius:2cqw; padding:.6cqw 1.4cqw; font-size:clamp(10px,1.7cqw,14px); box-shadow:var(--shadow); }
  /* Nhật ký: nút ở giữa cạnh trên sân khấu, bấm xổ danh sách (cùng kiểu Loạn Đả) */
  .logbox { position:absolute; top:1.5cqw; left:50%; transform:translateX(-50%); z-index:3; width:min(36cqw, 300px); display:flex; flex-direction:column; align-items:center;
            font-size:clamp(11px,1.6cqw,13px); line-height:1.35; }
  .log-btn { font:inherit; font-weight:700; color:#fff; background:rgb(28 22 16 / .62); border:1px solid rgb(255 255 255 / .14); border-radius:999px; padding:4px 12px; cursor:pointer; min-height:32px; }
  .logbox ul { margin:4px 0 0; padding:8px 10px 8px 24px; width:100%; max-height:min(40cqw, 260px); overflow:auto; color:#fff; background:rgb(28 22 16 / .78);
               -webkit-backdrop-filter:blur(3px); backdrop-filter:blur(3px); border-radius:12px; }
  .logbox li { margin:2px 0; }
  .actions { display:flex; gap:8px; flex-wrap:wrap; justify-content:center; }
  .actions .btn { flex:1; min-width:120px; }
  .detail h3 { margin:0; }
  .clock { text-align:center; font: 700 16px ui-monospace, Menlo, Consolas, monospace; }
  /* Màn hẹp (điện thoại): sân khấu cao hơn, hạ bàn xuống để nút Nhật ký không đè ô Lễ hội. */
  @media (max-width: 560px) { .stage { aspect-ratio:1.2; --bt:57%; } .center { top:53%; } }
  @media (prefers-reduced-motion: reduce) { .die.rolling, .pawn.now, .pawn.walking, .wheel.big, .sq.mono::after { animation:none; } .fw { display:none; } }
`;
document.head.append(el('style', {}, CSS));
document.body.insertAdjacentHTML('beforeend', DEFS); // màu chuyển dùng chung cho tranh nền các ô // transform:none / background:none ở trên: đè lên CSS cũ nếu index.html bản cũ còn trong cache

const ICON = { tax: '💸' };
// Hình đứng trên ô (Xuất phát có biển hiệu riêng).
const STAND_ART = { jail: '🌴', festival: '🎪', travel: '✈️', beach: '⛱️' };
// Nhà isometric 3D vẽ bằng SVG, nằm trên ô theo đúng góc nghiêng của bàn (xoay 45°, nghiêng ~55° ≈ isometric).
// Toạ độ ô: u, v ∈ [-1, 1] (tâm ô = 0,0), h = độ cao. Tường be (không trùng màu kem của ô), mái / thân Khách sạn tô màu chủ (--own).
// Chuỗi SVG chỉ ghép từ số và màu cố định, không chứa dữ liệu người chơi.
const iso = (u, v, h) => `${((u - v) * 25).toFixed(1)},${((u + v) * 14.5 - h).toFixed(1)}`;
const poly = (pts, fill, extra = '') => `<polygon points="${pts.map((p) => iso(...p)).join(' ')}" fill="${fill}" ${extra} stroke="#3f2f1f" stroke-width="1" stroke-linejoin="round"/>`;
// Mặt nhìn thấy của khối hộp: mặt trên, mặt v = v1 (trái, sáng), mặt u = u1 (phải, tối).
function box(u0, v0, u1, v1, h0, h1, left, right, top) {
  return poly([[u0, v1, h0], [u1, v1, h0], [u1, v1, h1], [u0, v1, h1]], left)
    + poly([[u1, v1, h0], [u1, v0, h0], [u1, v0, h1], [u1, v1, h1]], right)
    + (top ? poly([[u0, v0, h1], [u1, v0, h1], [u1, v1, h1], [u0, v1, h1]], top) : '');
}
// Nhà mái dốc 1 căn ở giữa ô: nửa cạnh r, cao `floors` tầng (mỗi tầng fh), mái cao thêm `roof`.
// Tầng 2 trở lên có dải ban công màu chủ; mỗi mặt nhìn thấy có cửa sổ theo từng tầng, tầng trệt mặt trái có cửa ra vào.
function house(r, floors, fh, roof) {
  const [u0, u1, v0, v1, w] = [-r, r, -r, r, floors * fh];
  const t = w + roof;
  const xs = r >= 0.5 ? [-r * 0.45, r * 0.45] : [0];
  let s = box(u0, v0, u1, v1, 0, w, '#f2d9a6', '#c4a36f');
  for (let f = 0; f < floors; f++) {
    const h0 = f * fh + fh * 0.3, h1 = f * fh + fh * 0.75, d = r * 0.16;
    if (f) s += poly([[u0, v1, f * fh], [u1, v1, f * fh], [u1, v1, f * fh + 2], [u0, v1, f * fh + 2]], 'var(--own)') // ban công
      + poly([[u1, v1, f * fh], [u1, v0, f * fh], [u1, v0, f * fh + 2], [u1, v1, f * fh + 2]], 'var(--own)', 'fill-opacity=".8"');
    xs.forEach((x, k) => {
      if (!f && k === xs.length - 1) return; // chỗ cửa ra vào
      s += poly([[x - d, v1, h0], [x + d, v1, h0], [x + d, v1, h1], [x - d, v1, h1]], '#8ec5e8');
    });
    xs.forEach((x) => { s += poly([[u1, -x + d, h0], [u1, -x - d, h0], [u1, -x - d, h1], [u1, -x + d, h1]], '#7fb3d9'); });
  }
  const dx = xs[xs.length - 1];
  s += poly([[dx - r * 0.2, v1, 0], [dx + r * 0.2, v1, 0], [dx + r * 0.2, v1, fh * 0.75], [dx - r * 0.2, v1, fh * 0.75]], 'var(--own)'); // cửa ra vào
  return s
    + poly([[u0, v0, w], [u1, v0, w], [u1, 0, t], [u0, 0, t]], 'var(--own)') + poly([[u0, v0, w], [u1, v0, w], [u1, 0, t], [u0, 0, t]], '#000', 'fill-opacity=".25"') // mái sau (tối)
    + poly([[u0, v1, w], [u1, v1, w], [u1, 0, t], [u0, 0, t]], 'var(--own)') // mái trước
    + poly([[u1, v1, w], [u1, v0, w], [u1, 0, t]], '#c4a36f'); // đầu hồi
}
function hotel() {
  const [a, b, H] = [-.66, .66, 90];
  let s = box(a, a, b, b, 0, H, 'var(--own)', 'var(--own)', '#fbf7f0') + poly([[b, b, 0], [b, a, 0], [b, a, H], [b, b, H]], '#000', 'fill-opacity=".22"');
  for (let f = 0; f < 5; f++) {
    const h = 12 + f * 15;
    for (const x of [-.42, 0, .42]) {
      s += poly([[x - .12, b, h], [x + .12, b, h], [x + .12, b, h + 8], [x - .12, b, h + 8]], '#fbf7f0'); // cửa sổ mặt trái
      s += poly([[b, -x + .12, h], [b, -x - .12, h], [b, -x - .12, h + 8], [b, -x + .12, h + 8]], '#d9e9f5'); // mặt phải
    }
  }
  return s + box(-.25, -.25, .25, .25, H, H + 10, '#fbf7f0', '#ddd0b8', 'var(--own)'); // tầng mái
}
// Mỗi cấp là 1 căn duy nhất, to và cao dần (ANam chốt): [nửa cạnh, số tầng, cao mỗi tầng, cao mái].
const TIERS = [null, [0.42, 1, 20, 14], [0.5, 2, 17, 16], [0.57, 3, 16, 17], [0.62, 4, 15, 18]];
// ---------- Bãi biển đã có chủ: khu nghỉ 3D, nâng cấp theo số bãi người chủ đang có (đúng mức tiền thuê bãi) ----------
const shift = (du, dv, svg) => `<g transform="translate(${((du - dv) * 25).toFixed(1)} ${((du + dv) * 14.5).toFixed(1)})">${svg}</g>`;
const sunbed = () => box(-0.12, -0.24, 0.12, 0.24, 0, 3, '#fff', '#d9d4c8', '#fff') + box(-0.12, 0.12, 0.12, 0.24, 3, 6, 'var(--own)', 'var(--own)', 'var(--own)');
function umbrella() {
  const R = 0.34, H = 26, top = [0, 0, H + 7];
  const rim = [[R, 0], [0, R], [-R, 0], [0, -R]].map(([u, v]) => [u, v, H]);
  return box(-0.025, -0.025, 0.025, 0.025, 0, H, '#7a5230', '#5a3a22')
    + poly([rim[3], rim[0], top], 'var(--own)') + poly([rim[3], rim[0], top], '#000', 'fill-opacity=".2"') // mặt sau
    + poly([rim[0], rim[1], top], 'var(--own)') + poly([rim[1], rim[2], top], 'var(--own)') + poly([rim[1], rim[2], top], '#fff', 'fill-opacity=".35"');
}
function kiosk() {
  const r = 0.22, H = 15, top = [0, 0, H + 10];
  return box(-r, -r, r, r, 0, H, '#e9c46a', '#c9a04a') + poly([[-r, r, H * 0.45], [r, r, H * 0.45], [r, r, H * 0.85], [-r, r, H * 0.85]], '#fff', 'fill-opacity=".7"')
    + poly([[r + 0.06, -r - 0.06, H], [r + 0.06, r + 0.06, H], top], 'var(--own)') + poly([[-r - 0.06, r + 0.06, H], [r + 0.06, r + 0.06, H], top], 'var(--own)')
    + poly([[-r - 0.06, r + 0.06, H], [r + 0.06, r + 0.06, H], top], '#fff', 'fill-opacity=".3"');
}
const bungalow = () => house(0.26, 1, 14, 12);
const pool = () => poly([[-0.2, -0.32, 1], [0.2, -0.32, 1], [0.2, 0.32, 1], [-0.2, 0.32, 1]], '#e9f6fb') + poly([[-0.15, -0.26, 1.2], [0.15, -0.26, 1.2], [0.15, 0.26, 1.2], [-0.15, 0.26, 1.2]], '#4dabf7', 'stroke-opacity="0"');
const palmTree = () => `<path d="M0 0 Q-3 -18 2 -38" stroke="#7a5230" stroke-width="3" fill="none"/><path d="M2 -38 q-14 -2 -20 7 q11 -9 20 -7 q-7 -12 -18 -14 q14 2 18 14 q5 -14 16 -16 q-11 7 -16 16 q14 -4 20 5 q-11 -7 -20 -5Z" fill="#2f9e44" stroke="#1f6e30" stroke-width=".6"/>`;
// Vị trí từng món theo số bãi (u, v trên ô), vẽ từ xa tới gần (u + v tăng dần).
const RESORT = [null,
  [[0, -0.15, umbrella], [0.32, 0.28, sunbed]],
  [[-0.38, -0.38, kiosk], [0.25, 0, umbrella], [0.45, 0.4, sunbed]],
  [[-0.42, -0.42, bungalow], [0.38, -0.45, kiosk], [0, 0.25, umbrella], [0.42, 0.46, sunbed]],
  [[-0.48, -0.48, bungalow], [0.42, -0.5, bungalow], [0.18, 0.22, pool], [-0.4, 0.38, umbrella], [0.58, 0.05, palmTree]],
];
function resort(n) {
  const body = RESORT[n].slice().sort((a, b) => a[0] + a[1] - b[0] - b[1]).map(([u, v, f]) => shift(u, v, f())).join('');
  const e = el('span', { class: 'bld resort' });
  e.innerHTML = `<svg viewBox="-52 -122 104 154">${body}</svg>`; // cùng khung với building(): tâm ô ở (0,0)
  return e;
}
// Biển Xuất phát 3D kiểu chibi: thấp, bo tròn, viền đậm; dựng ở mép trước ô (gần người xem), mặt biển song song cạnh
// Xuất phát → Hà Giang (trục u); mũi tên chỉ hướng quân đi = chiều -u. Vẽ trong hệ toạ độ của mặt biển bằng ma trận
// (1 đơn vị x = 1/50 ô theo trục u, y = chiều cao hướng xuống), nên bo góc / chữ / cột đều nằm đúng mặt phẳng nghiêng.
function startSign() {
  const [X, Y] = iso(0.95, 0.82, 0).split(','); // lệch về phía mép phải ô để nhãn tên ô Hà Giang bên cạnh không che
  const plane = (svg, dx = 0, dy = 0) => `<g transform="translate(${dx} ${dy})"><g transform="matrix(.5 .29 0 1 ${X} ${Y})">${svg}</g></g>`;
  const INK = 'stroke="#2b2118" stroke-width="2.2" stroke-linejoin="round"';
  const posts = [-28, 24].map((x) => `<rect x="${x}" y="-12" width="5" height="13" rx="2" fill="#a0622d" ${INK}/>`).join('');
  const board = `<rect x="-44" y="-30" width="88" height="19" rx="7" fill="url(#tp-sign)" ${INK}/>`
    + `<rect x="-41" y="-28" width="82" height="5" rx="2.5" fill="#fff" fill-opacity=".35"/>`
    + `<text x="3" y="-16" text-anchor="middle" font-size="11" font-weight="900" fill="#fff" stroke="#1f6e30" stroke-width="2.4" paint-order="stroke" font-family="system-ui, sans-serif">⬅ XUẤT PHÁT</text>`;
  const body = `<defs><linearGradient id="tp-sign" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#69db7c"/><stop offset="1" stop-color="#2f9e44"/></linearGradient></defs>`
    + plane(`<rect x="-44" y="-30" width="88" height="19" rx="7" fill="#1f6e30" ${INK}/>`, 2.2, -1.3) // độ dày (mặt sau)
    + plane(posts + board);
  const e = el('span', { class: 'bld' });
  e.innerHTML = `<svg viewBox="-52 -122 104 154">${body}</svg>`;
  return e;
}
function building(level) {
  const body = level === 5 ? hotel() : house(...TIERS[level]);
  const e = el('span', { class: `bld lv${level}` });
  e.innerHTML = `<svg viewBox="-52 -122 104 154">${body}</svg>`; // tâm ô ở (0,0); phần dưới 32 đơn vị để mép ô không bị cắt
  return e;
}
// Quân cờ chibi: đầu to thân nhỏ, áo màu người chơi (--c), mỗi ghế một kiểu tóc / mũ để không cần nhìn màu cũng nhận ra.
// Chuỗi SVG cố định, không chứa dữ liệu người chơi.
const INK = 'stroke="#3f2f1f" stroke-width="1.3"';
const CHIBI_BODY = '<ellipse cx="0" cy="96" rx="22" ry="5" fill="#000" fill-opacity=".18"/>'
  + '<rect x="-9" y="74" width="7" height="20" rx="3" fill="#3b3b4f"/><rect x="2" y="74" width="7" height="20" rx="3" fill="#3b3b4f"/>'
  + `<path d="M-18 78Q-18 52 0 52Q18 52 18 78Z" fill="var(--c)" ${INK}/>`
  + `<circle cx="-19" cy="68" r="5" fill="#ffd8b5" ${INK}/><circle cx="19" cy="68" r="5" fill="#ffd8b5" ${INK}/>`
  + `<circle cx="0" cy="28" r="27" fill="#ffd8b5" ${INK}/>`
  + '<ellipse cx="-9" cy="32" rx="3" ry="4" fill="#2b2118"/><ellipse cx="9" cy="32" rx="3" ry="4" fill="#2b2118"/>'
  + '<circle cx="-8" cy="30.5" r="1.1" fill="#fff"/><circle cx="10" cy="30.5" r="1.1" fill="#fff"/>'
  + '<ellipse cx="-15" cy="40" rx="4" ry="2.4" fill="#ff8fa3" fill-opacity=".7"/><ellipse cx="15" cy="40" rx="4" ry="2.4" fill="#ff8fa3" fill-opacity=".7"/>'
  + '<path d="M-4 42Q0 46 4 42" fill="none" stroke="#3f2f1f" stroke-width="1.5" stroke-linecap="round"/>';
const CHIBI_HAIR = [
  `<path d="M-27 26Q-26-2 0-2Q26-2 27 26Q18 12 6 14Q-4 6-14 16Q-22 14-27 26Z" fill="#4a2c1a" ${INK}/>`, // tóc ngắn
  `<path d="M-28 22Q-26-4 0-4Q26-4 28 22Z" fill="var(--c)" ${INK}/><path d="M-6 18H34Q34 24-6 24Z" fill="var(--c)" ${INK}/>`, // mũ lưỡi trai
  `<path d="M-27 30Q-30-4 0-3Q30-4 27 30Q24 14 20 12Q0 18-20 12Q-24 14-27 30Z" fill="#e8b84a" ${INK}/><circle cx="-26" cy="8" r="7" fill="#e8b84a" ${INK}/><circle cx="26" cy="8" r="7" fill="#e8b84a" ${INK}/>`, // búi hai bên
  `<path d="M-27 24Q-24-2 0-2Q24-2 27 24Q14 8 0 10Q-14 8-27 24Z" fill="#222" ${INK}/><path d="M-36 8Q0-2 36 8L0-14Z" fill="#f4e2b0" ${INK}/>`, // nón lá
  `<path d="M-28 46Q-34-4 0-3Q34-4 28 46Q26 20 18 12Q0 4-18 12Q-26 20-28 46Z" fill="#b5462e" ${INK}/><circle cx="14" cy="-2" r="5" fill="#ffd43b" stroke="#3f2f1f"/>`, // tóc dài, kẹp
  `<path d="M-27 26Q-26-2 0-2Q26-2 27 26Q16 6-2 8Q-20 6-27 26Z" fill="#6b6b6b" ${INK}/><rect x="-18" y="26" width="14" height="10" rx="4" fill="none" stroke="#3f2f1f" stroke-width="1.6"/><rect x="4" y="26" width="14" height="10" rx="4" fill="none" stroke="#3f2f1f" stroke-width="1.6"/><path d="M-4 30H4" stroke="#3f2f1f" stroke-width="1.6"/>`, // kính cận
];
function chibi(seat, color, cls) {
  const e = el('span', { class: 'pawn' + (cls ? ' ' + cls : ''), style: `--c:${color}` });
  e.innerHTML = `<svg viewBox="-38 -16 76 118">${CHIBI_BODY}${CHIBI_HAIR[seat % CHIBI_HAIR.length]}</svg>`;
  return e;
}
function scene(i) {
  const e = el('span', { class: 'scene', 'aria-hidden': 'true' });
  e.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">${SCENES[i]}</svg>`;
  return e;
}
const fmt = (n) => (n >= 1e6 ? `${+(n / 1e6).toFixed(2)}M$` : `${+(n / 1000).toFixed(1)}K$`);
const money = (n) => `${n.toLocaleString('vi-VN')}$`;
const shortName = (b) => b.name.replace('Biển ', '').replace('TP. Hồ Chí Minh', 'TP.HCM');
const LEVEL_NAME = ['', '1 nhà', '2 nhà', '3 nhà', '4 nhà', 'Khách sạn'];
const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

// Dòng thời gian hiệu ứng do engine ghi (v.anim, giờ của máy chủ bàn): t = số ms kể từ anim.at.
const animEnd = (v) => (v.anim ? v.anim.until - v.anim.at : 0);
function animAt(v, t) {
  let start = 0;
  for (const g of v.anim?.segs || []) {
    const d = segMs(g);
    if (t < start + d) return { g, start };
    start += d;
  }
  return null;
}
// Ô đang hiện của quân p lúc t: đi dần từng ô theo các đoạn walk / jump của chính nó; hết hiệu ứng thì là p.pos thật.
function shownPos(v, p, t) {
  if (!v.anim || t >= animEnd(v)) return p.pos;
  let start = 0, pos = null;
  for (const g of v.anim.segs) {
    const d = segMs(g);
    if (g.id === p.id) {
      if (pos === null) pos = g.from;
      if (t < start) return pos;
      if (g.t === 'walk' && t < start + d) return (g.from + g.dir * Math.min(g.steps, Math.floor((t - start) / ANIM.step) + 1) + BOARD.length) % BOARD.length;
      pos = g.to;
    }
    start += d;
  }
  return pos ?? p.pos;
}

// Vị trí ô trên lưới 9×9: 0 ở góc dưới phải; bàn xoay 45° nên ô 0 nằm dưới cùng, Đảo hoang bên trái, Sân bay bên phải.
// Toạ độ tâm ô (r, c) trên sân khấu, đơn vị cqw, tính từ tâm bàn — khớp phép biến đổi của .board3d trong index.html
// (rộng 66cqw, padding .4, gap .3, rotateZ(45°) rồi rotateX(55°)). Lớp nhà / quân cờ vẽ phẳng tại đây, không dựa vào
// trình duyệt tự xếp chiều sâu 3D (mỗi máy xếp một kiểu, có máy giấu nhà ra sau mặt bàn).
const CELL = (66 - 0.8 - 8 * 0.3) / 9;
const off = (k) => 0.4 + k * (CELL + 0.3) + CELL / 2 - 33;
// Cảnh quanh bàn và khối chân bàn là tranh cố định (ruộng bậc thang ~90KB): dựng 1 lần mỗi nền rồi dùng lại node, không parse lại mỗi lần vẽ.
const backdrops = {};
function backdrop(theme) {
  if (!backdrops[theme]) {
    const sea = el('div', { class: 'sea' }), slab = el('div', { class: 'slab' });
    sea.innerHTML = THEMES[theme].scene; slab.innerHTML = slabSvg(THEMES[theme].ground);
    backdrops[theme] = [sea, slab];
  }
  return backdrops[theme];
}

function screenOf(r, c) {
  const x = off(c), y = off(r);
  return [(x - y) * Math.SQRT1_2, (x + y) * Math.SQRT1_2 * Math.cos((55 * Math.PI) / 180)];
}

function cellOf(i) {
  if (i <= 8) return [8, 8 - i];
  if (i <= 16) return [16 - i, 0];
  if (i <= 24) return [0, i - 16];
  return [i - 24, 8];
}

const die = (n, rolling, delay) => el('div', { class: 'die' + (rolling ? ' rolling' : ''), style: rolling ? `animation-delay:${delay}ms` : null, 'aria-label': `Xúc xắc ${n}` },
  [...Array(9).keys()].map((k) => el('i', { class: PIPS[n].includes(k) ? 'pip' : '' })));

let selected = null, logOpen = false;
let hostNow = () => Date.now();
let seenNotice = null, animTimer = null, seenMono = null;
setInterval(() => {
  const e = document.getElementById('clock');
  if (e) {
    const left = Math.max(0, Number(e.dataset.end) - hostNow());
    e.textContent = `⏱ ${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`;
  }
  // Đang lăn: đổi mặt ngẫu nhiên cho có cảm giác xúc xắc quay.
  document.querySelectorAll('.die.rolling').forEach((d) => d.replaceChildren(...die(1 + Math.floor(Math.random() * 6)).children));
}, 90);

function renderTable(v, api) {
  const { me, nameOf, send, pending, rerender } = api;
  hostNow = api.hostNow;
  const who = (id) => (id === me ? 'Bạn' : nameOf(id));
  const color = (id) => `var(--p${v.players.findIndex((p) => p.id === id)})`;
  const myTurn = v.turn === me;
  const meP = v.players.find((p) => p.id === me);
  const can = myTurn && !pending;

  // Hiệu ứng (lăn xúc xắc → quân đi từng ô → quay Cơ hội…) chạy theo v.anim; vẽ lại mỗi bước tới khi xong.
  const t = v.anim ? hostNow() - v.anim.at : 0;
  const busy = t < animEnd(v);
  const seg = busy ? animAt(v, t) : null;
  clearTimeout(animTimer);
  // Vẽ lại đúng mốc bước kế tiếp của đoạn đang chạy (không cộng dồn độ trễ, nên không nhảy cóc ô).
  if (busy) animTimer = setTimeout(rerender, Math.min(seg.start + (Math.floor((t - seg.start) / ANIM.step) + 1) * ANIM.step, animEnd(v)) - t + 5);
  const rolling = seg?.g.t === 'roll', spinning = seg?.g.t === 'spin';
  const walking = seg?.g.t === 'walk' ? seg.g.id : null;
  // Thông báo: chỉ người vừa đi thấy, hiện khi quân đã tới nơi.
  const nt = v.notice;
  if (seenNotice !== null && nt && nt.n !== seenNotice && nt.to === me) setTimeout(() => toast(nt.text), Math.max(0, animEnd(v) - t));
  seenNotice = nt?.n ?? 0;

  // Trọn nhóm màu (tiến gần thắng Độc quyền: 4 nhóm): ô sáng vàng + vương miện; nhóm mới thành thì báo cả bàn.
  const mono = {};
  const monoNow = [];
  for (let g = 1; g <= 8; g++) {
    const cells = BOARD.map((b, k) => (b.g === g ? k : -1)).filter((k) => k >= 0);
    const owner = v.own[cells[0]]?.owner;
    if (owner && cells.every((k) => v.own[k]?.owner === owner)) { cells.forEach((k) => { mono[k] = owner; }); monoNow.push(`${g}:${owner}`); }
  }
  if (seenMono) monoNow.filter((x) => !seenMono.includes(x)).forEach((x) => {
    const [g, owner] = x.split(/:(.*)/);
    const names = BOARD.filter((b) => b.g === Number(g)).map((b) => b.name).join(', ');
    setTimeout(() => toast(`👑 ${who(owner)} sở hữu trọn nhóm ${names}!`), Math.max(0, animEnd(v) - t));
  });
  seenMono = monoNow;

  // ----- Bàn cờ nghiêng: lớp ô phẳng (bấm được) + lớp nhà/quân/cờ đứng (chỉ để nhìn) -----
  const tiles = [], standing = [];
  BOARD.forEach((b, i) => {
    const [r, c] = cellOf(i);
    const at = `grid-row:${r + 1};grid-column:${c + 1}`;
    const o = v.own[i];
    const corner = i % 8 === 0;
    const side = 1 + Math.floor(i / 8); // 1..4; cạnh 2 và 4 xoay chữ dọc theo cạnh bàn
    const hot = v.hot?.includes(i);
    tiles.push([r + c, el('button', {
      class: `sq ${corner ? `corner k-${b.t}` : `s${side}`}${o?.level || (o && b.t === 'beach') ? ' built' : ''}${b.t === 'beach' ? ' beach' : ''}${SCENES[i] ? ' scened' : ''}${mono[i] ? ' mono' : ''}${o?.mort ? ' mort' : ''}${hot ? ' hot' : ''}${selected === i ? ' sel' : ''}`,
      style: at + (o ? `;--own:${color(o.owner)}` : ''), 'aria-label': b.name + (hot ? `, tiền thuê ×${HOT_X}` : '') + (o ? `, chủ ${who(o.owner)}` : ''),
      onclick: () => { selected = selected === i ? null : i; rerender(); },
    },
    SCENES[i] ? scene(i) : null,
    b.t === 'land' ? el('span', { class: `bar g${b.g}` }) : null,
    el('span', { class: 'in' },
      SCENES[i] ? null : b.t === 'event' ? el('span', { class: 'wheel' }) : ICON[b.t] ? el('span', { class: 'ic' }, ICON[b.t]) : null,
      b.t === 'start' ? null : el('span', { class: 'nm' }, shortName(b)),
      o && !o.mort ? el('span', { class: 'rent' }, fmt(rentOf(v, i))) : null))]);
    const toks = v.players.filter((p) => !p.out && shownPos(v, p, t) === i);
    const beachN = b.t === 'beach' && o ? BEACHES.filter((k) => v.own[k]?.owner === o.owner).length : 0;
    const bld = o?.level ? building(o.level) : beachN ? resort(beachN) : b.t === 'start' ? startSign() : null;
    const art = beachN ? null : STAND_ART[b.t]; // bãi đã có chủ: khu nghỉ thay cho chiếc dù
    if (bld || toks.length || v.festival === i || hot || art || mono[i] || b.t === 'start') {
      const [sx, sy] = screenOf(r, c);
      standing.push([r + c, el('div', { class: 'stand', style: `--x:${sx.toFixed(2)};--y:${sy.toFixed(2)}` + (o ? `;--own:${color(o.owner)}` : ''), 'aria-hidden': 'true' }, b.t === 'start' ? null : bld,
        v.festival === i ? el('span', { class: 'fw' }, el('i'), el('i'), el('i')) : null, el('div', { class: 'up' },
        art ? el('span', { class: 'art' + (b.t === 'beach' ? ' small' : '') }, art) : null,
        hot ? el('span', { class: 'banners' }, el('i'), el('i')) : null,
        v.festival === i ? el('span', { class: 'flag' }, `🎉×${v.festLv || 2}`) : null,
        mono[i] ? el('span', { class: 'crown' }, '👑') : null,
        toks.length ? el('span', { class: 'toks' }, toks.map((p) => chibi(v.players.indexOf(p), color(p.id), p.id === walking ? 'walking' : p.id === v.turn && !busy ? 'now' : ''))) : null),
        b.t === 'start' ? bld : null)]); // biển Xuất phát đứng trước quân cờ
    }
  });
  const field = el('div', { class: 'field' });
  const theme = THEMES[v.theme] ? v.theme : 'bien'; // ván lưu từ trước khi có bộ nền: dùng Biển đảo
  const [sea, slab] = backdrop(theme);
  field.innerHTML = DRUM; // mặt trống đồng Đông Sơn (chuỗi cố định)
  const board = el('div', { class: 'board3d' }, field, tiles.sort((a, b) => a[0] - b[0]).map(([, e]) => e)); // nền giữa vẽ trước để thành ô hiện lên trên
  // Vẽ từ xa tới gần (r + c tăng dần) để nhà phía trước che nhà phía sau.
  const standLayer = el('div', { class: 'standing' }, standing.sort((a, b) => a[0] - b[0]).map(([, e]) => e));
  // Ô đã xây / bãi biển có chủ: công trình (của ô này hoặc ô bên cạnh) che chữ in trên ô → vẽ nhãn tên + tiền thuê nổi trên lớp nhà, ở phần dưới ô.
  const labels = el('div', { class: 'labels' }, Object.entries(v.own).filter(([pos, o]) => o.level || BOARD[pos].t === 'beach').map(([pos, o]) => {
    pos = Number(pos);
    const [sx, sy] = screenOf(...cellOf(pos));
    return el('span', { class: 'tlabel', style: `--x:${sx.toFixed(2)};--y:${(sy + CELL * 0.22).toFixed(2)};--own:${color(o.owner)}`, 'aria-hidden': 'true' },
      el('b', {}, shortName(BOARD[pos])), o.mort ? null : el('span', {}, fmt(rentOf(v, pos))));
  }));

  // ----- Thẻ người chơi ở 4 góc -----
  const cards = v.players.map((p, k) => el('div', { class: `pcard c${k}${p.id === v.turn ? ' turn' : ''}${p.out ? ' out' : ''}`, style: `--c:${color(p.id)}` },
    el('span', { class: 'ava' }, (nameOf(p.id) || '?').trim().charAt(0).toUpperCase()),
    el('span', { class: 'pinfo' }, el('b', {}, who(p.id), p.jail ? ' 🏝️' : '', p.fly ? ' ✈️' : '', p.jailCard ? ' 🛟' : ''), el('span', {}, money(p.cash)))));

  // ----- Nhật ký: nút giữa cạnh trên, bấm xổ xuống (giống Loạn Đả) -----
  const lines = v.log.map((t) => v.players.reduce((x, p) => x.split(p.id).join(who(p.id)), t));
  const logBox = el('div', { class: 'logbox' + (logOpen ? ' open' : '') },
    el('button', { class: 'log-btn', 'aria-expanded': String(logOpen), onclick: () => { logOpen = !logOpen; rerender(); } }, `📜 Nhật ký ${logOpen ? '▴' : '▾'}`),
    logOpen ? el('ul', {}, lines.length ? lines.map((t) => el('li', {}, t)) : el('li', { class: 'muted' }, 'Chưa có gì.')) : null);

  const center = el('div', { class: 'center' },
    spinning
      ? el('div', { class: 'spinner', 'aria-label': 'Đang quay Cơ hội' }, el('span', { class: 'wheel big', style: `animation-delay:${seg.start - t}ms` }), el('span', { class: 'pointer' }))
      : el('div', { class: 'dice' }, v.dice ? v.dice.map((d) => die(d, rolling, rolling ? seg.start - t : 0)) : [die(6), die(6)]),
    v.dice && !rolling && !spinning ? el('span', { class: 'who-rolled' }, `${who(v.diceBy)} gieo ${v.dice[0]}-${v.dice[1]}`) : null,
    el('b', { class: 'whose' }, myTurn ? 'Lượt của bạn' : `Lượt của ${nameOf(v.turn)}`),
    v.lastEvent && !rolling && !spinning ? el('div', { class: 'bubble' }, `🎡 ${who(v.lastEvent.by)}: ${v.lastEvent.text}`) : null);
  // Bàn được vẽ lại liên tục (mỗi bước quân đi), phần tử mới thì hiệu ứng lặp chạy lại từ đầu → pháo hoa / viền độc quyền /
  // quân nhún bị "reset". Delay âm theo đồng hồ chung: phần tử vẽ lại tiếp đúng nhịp cũ. --ph24: chu kỳ 2,4s, --ph10: 1s.
  const nowMs = Date.now();
  const stage = el('div', { class: `stage th-${theme}`, style: `--ph24:-${nowMs % 2400}ms;--ph10:-${nowMs % 1000}ms` }, sea, slab, board, standLayer, labels, cards, logBox, center);

  // ----- Hành động -----
  const actions = el('div', { class: 'actions' });
  // ask: câu hỏi xác nhận trước khi gửi (bán ô không lấy lại được).
  const btn = (label, action, primary = false, ask = null) => el('button', { class: 'btn' + (primary ? ' btn-primary' : ''), disabled: !can, onclick: () => (!ask || confirm(ask)) && send(action) }, label);
  const sellBtn = (pos, label) => {
    const lv = v.own[pos].level;
    const what = lv ? `đất + ${LEVEL_NAME[lv]}` : 'đất';
    return btn(`${label} (+${fmt(sellValue(v, pos))})`, { type: 'sell', pos }, false,
      `Bán cả ô ${BOARD[pos].name} (${what}) cho ngân hàng, nhận ${fmt(sellValue(v, pos))}? Ô sẽ thành đất trống, người khác mua được.`);
  };
  let status = myTurn ? '' : `Đang chờ ${nameOf(v.turn)}…`;
  if (myTurn && busy) status = 'Đang đi…'; // chờ quân tới nơi rồi mới hiện nút
  else if (myTurn) {
    if (v.phase === 'roll') {
      status = meP.jail ? `Bạn đang ở Đảo hoang (lượt ${meP.jail}/3). Gieo ra đôi để rời đảo.` : v.doubles ? '🎲 Đổ đôi! Gieo tiếp.' : 'Gieo xúc xắc!';
      actions.append(btn('Gieo 🎲', { type: 'roll' }, true));
      if (meP.jail) actions.append(btn(`Thuê thuyền ${fmt(JAIL_FINE)}`, { type: 'pay-jail' }), meP.jailCard ? btn('Dùng thẻ cứu hộ', { type: 'use-card' }) : '');
    } else if (v.phase === 'festival') {
      status = `🎉 Chọn 1 ô đất của bạn để tổ chức Lễ hội (tiền thuê ×2; chọn lại đúng ô đang Lễ hội thì tăng thêm, tối đa ×${FEST_MAX}). Chạm ô rồi bấm chọn.`;
      const ok = selected !== null && v.own[selected]?.owner === me && !v.own[selected].mort;
      actions.append(el('button', { class: 'btn btn-primary', disabled: !can || !ok, onclick: () => send({ type: 'festival', pos: selected }) }, ok ? `Tổ chức ở ${BOARD[selected].name} (×${selected === v.festival ? Math.min(FEST_MAX, (v.festLv || 2) + 1) : 2})` : 'Chạm 1 ô đất của bạn'),
        btn('Bỏ qua', { type: 'festival', pos: null }));
    } else if (v.phase === 'fly') {
      status = '✈️ Chạm 1 ô bất kỳ trên bàn cờ rồi bấm Bay.';
      const ok = selected !== null && selected !== meP.pos;
      actions.append(el('button', { class: 'btn btn-primary', disabled: !can || !ok, onclick: () => send({ type: 'fly', pos: selected }) }, ok ? `✈️ Bay tới ${BOARD[selected].name}` : 'Chạm 1 ô để chọn'));
    } else if (v.phase === 'upgrade') {
      status = '⬆️ Thẻ nâng cấp: chạm 1 ô đất của bạn rồi bấm Nâng cấp.';
      const o = selected !== null ? v.own[selected] : null;
      const ok = o?.owner === me && BOARD[selected].t === 'land' && !o.mort && o.level < (meP.laps ? 5 : 3);
      actions.append(el('button', { class: 'btn btn-primary', disabled: !can || !ok, onclick: () => send({ type: 'upgrade', pos: selected }) }, ok ? `⬆️ Nâng ${BOARD[selected].name} lên ${LEVEL_NAME[o.level + 1]}` : 'Chạm 1 ô đất của bạn'));
    } else if (v.phase === 'debt') {
      status = `⚠️ Bạn đang nợ ${fmt(v.debt.amount)} (đang có ${fmt(meP.cash)}). Bán nhà hoặc thế chấp để trả, hết cách mới phá sản.`;
      // Danh sách ô của mình ngay tại chỗ: bàn cờ trên điện thoại quá nhỏ để dò từng ô.
      Object.entries(v.own).filter(([, o]) => o.owner === me).forEach(([pos, o]) => {
        pos = Number(pos);
        const name = shortName(BOARD[pos]);
        if (!o.mort && !o.level) actions.append(btn(`Thế chấp ${name} (+${fmt(BOARD[pos].price / 2)})`, { type: 'mortgage', pos }));
        actions.append(sellBtn(pos, `Bán ${name}`));
      });
      actions.append(el('button', { class: 'btn', disabled: !can, onclick: () => confirm('Phá sản? Bạn sẽ bị loại khỏi ván.') && send({ type: 'bankrupt' }) }, '💀 Phá sản'));
    } else if (v.phase === 'act') {
      const here = BOARD[meP.pos];
      status = `Bạn đang ở ${here.name}.`;
      const buy = v.offer.buy;
      if (buy !== undefined && BOARD[buy].t !== 'land') actions.append(btn(`Mua ${shortName(BOARD[buy])} (${fmt(BOARD[buy].price)})`, { type: 'buy' }, true));
      // Đất: mua luôn kèm 1..max nhà, mỗi lựa chọn một nút (giá = đất + nhà).
      if (buy !== undefined && BOARD[buy].t === 'land') for (let n = 1; n <= v.offer.max; n++) {
        actions.append(el('button', { class: 'btn' + (n === 1 ? ' btn-primary' : ''), disabled: !can || meP.cash < buyCost(buy, n), onclick: () => send({ type: 'buy', levels: n }) },
          `🏠 Mua + ${n} nhà (${fmt(buyCost(buy, n))})`));
      }
      if (v.offer.rebuy !== undefined) {
        const price = 2 * squareValue(v, v.offer.rebuy);
        actions.append(el('button', { class: 'btn', disabled: !can || meP.cash < price, onclick: () => send({ type: 'rebuy' }) }, `Mua lại (${fmt(price)})`));
      }
      if (v.offer.build !== undefined) {
        const pos = v.offer.build;
        const lv = v.own[pos].level;
        let cost = 0;
        for (let n = 1; lv + n <= v.offer.max; n++) {
          cost += buildCost(pos, lv + n);
          const label = lv + n === 5 ? `🏨 Khách sạn (${fmt(cost)})` : `🏠 Lên ${lv + n} nhà (${fmt(cost)})`;
          actions.append(el('button', { class: 'btn', disabled: !can || meP.cash < cost, onclick: () => send({ type: 'build', levels: n }) }, label));
        }
        if (v.offer.max === 3) actions.append(el('p', { class: 'muted', style: 'width:100%;text-align:center;margin:0' }, 'Vòng đầu chỉ được xây tối đa 3 nhà.'));
      }
      actions.append(btn(v.doubles ? 'Gieo tiếp (đổ đôi) ➜' : 'Kết thúc lượt ➜', { type: 'end' }));
    }
  }

  // ----- Chi tiết ô đang chọn -----
  let detail = null;
  if (selected !== null) {
    const b = BOARD[selected];
    const o = v.own[selected];
    const rows = [el('h3', {}, b.name)];
    if (b.price) rows.push(el('div', {}, `Giá: ${fmt(b.price)}`));
    if (b.t === 'land') rows.push(el('div', { class: 'muted' }, `Thuê: ${RENT.slice(1).map((k) => fmt(b.price * k)).join(' / ')} (1–4 nhà / Khách sạn)`));
    if (b.t === 'beach') rows.push(el('div', { class: 'muted' }, `Thuê theo số bãi biển cùng chủ: ${BEACH_RENT.slice(1).map(fmt).join(' / ')}`));
    if (v.hot?.includes(selected)) rows.push(el('div', {}, `🎏 Ô tăng giá ván này: tiền thuê ×${HOT_X}`));
    if (b.t === 'tax') rows.push(el('div', {}, `Nộp ${TAX_RATE * 100}% tổng giá trị đất đang sở hữu${meP ? ` (bạn đang phải nộp ${fmt(taxOf(v, me))})` : ''}`));
    if (b.t === 'travel') rows.push(el('div', {}, `Trả ${fmt(FLY_FEE)}, lượt sau bay tới ô bất kỳ`));
    if (b.t === 'jail') rows.push(el('div', {}, `Thuê thuyền ${fmt(JAIL_FINE)} để rời đảo sớm`));
    if (o) {
      rows.push(el('div', {}, `Chủ: ${who(o.owner)}${o.mort ? ' · đang thế chấp' : ''}${o.level ? ` · ${LEVEL_NAME[o.level]}` : ''}`),
        o.mort ? null : el('div', {}, `Tiền thuê hiện tại: ${fmt(rentOf(v, selected))}`));
      if (o.owner === me && myTurn && !['festival', 'fly', 'upgrade'].includes(v.phase)) {
        const row = el('div', { class: 'actions' });
        if (!o.mort && !o.level) row.append(btn(`Thế chấp (+${fmt(b.price / 2)})`, { type: 'mortgage', pos: selected }));
        else if (o.mort && v.phase !== 'debt') row.append(btn(`Chuộc (−${fmt(Math.round(b.price * 0.55))})`, { type: 'unmortgage', pos: selected }));
        row.append(sellBtn(selected, 'Bán ô'));
        rows.push(row);
      }
    } else if (b.price) rows.push(el('div', { class: 'muted' }, 'Chưa có chủ'));
    detail = el('div', { class: 'card-tile stack detail', style: 'gap:4px' }, rows);
  }

  return [
    v.endsAt ? el('div', { class: 'clock', id: 'clock', 'data-end': v.endsAt }, '⏱') : null,
    stage, el('div', { class: 'status' + (myTurn ? ' me' : ''), role: 'status' }, status), actions, detail,
  ];
}

function setupPanel(config, set) {
  const m = config?.minutes ?? 45, th = config?.theme ?? 'random';
  return el('div', { class: 'card-tile stack' }, el('h3', {}, 'Giới hạn thời gian (chủ bàn)'),
    el('select', { class: 'input', onchange: (e) => set({ ...config, minutes: Number(e.target.value) }) },
      [[30, '30 phút'], [45, '45 phút'], [60, '60 phút'], [0, 'Không giới hạn']].map(([v, t]) => el('option', { value: v, selected: m === v }, t))),
    el('h3', {}, 'Nền bàn cờ'),
    el('select', { class: 'input', onchange: (e) => set({ ...config, theme: e.target.value }) },
      [['random', '🎲 Ngẫu nhiên mỗi ván'], ...THEME_IDS.map((id) => [id, THEMES[id].name])].map(([v, t]) => el('option', { value: v, selected: th === v }, t))));
}

const REASON = { 'doc-quyen': 'độc quyền', 'pha-san': 'các người chơi khác đã phá sản', 'het-gio': 'hết giờ – tổng tài sản cao nhất' };

runTable({
  gameCode: 'P', minPlayers: 2, maxPlayers: 6,
  setup: { initial: { minutes: 45, theme: 'random' }, render: setupPanel },
  engine: { start, apply: (s, id, a) => apply(s, id, a), viewFor, forceSkip: (s) => forceSkip(s), nextTimer, onTimer },
  renderTable,
  bot: botAction,
  resultOf: (v) => ({ reason: REASON[v.winReason] || '' }),
});
