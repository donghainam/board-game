import { el, toast } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { ANIM, segMs, BOARD, RENT, BEACH_RENT, BEACHES, JAIL_FINE, start, apply, viewFor, forceSkip, nextTimer, onTimer, rentOf, buildCost, buyCost, squareValue, sellValue, FEST_MAX, THEME_IDS, FLY_FEE, HOT_X, TAX_RATE, taxOf, remoteOk } from './engine.js?v=13'; // ?v: main.js mới luôn đi với engine.js mới, không lấy bản cũ trong cache
import { botAction } from './bot.js';
import { DEFS, SCENES, THEMES, slab as slabSvg } from './scenes.js?v=12';
import { SPRITE_DEFS, buildingSvg, resortSvg, ICONS } from './sprites.js?v=1';
import { avatarSvg, avatarFor } from '../shared/avatars.js'; // file mới, không lấy từ lobby.js: lobby.js bản cũ trong cache chưa có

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
  .field svg { display:block; width:100%; height:100%; }
  /* Nền giữa bàn là tranh nối tiếp cảnh của bộ nền (scenes.js CENTER): phá nước / sông đêm / ruộng nước / chiếu hoa. */
  .field { grid-row:2/9; grid-column:2/9; border-radius:.6cqw; overflow:hidden; }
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
  .flag { font:900 clamp(8px,1.8cqw,16px)/1 system-ui, sans-serif; color:#fff; padding:.3cqw .8cqw; border-radius:99px; background:linear-gradient(#ff6b6b,#c92a2a);
          border:.2cqw solid #fff; box-shadow:0 .3cqw .5cqw rgb(0 0 0 / .35); text-shadow:0 1px 0 rgb(0 0 0 / .4); margin-bottom:.3cqw; }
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
  /* Biểu tượng SVG (sprites.js ICONS) thay emoji: kích thước theo bề rộng, đổ bóng nhẹ. */
  .crown, .art, .banners { display:block; line-height:0; filter:drop-shadow(0 .3cqw .2cqw rgb(0 0 0 / .3)); }
  .crown svg, .art svg, .banners svg { display:block; width:100%; height:auto; overflow:visible; }
  .crown { width:clamp(14px,3.4cqw,32px); }
  .art { width:clamp(26px,6.8cqw,64px); margin-bottom:.6cqw; }
  .art.small { width:clamp(18px,4.6cqw,44px); margin-bottom:.3cqw; }
  /* Ô tăng giá: cột cờ 2 lá cờ đuôi nheo đỏ / vàng */
  .banners { width:clamp(16px,3.8cqw,36px); margin:0 0 .2cqw 1.6cqw; }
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
  .pcard .ava { flex:none; display:grid; place-items:center; width:clamp(22px,5.5cqw,48px); height:auto; aspect-ratio:1; border-radius:22%; background:color-mix(in srgb, var(--c) 30%, #fff); border:.25cqw solid var(--c); overflow:hidden; }
  .pcard .ava svg { width:100%; height:100%; display:block; }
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
  /* Nền giữa sáng (phá nước, ruộng nước, chiếu): chữ nâu đậm viền sáng cho dễ đọc; Phố cổ (sông đêm) giữ chữ kem. */
  .th-bien .whose, .th-ruong .whose, .th-tet .whose, .th-bien .who-rolled, .th-ruong .who-rolled, .th-tet .who-rolled { color:#2b2118; text-shadow:0 1px 0 rgb(255 255 255 / .8), 0 0 6px rgb(255 255 255 / .9); }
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
  .detail h3 { margin:0; padding-right:36px; }
  .modal { position:fixed; inset:0; z-index:50; display:grid; place-items:center; padding:16px; background:rgb(0 0 0 / .45); }
  .modal .detail { position:relative; width:min(380px, 100%); max-height:85vh; overflow:auto; box-shadow:0 12px 40px rgb(0 0 0 / .45); }
  .modal-x { position:absolute; top:8px; right:8px; width:32px; height:32px; border:0; border-radius:50%; background:var(--surface-2, rgb(127 127 127 / .2)); color:inherit; font-size:16px; cursor:pointer; }
  /* Đang nợ: danh sách ô để đánh dấu bán, mỗi dòng 1 ô, bấm để chọn / bỏ */
  .sell-list { width:100%; display:flex; flex-direction:column; gap:6px; }
  .sell-pick { display:grid; grid-template-columns:24px 1fr auto auto; align-items:center; gap:8px; width:100%; min-height:40px; padding:6px 10px; text-align:left;
               font:inherit; color:inherit; background:var(--surface); border:2px solid rgb(127 127 127 / .35); border-radius:10px; cursor:pointer; }
  .sell-pick.on { border-color:var(--accent); background:color-mix(in srgb, var(--accent) 14%, var(--surface)); }
  .sell-pick .tick { display:grid; place-items:center; width:22px; height:22px; border-radius:6px; border:2px solid rgb(127 127 127 / .6); font-weight:900; }
  .sell-pick.on .tick { background:var(--accent); border-color:var(--accent); color:#fff; }
  .clock { text-align:center; font: 700 16px ui-monospace, Menlo, Consolas, monospace; }
  /* Màn hẹp (điện thoại): sân khấu cao hơn, hạ bàn xuống để nút Nhật ký không đè ô Lễ hội. */
  @media (max-width: 560px) { .stage { aspect-ratio:1.2; --bt:57%; } .center { top:53%; } }
  @media (prefers-reduced-motion: reduce) { .die.rolling, .pawn.now, .pawn.walking, .wheel.big, .sq.mono::after { animation:none; } .fw { display:none; } }
`;
document.head.append(el('style', {}, CSS));
document.body.insertAdjacentHTML('beforeend', DEFS + SPRITE_DEFS); // màu chuyển dùng chung cho tranh nền các ô // transform:none / background:none ở trên: đè lên CSS cũ nếu index.html bản cũ còn trong cache

const ICON = { tax: '💸' };
// Hình đứng trên ô (Xuất phát có biển hiệu riêng): tên biểu tượng trong sprites.js ICONS.
const STAND_ART = { jail: 'jail', festival: 'festival', travel: 'travel', beach: 'beach' };
// Nhà isometric 3D vẽ bằng SVG, nằm trên ô theo đúng góc nghiêng của bàn (xoay 45°, nghiêng ~55° ≈ isometric).
// Toạ độ ô: u, v ∈ [-1, 1] (tâm ô = 0,0), h = độ cao. Tường be (không trùng màu kem của ô), mái / thân Khách sạn tô màu chủ (--own).
// Chuỗi SVG chỉ ghép từ số và màu cố định, không chứa dữ liệu người chơi.
const iso = (u, v, h) => `${((u - v) * 25).toFixed(1)},${((u + v) * 14.5 - h).toFixed(1)}`;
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
// Nhà, Khách sạn, khu nghỉ, biểu tượng: vẽ trong sprites.js (chibi bóng bẩy, nhà phố Việt).
function sprite(cls, body) {
  const e = el('span', { class: cls });
  e.innerHTML = `<svg viewBox="-52 -122 104 154">${body}</svg>`; // tâm ô ở (0,0); phần dưới 32 đơn vị để mép ô không bị cắt
  return e;
}
const building = (level) => sprite(`bld lv${level}`, buildingSvg(level));
const resort = (n) => sprite('bld resort', resortSvg(n));
const icon = (name, cls) => { const e = el('span', { class: cls }); e.innerHTML = ICONS[name]; return e; };

// Quân cờ chibi = nhân vật người chơi chọn ở màn nhập tên (shared/avatars.js); chưa chọn thì lấy theo số ghế như trước. Áo màu người chơi (--c).
function chibi(avatar, seat, color, cls) {
  const e = el('span', { class: 'pawn' + (cls ? ' ' + cls : ''), style: `--c:${color}` });
  e.innerHTML = avatarSvg(avatarFor(avatar, seat));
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

// rolling: delay = số ms âm đã lăn được (vẽ lại giữa chừng vẫn nối tiếp hiệu ứng); data-end = lúc xúc xắc dừng hẳn (đồng hồ máy này).
// Vẽ lại giữa lúc lăn thì mặt ban đầu cũng là mặt ngẫu nhiên, không loé số thật rồi mới quay tiếp.
const die = (n, rolling, delay, dur = ANIM.roll) => {
  const settle = !rolling || dur + delay < 300, face = settle ? n : 1 + Math.floor(Math.random() * 6);
  return el('div', { class: 'die' + (rolling ? ' rolling' : ''), style: rolling ? `animation-delay:${delay}ms` : null,
    'data-n': n, 'data-face': face, 'data-end': rolling ? performance.now() + dur + delay : null, 'aria-label': `Xúc xắc ${n}` },
    [...Array(9).keys()].map((k) => el('i', { class: PIPS[face].includes(k) ? 'pip' : '' })));
};

let selected = null, logOpen = false;
const sellPick = new Set(); // ô đã đánh dấu để bán khi đang nợ (bán 1 lần)
let closeDetail = null; // đóng bảng thông tin ô đang mở (phím Esc)
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDetail?.(); });
let hostNow = () => Date.now();
let seenNotice = null, animTimer = null, seenMono = null;
setInterval(() => {
  const e = document.getElementById('clock');
  if (e) {
    const left = Math.max(0, Number(e.dataset.end) - hostNow());
    e.textContent = `⏱ ${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`;
  }
  // Đang lăn: đổi mặt ngẫu nhiên cho có cảm giác quay, càng gần lúc dừng càng đổi thưa; 300ms cuối (lúc xúc xắc nảy rồi nằm yên) hiện luôn số thật.
  const now = performance.now();
  document.querySelectorAll('.die.rolling').forEach((d) => {
    const left = Number(d.dataset.end) - now, n = Number(d.dataset.n);
    if (left < 300) { if (d.dataset.face !== String(n)) { d.dataset.face = n; d.replaceChildren(...die(n).children); } return; }
    if (Math.random() < Math.min(1, left / 500)) { const f = 1 + Math.floor(Math.random() * 6); d.dataset.face = f; d.replaceChildren(...die(f).children); }
  });
}, 90);

function renderTable(v, api) {
  const { me, nameOf, avatarOf, send, pending, rerender, endPanel } = api; // avatarOf: table.js bản cũ trong cache có thể chưa có
  hostNow = api.hostNow;
  const who = (id) => (id === me ? 'Bạn' : nameOf(id));
  const color = (id) => `var(--p${v.players.findIndex((p) => p.id === id)})`;
  const myTurn = v.turn === me && !v.winner;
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
        art ? icon(art, 'art' + (b.t === 'beach' ? ' small' : '')) : null,
        hot ? icon('hot', 'banners') : null,
        v.festival === i ? el('span', { class: 'flag' }, `🎉×${v.festLv || 2}`) : null,
        mono[i] ? icon('crown', 'crown') : null,
        toks.length ? el('span', { class: 'toks' }, toks.map((p) => chibi(avatarOf?.(p.id), v.players.indexOf(p), color(p.id), p.id === walking ? 'walking' : p.id === v.turn && !busy ? 'now' : ''))) : null),
        b.t === 'start' ? bld : null)]); // biển Xuất phát đứng trước quân cờ
    }
  });
  const field = el('div', { class: 'field' });
  const theme = THEMES[v.theme] ? v.theme : 'bien'; // ván lưu từ trước khi có bộ nền: dùng Biển đảo
  const [sea, slab] = backdrop(theme);
  field.innerHTML = THEMES[theme].center; // tranh giữa bàn theo bộ nền, có trống đồng in hoà vào (chuỗi cố định)
  const board = el('div', { class: 'board3d' }, field, tiles.sort((a, b) => a[0] - b[0]).map(([, e]) => e)); // nền giữa vẽ trước để thành ô hiện lên trên
  // Vẽ từ xa tới gần (r + c tăng dần) để nhà phía trước che nhà phía sau.
  const standLayer = el('div', { class: 'standing' }, standing.sort((a, b) => a[0] - b[0]).map(([, e]) => e));

  // ----- Thẻ người chơi ở 4 góc -----
  const cards = v.players.map((p, k) => el('div', { class: `pcard c${k}${p.id === v.turn ? ' turn' : ''}${p.out ? ' out' : ''}`, style: `--c:${color(p.id)}` },
    (() => { const a = el('span', { class: 'ava', 'aria-hidden': 'true' }); a.innerHTML = avatarSvg(avatarFor(avatarOf?.(p.id), k), { head: true }); return a; })(),
    el('span', { class: 'pinfo' }, el('b', {}, who(p.id), p.jail ? ' 🏝️' : '', p.fly ? ' ✈️' : '', p.jailCard ? ' 🛟' : ''), el('span', {}, money(p.cash)))));

  // ----- Nhật ký: nút giữa cạnh trên, bấm xổ xuống (giống Loạn Đả) -----
  const lines = v.log.map((t) => v.players.reduce((x, p) => x.split(p.id).join(who(p.id)), t));
  const logBox = el('div', { class: 'logbox' + (logOpen ? ' open' : '') },
    el('button', { class: 'log-btn', 'aria-expanded': String(logOpen), onclick: () => { logOpen = !logOpen; rerender(); } }, `📜 Nhật ký ${logOpen ? '▴' : '▾'}`),
    logOpen ? el('ul', {}, lines.length ? lines.map((t) => el('li', {}, t)) : el('li', { class: 'muted' }, 'Chưa có gì.')) : null);

  const center = el('div', { class: 'center' },
    spinning
      ? el('div', { class: 'spinner', 'aria-label': 'Đang quay Cơ hội' }, el('span', { class: 'wheel big', style: `animation-delay:${seg.start - t}ms` }), el('span', { class: 'pointer' }))
      : el('div', { class: 'dice' }, v.dice ? v.dice.map((d, k) => die(d, rolling, rolling ? seg.start - t : 0, k ? 700 : ANIM.roll)) /* xúc xắc 2 lăn .7s (CSS) */ : [die(6), die(6)]),
    v.dice && !rolling && !spinning ? el('span', { class: 'who-rolled' }, `${who(v.diceBy)} gieo ${v.dice[0]}-${v.dice[1]}`) : null,
    el('b', { class: 'whose' }, v.winner && !busy ? `🏆 ${v.winner === me ? 'Bạn' : nameOf(v.winner)} thắng!` : myTurn ? 'Lượt của bạn' : `Lượt của ${nameOf(v.turn)}`),
    v.lastEvent && !rolling && !spinning ? el('div', { class: 'bubble' }, `🎡 ${who(v.lastEvent.by)}: ${v.lastEvent.text}`) : null);
  // Bàn được vẽ lại liên tục (mỗi bước quân đi), phần tử mới thì hiệu ứng lặp chạy lại từ đầu → pháo hoa / viền độc quyền /
  // quân nhún bị "reset". Delay âm theo đồng hồ chung: phần tử vẽ lại tiếp đúng nhịp cũ. --ph24: chu kỳ 2,4s, --ph10: 1s.
  const nowMs = Date.now();
  const stage = el('div', { class: `stage th-${theme}`, style: `--ph24:-${nowMs % 2400}ms;--ph10:-${nowMs % 1000}ms` }, sea, slab, board, standLayer, cards, logBox, center);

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
  if (v.phase !== 'debt' || !myTurn) sellPick.clear();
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
      actions.append(el('button', { class: 'btn btn-primary', disabled: !can || !ok, onclick: () => { send({ type: 'festival', pos: selected }); selected = null; } }, ok ? `Tổ chức ở ${BOARD[selected].name} (×${selected === v.festival ? Math.min(FEST_MAX, (v.festLv || 2) + 1) : 2})` : 'Chạm 1 ô đất của bạn'),
        btn('Bỏ qua', { type: 'festival', pos: null }));
    } else if (v.phase === 'fly') {
      status = '✈️ Chạm 1 ô bất kỳ trên bàn cờ rồi bấm Bay.';
      const ok = selected !== null && selected !== meP.pos;
      actions.append(el('button', { class: 'btn btn-primary', disabled: !can || !ok, onclick: () => { send({ type: 'fly', pos: selected }); selected = null; } }, ok ? `✈️ Bay tới ${BOARD[selected].name}` : 'Chạm 1 ô để chọn'));
    } else if (v.phase === 'remote') {
      status = `🏗️ Dừng đúng ô Xuất phát: được xây thêm 1 cấp cho 1 ô đất của bạn ở bất kỳ đâu (trả tiền xây như thường). Chạm ô rồi bấm Xây, hoặc bỏ qua.`;
      const ok = selected !== null && remoteOk(v, meP, selected);
      const o = ok ? v.own[selected] : null;
      actions.append(el('button', { class: 'btn btn-primary', disabled: !can || !ok, onclick: () => { send({ type: 'remote', pos: selected }); selected = null; } },
        ok ? `🏗️ Xây ${BOARD[selected].name} lên ${LEVEL_NAME[o.level + 1]} (${fmt(buildCost(selected, o.level + 1))})` : 'Chạm 1 ô đất của bạn'),
        btn('Bỏ qua', { type: 'remote', pos: null }));
    } else if (v.phase === 'upgrade') {
      status = '⬆️ Thẻ nâng cấp: chạm 1 ô đất của bạn rồi bấm Nâng cấp.';
      const o = selected !== null ? v.own[selected] : null;
      const ok = o?.owner === me && BOARD[selected].t === 'land' && !o.mort && o.level < (meP.laps ? 5 : 3);
      actions.append(el('button', { class: 'btn btn-primary', disabled: !can || !ok, onclick: () => { send({ type: 'upgrade', pos: selected }); selected = null; } }, ok ? `⬆️ Nâng ${BOARD[selected].name} lên ${LEVEL_NAME[o.level + 1]}` : 'Chạm 1 ô đất của bạn'));
    } else if (v.phase === 'debt') {
      // Đánh dấu nhiều ô cùng lúc; đủ tiền trả nợ thì nút xác nhận mới bật, bán hết các ô đã chọn trong 1 lần (ANam chốt).
      const mineNow = Object.entries(v.own).filter(([, o]) => o.owner === me).map(([pos, o]) => [Number(pos), o]);
      [...sellPick].forEach((q) => { if (v.own[q]?.owner !== me) sellPick.delete(q); });
      const picked = [...sellPick], gain = picked.reduce((a, q) => a + sellValue(v, q), 0), enough = meP.cash + gain >= v.debt.amount;
      status = `⚠️ Bạn đang nợ ${fmt(v.debt.amount)} (đang có ${fmt(meP.cash)}). Chọn các ô muốn bán: đủ tiền thì bấm xác nhận. Hoặc thế chấp đất trống, hết cách mới phá sản.`;
      const list = el('div', { class: 'sell-list' }, mineNow.map(([pos, o]) => {
        const on = sellPick.has(pos);
        return el('button', { class: 'sell-pick' + (on ? ' on' : ''), 'aria-pressed': String(on), disabled: !can, onclick: () => { on ? sellPick.delete(pos) : sellPick.add(pos); rerender(); } },
          el('span', { class: 'tick', 'aria-hidden': 'true' }, on ? '✓' : ''), el('b', {}, shortName(BOARD[pos])),
          el('span', { class: 'muted' }, o.level ? LEVEL_NAME[o.level] : o.mort ? 'đang thế chấp' : BOARD[pos].t === 'beach' ? 'bãi biển' : 'đất trống'), el('span', {}, `+${fmt(sellValue(v, pos))}`));
      }));
      actions.append(list,
        el('button', { class: 'btn btn-primary', disabled: !can || !picked.length || !enough,
          onclick: () => confirm(`Bán ${picked.length} ô (${picked.map((q) => BOARD[q].name).join(', ')}) cho ngân hàng, nhận ${fmt(gain)} rồi trả nợ ${fmt(v.debt.amount)}? Các ô sẽ thành đất trống.`) && (sellPick.clear(), send({ type: 'sell', pos: picked })) },
          !picked.length ? 'Chọn ô để bán' : enough ? `✅ Bán ${picked.length} ô (+${fmt(gain)}) và trả nợ` : `Còn thiếu ${fmt(v.debt.amount - meP.cash - gain)}`));
      mineNow.filter(([, o]) => !o.mort && !o.level).forEach(([pos]) => actions.append(btn(`Thế chấp ${shortName(BOARD[pos])} (+${fmt(BOARD[pos].price / 2)})`, { type: 'mortgage', pos })));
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
  closeDetail = null;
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
      if (o.owner === me && myTurn && !['festival', 'fly', 'upgrade', 'remote', 'debt'].includes(v.phase)) {
        const row = el('div', { class: 'actions' });
        if (!o.mort && !o.level) row.append(btn(`Thế chấp (+${fmt(b.price / 2)})`, { type: 'mortgage', pos: selected }));
        else if (o.mort && v.phase !== 'debt') row.append(btn(`Chuộc (−${fmt(Math.round(b.price * 0.55))})`, { type: 'unmortgage', pos: selected }));
        row.append(sellBtn(selected, 'Bán ô'));
        rows.push(row);
      }
    } else if (b.price) rows.push(el('div', { class: 'muted' }, 'Chưa có chủ'));
    // Bảng thông tin nổi giữa màn hình (ANam chốt); bấm nền tối, nút ✕ hoặc Esc để đóng.
    // Lúc đang chọn ô để Lễ hội / Bay / Nâng cấp thì không hiện, để không che nút hành động bên dưới.
    if (!['festival', 'fly', 'upgrade', 'remote'].includes(v.phase) || !myTurn) {
      const close = () => { selected = null; rerender(); };
      closeDetail = close;
      detail = el('div', { class: 'modal', onclick: (e) => e.target === e.currentTarget && close() },
        el('div', { class: 'card-tile stack detail', role: 'dialog', 'aria-modal': 'true', 'aria-label': b.name, style: 'gap:4px' },
          el('button', { class: 'modal-x', 'aria-label': 'Đóng', onclick: close }, '✕'), rows));
      setTimeout(() => detail.querySelector('.modal-x')?.focus({ preventScroll: true }));
    }
  }

  if (endPanel && busy) endPanel.style.display = 'none'; // quân còn đang đi: tới nơi mới hiện kết quả
  return [
    v.endsAt && !v.winner ? el('div', { class: 'clock', id: 'clock', 'data-end': v.endsAt }, '⏱') : null,
    stage, ...(endPanel ? [endPanel] : [el('div', { class: 'status' + (myTurn ? ' me' : ''), role: 'status' }, status), actions]), detail,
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

const RULES = [
  ['Thắng', 'Người khác phá sản hết; hoặc có 4 nhóm màu trọn vẹn, trọn một cạnh bàn, hay cả 4 bãi biển; hoặc nhiều tài sản nhất khi hết giờ.'],
  ['Gieo xúc xắc', 'Ra đôi được gieo thêm, 3 lần đôi liên tiếp thì ra Đảo hoang. Đi qua Xuất phát nhận 300.000$; dừng đúng ô đó còn được xây thêm 1 cấp ở 1 ô của mình.'],
  ['Mua đất', 'Đất trống mua kèm luôn 1 tới 3 nhà (từ vòng 2 được 4 nhà). Bãi biển không xây nhà, càng nhiều bãi tiền thuê càng cao.'],
  ['Xây nhà', 'Dừng lại ở đất của mình thì được xây thêm. Đủ 4 nhà rồi dừng lại lần nữa thì xây được Khách sạn. Xây xong là hết lượt.'],
  ['Tiền thuê, mua lại', 'Vào đất người khác phải trả tiền thuê, sau đó được mua lại với giá gấp đôi. Không mua lại được bãi biển, ô đang thế chấp và ô có Khách sạn.'],
  ['Ô có cờ', 'Ô tăng giá có tiền thuê ×2. Lễ hội ×2, tổ chức lại đúng ô đó thì tăng dần tới ×5.'],
  ['Đảo hoang', 'Ra bằng cách gieo đôi, trả 200.000$ hoặc dùng thẻ cứu hộ. Lần thứ 3 vẫn không ra đôi thì phải trả tiền rồi đi.'],
  ['Sân bay', 'Trả 50.000$, lượt sau bay tới 1 ô bất kỳ.'],
  ['Thuế', 'Nộp 10% tổng giá trị đất và nhà đang có.'],
  ['Thiếu tiền', 'Thế chấp ô chưa có nhà (nhận 50% giá đất, chuộc lại 55%) hoặc bán cả ô lấy 100% giá trị. Vẫn không đủ thì phá sản.'],
];

runTable({
  rules: RULES,
  gameCode: 'P', minPlayers: 2, maxPlayers: 6,
  setup: { initial: { minutes: 45, theme: 'random' }, render: setupPanel },
  engine: { start, apply: (s, id, a) => apply(s, id, a), viewFor, forceSkip: (s) => forceSkip(s), nextTimer, onTimer },
  renderTable,
  soundOf: (p, v) => (v.anim && v.anim.n !== p.anim?.n && v.anim.segs.some((g) => g.t === 'roll') ? 'dice' : JSON.stringify(p.log) === JSON.stringify(v.log) ? null : 'coin'),
  bot: botAction,
  resultOf: (v) => ({ reason: REASON[v.winReason] || '' }),
});
